import { UniversalClient, ApiError } from "./client.js";
const db = new UniversalClient(process.env.UD_BASE);
try {
  await db.login(process.env.UD_EMAIL, process.env.UD_PASSWORD);
  try {
    const contract = await db.contract();
    if (!contract.paths["/data/items"]) throw Error("Publish the blank template first");
    console.log("Items:", (await db.list("items")).length);
  } finally {
    await db.logout();
  }
} catch (e) {
  if (!(e instanceof ApiError)) throw e;
  console.error("Request failed", e.status);
  process.exitCode = 1;
}
