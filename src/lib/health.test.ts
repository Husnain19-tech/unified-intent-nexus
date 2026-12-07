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
