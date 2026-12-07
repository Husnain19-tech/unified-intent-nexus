/** Liveness probe payload. Touches no database and reads no secrets. */
export function healthResponse(now: Date = new Date()): Response {
  return new Response(JSON.stringify({ status: "ok", time: now.toISOString() }), {
    status: 200,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
