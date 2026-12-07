import { missingEnvNames } from "./env.server";

/** Liveness probe payload. Touches no database and reads no secrets. */
export function healthResponse(now: Date = new Date()): Response {
  return new Response(JSON.stringify({ status: "ok", time: now.toISOString() }), {
    status: 200,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/** Readiness probe: 503 plus the names (never values) of missing configuration. */
export function readinessResponse(env: Record<string, string | undefined> = process.env): Response {
  const missing = missingEnvNames(env);
  const ready = missing.length === 0;
  return new Response(JSON.stringify(ready ? { status: "ready" } : { status: "not_ready", missing }), {
    status: ready ? 200 : 503,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
