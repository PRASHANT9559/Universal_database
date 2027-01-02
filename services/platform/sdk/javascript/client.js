export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export class UniversalClient {
  #root;
  #session;
  constructor(base) {
    const url = new URL(base);
    if (url.username || url.password || url.search || url.hash || !/^\/v1\/[a-z][a-z0-9-]{0,39}\/(development|test|production)$/.test(url.pathname) || !(url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))) {
      throw new TypeError("Use a project HTTPS base or loopback");
    }
    this.#root = url.href;
  }
  async #call(path, method = "GET", body, auth = true) {
    const headers = {};
    if (auth && this.#session) headers.authorization = "Bearer " + this.#session.access;
    if (body) headers["content-type"] = "application/json";
    const res = await fetch(this.#root + path, { method, headers, redirect: "error", signal: AbortSignal.timeout(15000), body: body ? JSON.stringify(body) : undefined });
    const data = await res.json();
    if (!res.ok) throw new ApiError(res.status, data.error);
    return data;
  }
  async login(email, password) {
    this.#session = undefined;
    this.#session = await this.#call("/login", "POST", { email, password }, false);
  }
  async oauth(provider, { link = false } = {}) {
    if (!["google", "github"].includes(provider) || new URL(this.#root).origin !== window.location.origin) throw new TypeError("Use Google or GitHub on the platform origin");
    if (link && !this.#session) throw new ApiError(401, "Login required");
    const popup = window.open("about:blank", "_blank", "popup,width=540,height=680");
    if (!popup) throw new Error("Allow sign-in popups");
    try {
      const { url } = await this.#call("/oauth/" + provider + "/start", "POST", { link }, link);
      const result = await new Promise((resolve, reject) => {
        const done = (value) => {
          window.removeEventListener("message", receive);
          clearInterval(timer);
          if (value) resolve(value);
          else reject(new Error("Sign-in closed or expired"));
        };
        const receive = (event) => {
          if (event.source === popup && event.origin === window.location.origin && event.data?.type === "ud.oauth") done(event.data.result);
        };
        const until = Date.now() + 300000;
        const timer = setInterval(() => {
          if (popup.closed || Date.now() > until) done();
        }, 1000);
        window.addEventListener("message", receive);
        popup.location.href = url;
      });
      if (result.cancelled) return false;
      if (link) return result.linked === provider;
      if (!result.access || !result.refresh) throw new ApiError(401, "Invalid sign-in response");
      this.#session = result;
      return true;
    } finally {
      popup.close();
    }
  }
  requestCode(email, purpose) {
    return this.#call("/otp/request", "POST", { email, purpose }, false);
  }
  confirmCode(email, purpose, code, password) {
    return this.#call("/otp/confirm", "POST", { email, purpose, code, password }, false);
  }
  async refresh() {
    if (!this.#session) throw new ApiError(401, "Login required");
    this.#session = await this.#call("/refresh", "POST", { refresh: this.#session.refresh }, false);
  }
  async logout() {
    try {
      await this.#call("/logout", "POST");
    } finally {
      this.#session = undefined;
    }
  }
  #path(table, id) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table) || (id !== undefined && !Number.isSafeInteger(id))) throw new TypeError("Invalid table or row");
    return "/data/" + table + (id === undefined ? "" : "/" + id);
  }
  contract() {
    return this.#call("/openapi.json");
  }
  list(table, after = 0, limit = 50) {
    return this.#call(this.#path(table) + "?" + new URLSearchParams({ after, limit }));
  }
  get(table, id) {
    return this.#call(this.#path(table, id));
  }
  insert(table, data) {
    return this.#call(this.#path(table), "POST", data);
  }
  update(table, id, data) {
    return this.#call(this.#path(table, id), "PATCH", data);
  }
  remove(table, id) {
    return this.#call(this.#path(table, id), "DELETE");
  }
  graphql(query, variables = {}) {
    return this.#call("/graphql", "POST", { query, variables });
  }
}
