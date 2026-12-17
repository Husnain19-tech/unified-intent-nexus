import { describe, expect, it } from "bun:test";
import { getEnv } from "./env.server";

const valid = {
  SUPABASE_URL: "https://abc.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_secretvalue1",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_secretvalue2",
  ANTHROPIC_API_KEY: "sk-ant-secretvalue3",
  VOYAGE_API_KEY: "pa-secretvalue4",
};

describe("getEnv", () => {
  it("returns a typed object when all required variables are present", () => {
    const env = getEnv(valid);
    expect(env.SUPABASE_URL).toBe(valid.SUPABASE_URL);
    expect(env.ANTHROPIC_MODEL).toBe("claude-sonnet-5-5");
    expect(env.CRON_SECRET).toBeUndefined();
    expect(env.CRON_SECRET_PREVIOUS).toBeUndefined();
  });

  it("names a missing variable", () => {
    const { ANTHROPIC_API_KEY: _omit, ...rest } = valid;
    let message = "";
    try {
      getEnv(rest);
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message.includes("ANTHROPIC_API_KEY")).toBe(true);
  });

  it("never includes provided values in the error", () => {
    let message = "";
    try {
      getEnv({ ...valid, SUPABASE_URL: "not-a-url", VOYAGE_API_KEY: "" });
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message.includes("VOYAGE_API_KEY")).toBe(true);
    expect(message.includes("SUPABASE_URL")).toBe(true);
    for (const v of Object.values(valid)) expect(message.includes(v)).toBe(false);
    expect(message.includes("not-a-url")).toBe(false);
  });

  it("treats an empty optional previous secret as unset", () => {
    expect(getEnv({ ...valid, CRON_SECRET_PREVIOUS: "" }).CRON_SECRET_PREVIOUS).toBeUndefined();
  });
});
