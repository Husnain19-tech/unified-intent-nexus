import { z } from "zod";

const nonEmpty = z.string().min(1);
const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional());

const schema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_PUBLISHABLE_KEY: nonEmpty,
  SUPABASE_SERVICE_ROLE_KEY: nonEmpty,
  ANTHROPIC_API_KEY: nonEmpty,
  ANTHROPIC_MODEL: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).default("claude-sonnet-5-5")),
  VOYAGE_API_KEY: nonEmpty,
  CRON_SECRET: optional,
  CRON_SECRET_PREVIOUS: optional,
});

export type Env = z.infer<typeof schema>;

/** Names of missing or invalid variables (never values). */
export function missingEnvNames(source: Record<string, string | undefined> = process.env): string[] {
  const parsed = schema.safeParse(source);
  if (parsed.success) return [];
  return [...new Set(parsed.error.issues.map((i) => String(i.path[0])))];
}

/** Validate server environment. Errors list variable names only, never values. */
export function getEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = schema.safeParse(source);
  if (parsed.success) return parsed.data;
  const names = [...new Set(parsed.error.issues.map((i) => String(i.path[0])))];
  throw new Error(`Invalid or missing environment variables: ${names.join(", ")}`);
}
