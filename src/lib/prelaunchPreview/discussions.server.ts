import { createHmac } from "node:crypto";
import { readConversionRestConfig } from "../analytics/googleConversions.server";

const feed = "wd:discussions:v1:questions";
const pageSize = 30;

// Deduplicate retries and enforce a short posting interval across all instances.
const append = `
local previous = redis.call("GET", KEYS[2])
if previous then return previous end
if redis.call("EXISTS", KEYS[3]) == 1 then return "limited" end
local id = redis.call("XADD", KEYS[1], "*", "question", ARGV[1])
redis.call("SET", KEYS[2], id, "EX", 86400)
redis.call("SET", KEYS[3], "1", "EX", 30)
return id`;

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

export async function discussions(request: Request) {
  const config = readConversionRestConfig(process.env);
  if (!config) return reply({ error: "unavailable" }, 503);
  async function redis(...args: (string | number)[]) {
    const response = await fetch(config!.redisUrl, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
      headers: { authorization: `Bearer ${config!.redisToken}`, "content-type": "application/json" },
      body: JSON.stringify(args),
    });
    if (!response.ok) throw new Error("unavailable");
    const data = await response.json();
    if (data.error) throw new Error("unavailable");
    return data.result;
  }

  try {
    if (request.method === "GET") {
      const before = new URL(request.url).searchParams.get("before");
      if (before !== null && !/^\d{1,16}-\d{1,12}$/.test(before)) return reply({ error: "invalid_cursor" }, 400);
      const rows: [string, string[]][] = await redis("XREVRANGE", feed, before ? "(" + before : "+", "-", "COUNT", pageSize + 1);
      const posts = rows.slice(0, pageSize).map(([id, fields]) => ({ id, question: fields[1] }));
      return reply({ posts, next: rows.length > pageSize ? posts[posts.length - 1].id : null });
    }
    if (request.headers.get("origin") !== new URL(request.url).origin) return reply({ error: "origin" }, 403);
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({ error: "json_required" }, 415);
    if (Number(request.headers.get("content-length")) > 12000) return reply({ error: "too_long" }, 413);
    const input = await request.json().catch(() => null);
    const question = typeof input?.question === "string" ? input.question.trim() : "";
    if (!question || question.length > 1200 || typeof input?.id !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.id)) {
      return reply({ error: "invalid_question" }, 400);
    }
    const visitor = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const digest = createHmac("sha256", config.redisToken).update(visitor).digest("hex");
    const id = await redis("EVAL", append, 3, feed, feed + ":request:" + input.id, feed + ":rate:" + digest, question);
    return id === "limited" ? reply({ error: "limited" }, 429) : reply({ id, question }, 201);
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
}
