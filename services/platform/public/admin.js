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
function resetView() {
  for (const form of document.querySelectorAll("#workspace form")) form.reset();
  for (const id of ["result", "status", "history", "scope"]) el(id).replaceChildren();
  el("filter").value = "";
  el("buildForm").hidden = true;
  el("useAI").checked = false;
  studioTables = [];
  for (const id of ["proposal", "studioResult", "flowList", "flowResult", "runs", "sourceTable", "fields", "filterField", "column", "condition", "requiredField", "members", "metrics", "auditRows", "effective", "copies", "people", "issued", "published", "switches", "storage"])
    el(id).replaceChildren();
  hideSecret();
  catalog = [];
  enabled = [];
}
function clear() {
  resetView();
  el("studioTab").hidden = el("opsTab").hidden = el("team").hidden = true;
  el("projectBar").hidden = true;
  el("projects").replaceChildren();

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
    try {
      const scopes = await api("/projects");
      for (const id of scopes) el("projects").add(new Option(id, id));
      el("projects").value = scope;
      el("studioTab").hidden = el("opsTab").hidden = el("team").hidden = false;
      el("projectBar").hidden = false;
    } catch {
      /* Project administrators only see the scope they opened. */
    }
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
    row("people", node("strong", user.email), user.verified ? "Verified" : "Unverified", user.status, ...controls);
  }
}
el("search").onsubmit = action(users);
el("invite").onsubmit = action(async () => {
  const { ticket } = await call("/invite", "POST", { email: value("email"), role: value("role"), team: value("team") || undefined });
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
    studioTables = [];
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
  if (id === "studio") {
    if (!studioTables.length) await loadTables();
    await historyView();
  }
  if (id === "enterprise") {
    await teamView();
    await metrics();
    await copies();
    await auditView();
  }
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

el("projects").onchange = (event) => {
  if (busy) {
    el("projects").value = scope;
    return;
  }
  return action(async () => {
    const next = value("projects");
    resetView();
    el("workspace").hidden = true;
    scope = next;
    [el("project").value, el("env").value] = scope.split("/");
    try {
      await view("users");
      el("scope").textContent = scope;
      el("workspace").hidden = false;
    } catch (error) {
      clear();
      throw error;
    }
  })(event);
};

el("request").onsubmit = action(async () => {
  el("result").textContent = "";
  el("status").textContent = "";
  const method = value("method");
  const path = value("endpoint");
  if (!/^\/[a-zA-Z0-9_-][a-zA-Z0-9_./-]*(\?[^#]*)?$/.test(path) || path.includes("..") || path.startsWith("/events/")) throw Error("Enter a project path such as /tables");
  const parseJson = (text) => {
    try {
      return JSON.parse(text);
    } catch {
      throw Error("Check the JSON syntax in the request");
    }
  };
  const extra = parseJson(value("headers") || "{}");
  const headers = new Headers();
  for (const [key, val] of Object.entries(extra)) {
    if (!/^(accept|content-type|x-[a-z0-9-]+)$/i.test(key) || typeof val !== "string") throw Error("Use Accept, Content-Type or X- headers");
    headers.set(key, val);
  }
  headers.set("Authorization", "Bearer " + (value("bearer") || credential));
  let body;
  if (method !== "GET" && value("payload")) {
    body = JSON.stringify(parseJson(value("payload")));
    if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  }
  if (method !== "GET" && !confirm(method + " in " + scope + "?")) return;
  const started = performance.now();
  try {
    const response = await fetch("/v1/" + scope + path, { method, body, headers, redirect: "error", signal: AbortSignal.timeout(15000) });
    const text = await response.text();
    const line = method + " · HTTP " + response.status + " · " + Math.round(performance.now() - started) + " ms";
    el("status").textContent = line;
    el("history").prepend(node("li", line));
    if (el("history").children.length > 10) el("history").lastChild.remove();
    try {
      el("result").textContent = JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      el("result").textContent = text.slice(0, 65536);
    }
  } finally {
    el("bearer").value = "";
    el("headers").value = "";
    el("payload").value = "";
  }
});

function renderRules(rules, preview = false) {
  el("effective").textContent = (preview ? "Preview" : "Effective") + " · Signup " + (rules.blockSignup ? "blocked" : "allowed") + " · API keys " + (rules.blockKeys ? "blocked" : "allowed");
}
async function teamView() {
  const data = await call("/ops/team");
  el("orgName").value = data.organization ?? "";
  renderRules(data);
  el("members").replaceChildren();
  for (const member of data.members) {
    row(
      "members",
      node("strong", member.team + " · " + member.email),
      node("span", member.role + " · " + member.status),
      button("Revoke", async () => {
        if (!confirm("Suspend " + member.email + " and end their access?")) return;
        await call("/ops/members/" + member.owner, "DELETE");
        await teamView();
      }),
    );
  }
}
el("orgForm").onsubmit = action(async () => {
  if (!confirm("Assign all environments of this project to " + value("orgName") + "? Its policies will apply immediately.")) return;
  await call("/ops/organization", "PUT", { organization: value("orgName") });
  await teamView();
});
el("rulesForm").onsubmit = action(async (event) => {
  const body = { level: value("level"), blockSignup: el("blockSignup").checked, blockKeys: el("blockKeys").checked };
  const preview = await call("/ops/policy/preview", "POST", body);
  renderRules(preview, true);
  if (event.submitter === el("applyRules") && confirm("Replace both " + body.level + " rules across all affected environments? Signup " + (body.blockSignup ? "blocked" : "allowed") + ", API keys " + (body.blockKeys ? "blocked" : "allowed") + ".")) {
    renderRules(await call("/ops/policy/apply", "POST", body));
  }
});
async function metrics(method = "GET") {
  el("metrics").textContent = JSON.stringify(await api("/monitor", method), null, 2);
}
el("monitorForm").onsubmit = action((e) => metrics(e.submitter === el("sweep") ? "POST" : "GET"));
async function copies() {
  const data = await call("/ops/recovery");
  for (const item of data.backups) item.time = new Date(item.at).toISOString();
  el("copies").textContent = JSON.stringify(data, null, 2);
}
el("recoveryForm").onsubmit = action(async (event) => {
  const kind = value("kind");
  if (event.submitter === el("snapshot")) await call("/ops/snapshot", "POST", { kind });
  if (event.submitter === el("drill")) {
    const at = value("point") ? new Date(value("point")).getTime() : undefined;
    const report = await call("/ops/drill", "POST", { kind, at });
    if (report.failedStep) {
      await copies();
      throw Error("Drill failed at " + report.failedStep);
    }
  }
  await copies();
});
async function auditView(download = false) {
  const data = await call("/ops/audit?q=" + encodeURIComponent(value("auditText")));
  el("auditRows").textContent = data.map((r) => [new Date(r.at).toISOString(), r.actor, r.action, r.status, r.detail].join(" · ")).join("\n");
  if (download) {
    const link = node("a", "");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    link.download = scope.replace("/", "-") + "-audit.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
}
el("auditForm").onsubmit = action((e) => auditView(e.submitter === el("exportAudit")));

let studioTables = [];
const jsonText = (data) => JSON.stringify(data, null, 2);
function updateFields() {
  const fields = studioTables.find((t) => t.name === value("sourceTable"))?.columns ?? [];
  el("route").value = value("sourceTable");
  for (const id of ["fields", "filterField", "column", "condition", "requiredField"]) {
    const select = el(id);
    select.replaceChildren();
    if (["filterField", "condition"].includes(id)) select.add(new Option("None", ""));
    for (const column of fields) select.add(new Option(column.name, column.name, false, id === "fields"));
  }
}
async function loadTables() {
  studioTables = await call("/tables");
  el("sourceTable").replaceChildren(...studioTables.map((t) => new Option(t.name, t.name)));
  updateFields();
}
el("sourceTable").onchange = updateFields;
el("planForm").onsubmit = action(async () => {
  el("buildForm").hidden = true;
  const plan = await call("/studio/plan", "POST", { description: value("description"), auth: value("access"), role: value("minimum"), ai: el("useAI").checked });
  el("proposal").value = jsonText(plan);
  el("buildForm").hidden = false;
});
el("buildForm").onsubmit = action(async () => {
  const plan = JSON.parse(value("proposal"));
  if (!confirm("Create the reviewed tables and view in " + scope + "?")) return;
  el("studioResult").textContent = jsonText(await call("/studio/build", "POST", { ...plan, approved: true }));
  el("buildForm").hidden = true;
  await loadTables();
});
el("viewForm").onsubmit = action(async (event) => {
  const spec = { route: value("route"), table: value("sourceTable"), fields: Array.from(el("fields").selectedOptions, (o) => o.value), filter: value("filterField"), value: value("match"), auth: value("access"), role: value("minimum") };
  if (event.submitter === el("saveView")) {
    if (!confirm("Publish or replace /views/" + spec.route + " for " + spec.role + " and above in " + scope + "?")) return;
    el("studioResult").textContent = jsonText(await call("/studio/view", "POST", { ...spec, publish: true, approved: true }));
  } else {
    el("request").reset();
    el("method").value = "POST";
    el("endpoint").value = "/studio/view";
    el("payload").value = jsonText(spec);
    el("result").textContent = el("status").textContent = "";
    await view("tester");
  }
});
el("advisor").onsubmit = action(async (event) => {
  const id = event.submitter?.id;
  const apply = id === "indexField",
    analyze = id === "analyze";
  if ((apply || analyze) && !confirm((apply ? "Create an index on " + value("sourceTable") + "." + value("column") : "Run ANALYZE") + " in " + scope + "?")) return;
  const result = await call(apply || id === "compare" ? "/studio/optimize" : "/studio/health", "POST", { ai: el("useAI").checked, apply, analyze, approved: apply || analyze, table: value("sourceTable"), field: value("column"), value: value("lookup") });
  el("studioResult").textContent = jsonText(result);
});
async function historyView() {
  const { flows, ...data } = await call("/studio/workflows");
  el("flowList").replaceChildren();
  for (const f of flows)
    row(
      "flowList",
      node("strong", f.name),
      button("Stop", async () => {
        if (confirm("Remove " + f.name + "?")) {
          await call("/studio/workflows/" + f.name, "DELETE");
          await historyView();
        }
      }),
    );
  el("runs").textContent = jsonText(data);
}
el("reloadRuns").onclick = action(historyView);
el("flowForm").onsubmit = action(async (event) => {
  const approved = event.submitter === el("saveFlow");
  if (approved && !confirm("Run this workflow on future events in " + scope + "?")) return;
  const result = await call("/studio/workflows", "POST", {
    name: value("flowName"),
    table: value("sourceTable"),
    trigger: value("trigger"),
    field: value("condition"),
    value: value("expected"),
    action: value("effect"),
    required: value("requiredField"),
    message: value("message"),
    retries: Number(value("retry")),
    id: Number(value("sampleId")),
    approved,
  });
  el("flowResult").textContent = jsonText(result);
  await historyView();
});
