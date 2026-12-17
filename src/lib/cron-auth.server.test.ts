import { describe, expect, it } from "bun:test";
import { verifyCronRequest } from "./cron-auth.server";

describe("verifyCronRequest", () => {
  it("rejects a missing header", () => {
    expect(verifyCronRequest(null, "cur")).toBe(false);
  });
  it("rejects a wrong secret", () => {
    expect(verifyCronRequest("Bearer nope", "cur")).toBe(false);
  });
  it("accepts the current secret", () => {
    expect(verifyCronRequest("Bearer cur", "cur")).toBe(true);
  });
  it("accepts the previous secret only when provided", () => {
    expect(verifyCronRequest("Bearer old", "cur", "old")).toBe(true);
    expect(verifyCronRequest("Bearer old", "cur")).toBe(false);
    expect(verifyCronRequest("Bearer old", "cur", "")).toBe(false);
  });
  it("handles different-length secrets without throwing", () => {
    expect(verifyCronRequest("Bearer a", "a-much-longer-secret")).toBe(false);
  });
  it("rejects malformed schemes and an empty current secret", () => {
    expect(verifyCronRequest("Basic cur", "cur")).toBe(false);
    expect(verifyCronRequest("Bearer ", "")).toBe(false);
    expect(verifyCronRequest("Bearer x", "")).toBe(false);
  });
});
