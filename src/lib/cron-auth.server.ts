import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value, "utf8").digest();

function same(a: string, b: string): boolean {
  return timingSafeEqual(digest(a), digest(b));
}

/** Constant-time check of a `Bearer <secret>` header against the current (and optional previous) cron secret. */
export function verifyCronRequest(authHeader: string | null, current: string, previous?: string): boolean {
  if (!current) return false;
  const token = /^Bearer ([^\s,]+)$/.exec(authHeader ?? "")?.[1];
  if (!token) return false;
  const okCurrent = same(token, current);
  const okPrevious = previous ? same(token, previous) : false;
  return okCurrent || okPrevious;
}

/** Route helper: null when authorized, otherwise the Response to return. */
export function authenticateCronRequest(request: Request): Response | null {
  const current = process.env["CRON_SECRET"];
  if (!current) return new Response("Server configuration error", { status: 500 });
  const ok = verifyCronRequest(request.headers.get("authorization"), current, process.env["CRON_SECRET_PREVIOUS"]);
  return ok ? null : new Response("Unauthorized", { status: 401 });
}
