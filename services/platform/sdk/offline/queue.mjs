// Use one persistent store per signed-in user and environment. Never store credentials.
export function offlineQueue(base, owner, store = localStorage, send = fetch) {
  const url = new URL(base.replace(/\/$/, "") + "/sync");
  if (!owner || !/^\/v1\/[a-z][a-z0-9-]*\/(development|test|production)\/sync$/.test(url.pathname) || url.search || url.hash || url.username || url.password || !(url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))))
    throw Error("Invalid sync destination");
  const prefix = "ud:" + url.href + ":" + encodeURIComponent(owner) + ":";
  function pending() {
    const entries = [];
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key?.startsWith(prefix)) entries.push(JSON.parse(store.getItem(key)));
    }
    return entries.sort((a, b) => a.time - b.time);
  }
  function discard(op) {
    store.removeItem(prefix + op);
  }
  async function flush(token) {
    for (const item of pending()) {
      const response = await send(url, { method: "POST", redirect: "error", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(item) });
      if (!response.ok) return { blocked: item.op, status: response.status };
      discard(item.op);
    }
    return { complete: true };
  }
  return {
    pending,
    discard,
    flush,
    edit(table, id, base, changes) {
      const op = crypto.randomUUID();
      // Storage enumeration order is unspecified. Keep timestamps monotonic even after reload.
      const time = Math.max(Date.now(), (pending().at(-1)?.time ?? -1) + 1);
      const item = { owner, table, id, op, time, base: Object.fromEntries(Object.keys(changes).map((k) => [k, base[k]])), changes };
      store.setItem(prefix + op, JSON.stringify(item));
      return op;
    },
    connect(getToken, onResult) {
      const run = () =>
        Promise.resolve()
          .then(getToken)
          .then(flush)
          .then(onResult, () => onResult({ offline: true }));
      window.addEventListener("online", run);
      run();
      return () => window.removeEventListener("online", run);
    },
  };
}
