// Project Studio exports are also consumed by services/platform/resources.js.
export function contract(scope, tables) {
  const paths = Object.create(null);
  for (const table of tables) {
    const properties = Object.create(null);
    const required = [];
    for (const column of table.columns) {
      const type = ["integer", "bigint"].includes(column.type) ? "integer" : column.type === "decimal" ? "number" : column.type === "boolean" ? "boolean" : "string";
      if (column.primaryKey) continue;
      properties[column.name] = { type: column.nullable ? [type, "null"] : type };
      if (!column.nullable) required.push(column.name);
    }
    const response = { 200: { description: "Success" }, 401: { description: "Invalid credential" }, 403: { description: "Permission denied or driver disabled" }, 409: { description: "Constraint violation" } };
    const body = (partial) => ({
      required: true,
      content: {
        "application/json": {
          schema: { type: "object", properties, additionalProperties: false, ...(partial ? { minProperties: 1 } : { required }) },
        },
      },
    });
    const path = "/data/" + table.name;
    paths[path] = {
      get: {
        summary: "List " + table.name,
        parameters: ["after", "limit"].map((name) => ({
          in: "query",
          name,
          schema: name === "after" ? { type: "integer", minimum: 0 } : { type: "integer", minimum: 1, maximum: 200 },
        })),
        responses: response,
      },
      post: { summary: "Insert row", requestBody: body(false), responses: response },
    };
    paths[path + "/{id}"] = {
      parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
      get: { summary: "Read row", responses: response },
      patch: { summary: "Edit row", requestBody: body(true), responses: response },
      delete: { summary: "Delete row", responses: response },
    };
  }
  return { openapi: "3.1.0", info: { title: scope, version: "1" }, servers: [{ url: "/v1/" + scope }], security: [{ bearer: [] }], components: { securitySchemes: { bearer: { type: "http", scheme: "bearer" } } }, paths };
}
