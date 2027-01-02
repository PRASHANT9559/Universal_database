const el = (id) => document.getElementById(id);
const value = (id) => el(id).value.trim();
let scope = "";
let credential = "";
let catalog = [];
let enabled = [];
let busy = false;

function hideSecret() {
  el("value").textContent = "";
  el("secret").hidden = true;
}
function reveal(value) {
  el("value").textContent = value;
  el("secret").hidden = false;
  el("secret").scrollIntoView({ block: "nearest" });
}
function notice(message, error = false) {
  el("notice").textContent = message;
  el("notice").classList.toggle("error", error);
}
function action(work) {
  return async (event) => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    hideSecret();
    notice("Working…");
    try {
      await work(event);
      notice("Ready · " + scope);
    } catch (err) {
      notice(err.message, true);
    } finally {
      busy = false;
    }
  };
}
async function api(path, method = "GET", body) {
  const headers = { Authorization: "Bearer " + credential };
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch(path, { method, headers, body: JSON.stringify(body), redirect: "error" });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Request failed");
  return result;
}
const call = (path, ...args) => api("/v1/" + scope + path, ...args);
function node(tag, text) {
  const result = document.createElement(tag);
  result.textContent = text;
  return result;
}
function button(text, handler) {
  const control = node("button", text);
  control.onclick = action(handler);
  return control;
}
function row(container, ...items) {
  const block = node("div", "");
  block.className = "row";
  block.append(...items);
  el(container).append(block);
}
function clear() {
  for (const id of ["people", "issued", "published", "switches", "storage"]) el(id).replaceChildren();
  el("workspace").hidden = true;
  catalog = [];
  enabled = [];
  scope = credential = "";
  hideSecret();
}
window.addEventListener("pagehide", () => {
  clear();
  el("credential").value = "";
});
el("lock").onclick = () => {
  clear();
  el("credential").value = "";
  location.reload();
};
el("hide").onclick = hideSecret;
el("open").onsubmit = action(async (event) => {
  clear();
  scope = value("project") + "/" + value("env");
  credential = value("credential");
  el("credential").value = "";
  try {
    if (event.submitter === el("create")) await api("/projects/" + scope, "PUT");
    await view("users");
    el("scope").textContent = scope;
    el("workspace").hidden = false;
  } catch (err) {
    clear();
    throw err;
  }
});

async function users() {
  const records = await call("/users?q=" + encodeURIComponent(value("query")));
  el("people").replaceChildren();
  if (!records.length) row("people", "No users found.");
  for (const user of records) {
    const path = "/users/" + user.id;
    const update = async (data) => {
      if (confirm("Update " + user.email + " in " + scope + "?")) {
        await call(path, "PATCH", data);
        await users();
      }
    };
    const controls = [];
    if (user.status !== "invited") {
      const active = user.status === "active";
      controls.push(button(active ? "Suspend" : "Activate", () => update({ status: active ? "suspended" : "active" })));
    }
    if (user.status === "active") {
      const roles = node("select", "");
      roles.setAttribute("aria-label", "Role for " + user.email);
      for (const role of ["reader", "writer", "admin"]) roles.add(new Option(role, role));
      roles.value = user.role;
      controls.push(
        roles,
        button("Save role", () => update({ role: roles.value })),
      );
    }
    if (["invited", "active"].includes(user.status)) {
      controls.push(
        button(user.status === "invited" ? "Renew invite" : "Reset ticket", async () => {
          reveal((await call(path + "/ticket", "POST")).ticket);
        }),
      );
    }
    row("people", node("strong", user.email), user.status, ...controls);
  }
}
el("search").onsubmit = action(users);
el("invite").onsubmit = action(async () => {
  const { ticket } = await call("/invite", "POST", { email: value("email"), role: value("role") });
  reveal(ticket);
  await users();
});
async function keys() {
  const records = await call("/keys");
  el("issued").replaceChildren();
  for (const key of records) {
    const path = "/keys/" + key.id;
    row(
      "issued",
      node("strong", key.label),
      key.scope,
      new Date(key.expires * 1000).toLocaleDateString(),
      button("Rotate", async () => {
        if (!confirm("Replace this key immediately?")) return;
        reveal((await call(path + "/rotate", "POST")).token);
        await keys();
      }),
      button("Revoke", async () => {
        if (!confirm("Revoke this key immediately?")) return;
        await call(path, "DELETE");
        await keys();
      }),
    );
  }
}
el("issue").onsubmit = action(async () => {
  reveal((await call("/keys", "POST", { label: value("label"), scope: value("permission") })).token);
  await keys();
});
async function tables() {
  const list = await call("/tables");
  el("published").replaceChildren();
  for (const table of list) row("published", node("strong", table.name), node("code", "/v1/" + scope + "/data/" + table.name));
}
el("contract").onclick = action(async () => {
  const spec = await call("/openapi.json");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(spec, null, 2)], { type: "application/json" }));
  link.download = scope.replace("/", "-") + "-openapi.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
el("publish").onsubmit = action(async () => {
  const file = el("schema").files[0];
  if (file.size > 262144) throw Error("Maximum schema size is 256 KiB");
  const draft = JSON.parse(await file.text());
  if (confirm("Publish all tables in " + scope + "?")) {
    await call("/publish", "POST", draft);
    await tables();
  }
});
el("bucket").onsubmit = action(async () => {
  const name = value("bucketName");
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name)) throw Error("Invalid bucket name");
  await call("/buckets/" + name, "POST", { public: el("public").checked });
  el("bucket").reset();
  await buckets();
});
async function buckets() {
  const records = await call("/buckets");
  el("storage").replaceChildren();
  for (const bucket of records) row("storage", node("strong", bucket.name), bucket.public ? "Public" : "Private", bucket.files + " files", bucket.bytes + " bytes");
}
function switches() {
  const target = el("switches");
  target.replaceChildren();
  for (const type of catalog.filter((t) => t.includes(value("filter").toLowerCase()))) {
    const active = enabled.includes(type);
    const control = button(type, async () => {
      if (!active || confirm("Block new " + type + " connections on this VPS?")) {
        enabled = (await api("/drivers/" + type, "PUT", { enabled: !active })).enabled;
        switches();
      }
    });
    control.setAttribute("role", "switch");
    control.setAttribute("aria-checked", String(active));
    control.append(node("span", active ? "ON" : "OFF"));
    target.append(control);
  }
}
el("filter").oninput = switches;
async function view(id) {
  if (id === "users") await users();
  if (id === "keys") await keys();
  if (id === "tables") await tables();
  if (id === "buckets") await buckets();
  if (id === "drivers") {
    const policy = await api("/drivers");
    catalog = policy.drivers;
    enabled = policy.enabled;
    switches();
  }
  for (const tab of document.querySelectorAll("[data-view]")) {
    el(tab.dataset.view).hidden = tab.dataset.view !== id;
    tab.setAttribute("aria-pressed", String(tab.dataset.view === id));
  }
}
for (const tab of document.querySelectorAll("[data-view]")) tab.onclick = action(() => view(tab.dataset.view));
