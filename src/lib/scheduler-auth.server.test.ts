import { describe, expect, it } from "bun:test";
import { isAuthorizedScheduler } from "./scheduler-auth.server";

describe("isAuthorizedScheduler", () => {
  it("accepts the CRON_SECRET without reading the database token", async () => {
    let lookups = 0;
    const ok = await isAuthorizedScheduler("Bearer cron", { CRON_SECRET: "cron" }, async () => {
      lookups++;
      return "db";
    });
    expect(ok).toBe(true);
    expect(lookups).toBe(0);
  });
  it("accepts the previous cron secret during rotation", async () => {
    expect(await isAuthorizedScheduler("Bearer old", { CRON_SECRET: "new", CRON_SECRET_PREVIOUS: "old" }, async () => null)).toBe(true);
  });
  it("accepts the legacy database token", async () => {
    expect(await isAuthorizedScheduler("Bearer db", { CRON_SECRET: "cron" }, async () => "db")).toBe(true);
  });
  it("rejects missing or wrong credentials", async () => {
    expect(await isAuthorizedScheduler(null, { CRON_SECRET: "cron" }, async () => "db")).toBe(false);
    expect(await isAuthorizedScheduler("Bearer nope", { CRON_SECRET: "cron" }, async () => "db")).toBe(false);
    expect(await isAuthorizedScheduler("Bearer x", {}, async () => null)).toBe(false);
  });
  it("does not query the database when no bearer token was sent", async () => {
    let lookups = 0;
    await isAuthorizedScheduler(null, {}, async () => {
      lookups++;
      return "db";
    });
    expect(lookups).toBe(0);
  });
});
