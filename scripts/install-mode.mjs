import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const choices = ["desktop", "backend-only", "web", "client"];
const compose = ["compose", "-f", "deploy/installation.yml"];

export function backendOrigin(value) {
  const url = new URL(value);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
      !(url.protocol === "https:" || (local && url.protocol === "http:")) ||
      (local && url.port === "4225")) {
    throw new Error("Use a root HTTPS URL or an HTTP loopback tunnel, without credentials.");
  }
  return url.origin;
}

export async function startClient(target) {
  const origin = backendOrigin(target);
  const { preview } = await import("vite");
  const host = "127.0.0.1:4225";
  const server = await preview({
    root, configFile: false, envDir: false,
    plugins: [{
      name: "local-client",
      configurePreviewServer(app) {
        app.middlewares.use((req, res, next) => {
          if (req.headers.host !== host ||
              (req.headers.origin && req.headers.origin !== "http://" + host) ||
              req.headers["sec-fetch-site"] === "cross-site") {
            res.writeHead(403).end();
            return;
          }
          next();
        });
      },
    }],
    preview: {
      host: "127.0.0.1", port: 4225, strictPort: true, cors: false,
      proxy: { "^/api(?:/|$)": { target: origin, changeOrigin: true, secure: true } },
    },
  });
  server.printUrls();
  return server;
}

function run(command, args, extra = {}) {
  if (command === "pnpm") {
    const { packageManager } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
    if (!/^pnpm@\d+\.\d+\.\d+$/.test(packageManager)) throw new Error("Expected a pinned pnpm version.");
    command = "npm";
    args = ["exec", "--yes", "--package=" + packageManager, "--", "pnpm", ...args];
  }
  const result = spawnSync(command, args, {
    cwd: root, stdio: "inherit", env: { ...process.env, ...extra },
    shell: process.platform === "win32" && command === "npm",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(command + " failed");
}

async function main() {
  let choice = process.argv[2];
  let target = process.env.DBX_BACKEND_URL;
  if (!choice) {
    const input = createInterface({ input: process.stdin, output: process.stdout });
    try {
      choice = (await input.question(
        "1. Desktop application\n2. VPS backend only\n3. VPS backend + Web UI\n4. Client only (local browser)\nChoose 1-4: "
      )).trim();
      if (["4", "client"].includes(choice) && !target) {
        target = (await input.question("Backend URL [http://127.0.0.1:4224]: ")).trim();
      }
    } finally { input.close(); }
  }
  const mode = /^[1-4]$/.test(choice) ? choices[Number(choice) - 1] : choice;
  if (!choices.includes(mode)) throw new Error("Choose desktop, backend-only, web or client.");
  if (mode === "backend-only" || mode === "web") {
    const password = process.env.DBX_PASSWORD;
    if (!password?.trim() || password === "changeme") throw new Error("Set a strong DBX_PASSWORD first.");
    const platform = process.argv.includes("--platform");
    const overlay = platform ? ["-f", "deploy/platform.yml"] : [];
    run("docker", [...compose, ...overlay, "up", "--build", "-d"], { DBX_TARGET: mode });
    if (platform) console.log("Admin console on 127.0.0.1:4226. All server drivers start OFF. See services/platform/README.md.");
    console.log(mode + " on 127.0.0.1:4224. Use an SSH tunnel for remote access.");
    return;
  }
  if (mode === "client") target = backendOrigin(target || "http://127.0.0.1:4224");
  if (mode === "client" && process.argv.includes("--reuse")) {
    if (!existsSync(resolve(root, "dist/index.html"))) throw new Error("Build the client once without --reuse.");
  } else {
    run("pnpm", ["install", "--frozen-lockfile"]);
    if (mode === "desktop") return run("pnpm", ["tauri", "build"]);
    run("pnpm", ["build"]);
  }
  await startClient(target);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
