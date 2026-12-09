import { describe, expect, it } from "bun:test";
import { healthResponse } from "./health";

describe("healthResponse", () => {
  it("returns 200 with status ok and an ISO time", async () => {
    const res = healthResponse(new Date("2026-12-07T10:00:00.000Z"));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; time: string };
    expect(body.status).toBe("ok");
    expect(body.time).toBe("2026-12-07T10:00:00.000Z");
  });

  it("is never cached and exposes nothing else", async () => {
    const res = healthResponse();
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(["status", "time"]);
  });
});

import { readinessResponse } from "./health";

describe("readinessResponse", () => {
  it("returns 503 naming missing variables, never values", async () => {
    const res = readinessResponse({ SUPABASE_URL: "https://x.supabase.co" });
    expect(res.status).toBe(503);
    const body = (await res.json()) as { status: string; missing: string[] };
    expect(body.status).toBe("not_ready");
    expect(body.missing.includes("ANTHROPIC_API_KEY")).toBe(true);
    expect(JSON.stringify(body).includes("x.supabase.co")).toBe(false);
  });
  it("returns 200 when configuration is complete", async () => {
    const res = readinessResponse({
      SUPABASE_URL: "https://x.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: "p",
      SUPABASE_SERVICE_ROLE_KEY: "s",
      ANTHROPIC_API_KEY: "a",
      VOYAGE_API_KEY: "v",
    });
    expect(res.status).toBe(200);
  });
});
