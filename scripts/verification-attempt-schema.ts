// Run with --apply to add the two rich-text columns used by the active email attempt.
import { FIELD_VERIFICATION_ATTEMPT_LOCALE, FIELD_VERIFICATION_CHOICE_DIGEST } from "../src/lib/verification/contracts.ts";
import { createNotionRequest } from "../src/lib/verification/notionLead.ts";

const fields = [FIELD_VERIFICATION_ATTEMPT_LOCALE, FIELD_VERIFICATION_CHOICE_DIGEST];
const db = process.env.NOTION_WAITLIST_DB_ID?.trim();
if (!db || !/^[a-f0-9-]{32,36}$/i.test(db) || !process.env.NOTION_API_KEY) throw new Error("Missing waitlist settings");
if (process.argv.slice(2).some((arg) => arg !== "--apply")) throw new Error("Unknown option");
const request = createNotionRequest(fetch, process.env);
const path = `databases/${db}`;
async function missingFields() {
  const database = (await request("GET", path)) as { properties: Record<string, { type: string }> };
  for (const field of fields) {
    const property = database.properties[field];
    if (property && property.type !== "rich_text") throw new Error(`Unexpected type for ${field}`);
  }
  return fields.filter((field) => !database.properties[field]);
}
const missing = await missingFields();
console.log(JSON.stringify({ missing }));
if (missing.length && process.argv.includes("--apply")) {
  await request("PATCH", path, { properties: Object.fromEntries(missing.map((field) => [field, { rich_text: {} }])) });
  if ((await missingFields()).length) throw new Error("Incomplete verification schema");
  console.log("Verified both waitlist properties");
}
