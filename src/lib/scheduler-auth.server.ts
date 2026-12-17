import { createHash, timingSafeEqual } from "node:crypto";
import { verifyCronRequest } from "./cron-auth.server";

const digest = (v: string) => createHash("sha256").update(v, "utf8").digest();

/**
 * Authorizes a scheduler call. Accepts CRON_SECRET (or its previous value during rotation) first,
 * without touching the database; falls back to the legacy per-database scheduler token.
 */
export async function isAuthorizedScheduler(
  authHeader: string | null,
  env: { CRON_SECRET?: string | undefined; CRON_SECRET_PREVIOUS?: string | undefined },
  lookupDbToken: () => Promise<string | null | undefined>,
): Promise<boolean> {
  const token = /^Bearer (\S+)$/.exec(authHeader ?? "")?.[1];
  if (!token) return false;
  if (env.CRON_SECRET && verifyCronRequest(authHeader, env.CRON_SECRET, env.CRON_SECRET_PREVIOUS)) return true;
  const dbToken = await lookupDbToken();
  return !!dbToken && timingSafeEqual(digest(token), digest(dbToken));
}
