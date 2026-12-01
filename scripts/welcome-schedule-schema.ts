// Adds the welcome provider-id column. Dry run unless --apply is passed.
//
//   node --experimental-strip-types --env-file=.env scripts/welcome-schedule-schema.ts
//   node --experimental-strip-types --env-file=.env scripts/welcome-schedule-schema.ts --apply
//
// One rich-text property, `Welcome email id`. Existing properties are not
// renamed, retyped, or removed. No page is queried and no cell is backfilled.
// A name that already exists as another type refuses the write.
import { pathToFileURL } from "node:url";

import { FIELD_WELCOME_EMAIL_ID } from "../src/lib/verification/contracts.ts";
import { createNotionRequest, NotionRequestError } from "../src/lib/verification/notionLead.ts";

const DATABASE_ID = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;

export type WelcomeIdSchemaDatabase = {
  properties?: Record<string, { type?: string }>;
};

export type WelcomeIdSchemaPlan = {
  ok: boolean;
  conflicts: { name: string; reason: "wrong_type"; found?: string }[];
  actions: Array<{ op: "add" | "skip"; name: string; type?: string }>;
  patch: { properties: Record<string, unknown> } | null;
};

export function planWelcomeIdSchema(database: WelcomeIdSchemaDatabase): WelcomeIdSchemaPlan {
  const current = database.properties?.[FIELD_WELCOME_EMAIL_ID];
  if (!current) {
    return {
      ok: true,
      conflicts: [],
      actions: [{ op: "add", name: FIELD_WELCOME_EMAIL_ID, type: "rich_text" }],
      patch: { properties: { [FIELD_WELCOME_EMAIL_ID]: { rich_text: {} } } },
    };
  }
  if (current.type !== "rich_text") {
    return {
      ok: false,
      conflicts: [{ name: FIELD_WELCOME_EMAIL_ID, reason: "wrong_type", found: current.type }],
      actions: [],
      patch: null,
    };
  }
  return {
    ok: true,
    conflicts: [],
    actions: [{ op: "skip", name: FIELD_WELCOME_EMAIL_ID }],
    patch: null,
  };
}

export async function runWelcomeIdSchema(input: {
  args: string[];
  env: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<{ exitCode: number; report: Record<string, unknown> }> {
  let apply = false;
  for (const arg of input.args) {
    if (arg === "--apply") apply = true;
    else if (arg !== "--dry-run") {
      return { exitCode: 1, report: { apply, ok: false, error: "unknown_argument" } };
    }
  }
  const databaseId = (input.env.NOTION_WAITLIST_DB_ID ?? "").trim();
  if (!(input.env.NOTION_API_KEY ?? "").trim() || !DATABASE_ID.test(databaseId)) {
    return { exitCode: 1, report: { apply, ok: false, error: "misconfigured" } };
  }
  const request = createNotionRequest(input.fetchImpl, input.env);
  const path = `databases/${encodeURIComponent(databaseId)}`;
  let plan: WelcomeIdSchemaPlan;
  try {
    plan = planWelcomeIdSchema((await request("GET", path)) as WelcomeIdSchemaDatabase);
  } catch (error) {
    return {
      exitCode: 1,
      report: {
        apply,
        ok: false,
        error: "schema_read_failed",
        status: error instanceof NotionRequestError ? error.status : undefined,
      },
    };
  }
  const shown = { actions: plan.actions, conflicts: plan.conflicts };
  if (!plan.ok) return { exitCode: 2, report: { apply, ok: false, error: "schema_conflict", plan: shown } };
  if (!apply || !plan.patch) return { exitCode: 0, report: { apply, ok: true, applied: false, plan: shown } };
  try {
    await request("PATCH", path, plan.patch);
    const after = planWelcomeIdSchema((await request("GET", path)) as WelcomeIdSchemaDatabase);
    const settled = after.ok && after.patch === null;
    return {
      exitCode: settled ? 0 : 2,
      report: { apply, ok: settled, applied: true, ...(settled ? {} : { error: "verify_failed" }), plan: shown },
    };
  } catch (error) {
    return {
      exitCode: 1,
      report: {
        apply,
        ok: false,
        error: "schema_write_failed",
        status: error instanceof NotionRequestError ? error.status : undefined,
        plan: shown,
      },
    };
  }
}

const isDirect = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirect) {
  const result = await runWelcomeIdSchema({ args: process.argv.slice(2), env: process.env });
  process.stdout.write(`${JSON.stringify(result.report)}\n`);
  process.exitCode = result.exitCode;
}
