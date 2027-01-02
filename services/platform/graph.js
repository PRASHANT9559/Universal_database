import { GraphQLBoolean, GraphQLFloat, GraphQLID, GraphQLInputObjectType, GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLSchema, GraphQLString, execute, parse, printSchema, validate, visit } from "graphql";
import { authenticate } from "./identity.js";
import { tableRequest } from "./resources.js";
import { check } from "./store.js";

function schemaFor(scope) {
  const reads = Object.create(null);
  const writes = Object.create(null);
  const id = { type: new GraphQLNonNull(GraphQLID) };
  for (const { definition } of scope.db.prepare("SELECT definition FROM published").all()) {
    const { name, columns } = JSON.parse(definition);
    const output = Object.create(null);
    const input = Object.create(null);
    for (const column of columns) {
      const type = column.primaryKey ? GraphQLID : column.type === "boolean" ? GraphQLBoolean : ["integer", "bigint", "decimal"].includes(column.type) ? GraphQLFloat : GraphQLString;
      // GraphQL reserves names beginning with two underscores.
      const field = /^x*__/.test(column.name) ? "x" + column.name : column.name;
      output[field] = { type, resolve: (row) => row[column.name] };
      if (!column.primaryKey) input[field] = { type };
    }
    const row = new GraphQLObjectType({ name: "Row_" + name, fields: output });
    const resolve = (method) => (_, args) => {
      const body = Object.fromEntries(Object.entries(args.values ?? {}).map(([k, v]) => [/^x+__/.test(k) ? k.slice(1) : k, v]));
      return tableRequest({ scope, method, params: { table: name, id: args.id }, body, query: { after: String(args.after ?? 0), limit: String(args.limit ?? 50) } });
    };
    reads["list_" + name] = { type: new GraphQLList(row), args: { after: { type: GraphQLID }, limit: { type: GraphQLInt } }, resolve: resolve("GET") };
    reads["get_" + name] = { type: row, args: { id }, resolve: resolve("GET") };
    const values = Object.keys(input).length ? { values: { type: new GraphQLNonNull(new GraphQLInputObjectType({ name: "Input_" + name, fields: input })) } } : {};
    writes["insert_" + name] = { type: row, args: values, resolve: resolve("POST") };
    if (values.values) writes["update_" + name] = { type: row, args: { id, ...values }, resolve: resolve("PATCH") };
    writes["delete_" + name] = { type: row, args: { id }, resolve: resolve("DELETE") };
  }
  check(Object.keys(reads).length, 409, "Publish tables first");
  return new GraphQLSchema({ query: new GraphQLObjectType({ name: "Query", fields: reads }), mutation: new GraphQLObjectType({ name: "Mutation", fields: writes }) });
}

export function graph(app, adminKey, enabled) {
  app.get("/graphql/schema", async (req, reply) => {
    await authenticate(req, adminKey);
    return reply.type("text/plain").send(printSchema(schemaFor(req.scope)));
  });
  app.post("/graphql", { bodyLimit: 32768 }, async (req) => {
    await authenticate(req, adminKey);
    check(enabled("sqlite"), 403, "SQLite is disabled");
    const { query, variables } = req.body ?? {};
    check(typeof query === "string" && (!variables || (typeof variables === "object" && !Array.isArray(variables))));
    let document;
    try {
      document = parse(query, { maxTokens: 1000 });
    } catch {
      check(false, 400, "Invalid GraphQL query");
    }
    const [op] = document.definitions;
    check(document.definitions.length === 1 && op.kind === "OperationDefinition" && ["mutation", "query"].includes(op.operation) && op.selectionSet.selections.length === 1, 400, "Use one operation with one root field");
    if (op.operation === "mutation") check(["admin", "writer"].includes(req.actor.role), 403, "Write access required");
    const selected = new Set();
    visit(document, {
      Field(node) {
        check(!node.name.value.startsWith("__"), 400, "Use GET /graphql/schema");
        if (!node.selectionSet) {
          check(!selected.has(node.name.value), 400, "Select each column once");
          selected.add(node.name.value);
        }
      },
      FragmentSpread() {
        check(false);
      },
      InlineFragment() {
        check(false);
      },
    });
    const schema = schemaFor(req.scope);
    const errors = validate(schema, document, undefined, { maxErrors: 5 });
    if (errors.length) return { errors: errors.map(({ message }) => ({ message })) };
    const result = await execute({ schema, document, variableValues: variables });
    if (result.errors) return { errors: result.errors.map(({ originalError: e }) => ({ message: e?.safe ? e.message : "Invalid input or constraint violation" })) };
    return result;
  });
}
