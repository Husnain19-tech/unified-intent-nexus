import { describe, expect, it } from "bun:test";
import { getAiStatus, getHttpStatus } from "./ai-errors.server";

describe("getHttpStatus", () => {
  it("reads a direct HTTP status", () => {
    expect(getHttpStatus({ status: 402 })).toBe(402);
  });

  it("reads statusCode from a nested provider cause", () => {
    expect(getHttpStatus({ name: "NoOutputGeneratedError", cause: { statusCode: 403 } })).toBe(403);
  });

  it("reads a nested response status", () => {
    expect(getHttpStatus({ cause: { response: { status: 429 } } })).toBe(429);
  });

  it("searches aggregate errors", () => {
    expect(getHttpStatus({ errors: [{ message: "parse failed" }, { statusCode: 503 }] })).toBe(503);
  });

  it("handles cyclic causes without looping", () => {
    const error: { cause?: unknown; status?: number } = {};
    error.cause = error;
    expect(getHttpStatus(error)).toBeUndefined();
  });

  it("ignores invalid status values", () => {
    expect(getHttpStatus({ status: "402", cause: { statusCode: 99 } })).toBeUndefined();
  });

  it("handles primitive and null values", () => {
    expect(getHttpStatus(null)).toBeUndefined();
    expect(getHttpStatus("provider failed")).toBeUndefined();
  });
});

describe("getAiStatus", () => {
  it("maps Anthropic overloaded (529) to rate-limit 429", () => {
    expect(getAiStatus({ statusCode: 529 })).toBe(429);
  });

  it("maps a 400 low-credit-balance response to 402", () => {
    const error = { statusCode: 400, message: "Your credit balance is too low to access the Anthropic API." };
    expect(getAiStatus(error)).toBe(402);
  });

  it("finds the low-credit message on a nested cause", () => {
    const error = { cause: { statusCode: 400, responseBody: '{"error":{"message":"credit balance is too low"}}' } };
    expect(getAiStatus(error)).toBe(402);
  });

  it("leaves other statuses unchanged", () => {
    expect(getAiStatus({ statusCode: 400, message: "bad request" })).toBe(400);
    expect(getAiStatus({ statusCode: 401 })).toBe(401);
    expect(getAiStatus({ statusCode: 429 })).toBe(429);
  });

  it("returns undefined when there is no status", () => {
    expect(getAiStatus(new Error("network down"))).toBeUndefined();
  });
});

import { aiErrorMessage } from "./ai-errors.server";

describe("getAiStatus with Anthropic error types", () => {
  it("maps an overloaded_error body without HTTP status to 429", () => {
    expect(getAiStatus({ data: { error: { type: "overloaded_error" } } })).toBe(429);
  });
  it("maps rate_limit_error nested in a cause to 429", () => {
    expect(getAiStatus({ cause: { error: { type: "rate_limit_error" } } })).toBe(429);
  });
  it("maps billing_error to 402", () => {
    expect(getAiStatus({ data: { error: { type: "billing_error" } } })).toBe(402);
  });
});

describe("aiErrorMessage", () => {
  it("returns friendly text for 429, 402 and 403 without provider detail", () => {
    expect(aiErrorMessage({ status: 429, message: "req_abc secret" })).toBe("The AI service is busy. Try again shortly.");
    expect(aiErrorMessage({ status: 402 })).toBe("Out of AI credits — add credits to continue.");
    expect(aiErrorMessage({ status: 403 })).toBe("AI access is blocked for this workspace.");
  });
  it("maps timeouts and aborts", () => {
    const e = new Error("aborted");
    e.name = "TimeoutError";
    expect(aiErrorMessage(e)).toBe("The AI service took too long. Try again.");
  });
  it("returns undefined for unknown errors so callers rethrow", () => {
    expect(aiErrorMessage(new Error("boom"))).toBeUndefined();
  });
});
