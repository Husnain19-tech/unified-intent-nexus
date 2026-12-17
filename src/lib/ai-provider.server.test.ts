import { describe, expect, it } from "bun:test";
import { chunkText, cosine, createClaudeProvider, getClaudeModel } from "./ai-provider.server";

describe("chunkText", () => {
  it("returns no chunks for empty text", () => {
    expect(chunkText("")).toEqual([]);
  });

  it("splits long text into chunks no larger than target plus overlap", () => {
    const text = Array.from({ length: 200 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
    const chunks = chunkText(text);
    expect(chunks.length > 1).toBe(true);
    for (const chunk of chunks) expect(chunk.length <= 1100 + 180).toBe(true);
  });
});

describe("cosine", () => {
  it("is 1 for identical vectors", () => {
    expect(Math.abs(cosine([1, 0], [1, 0]) - 1) < 1e-9).toBe(true);
  });

  it("is 0 when a vector is empty", () => {
    expect(cosine([], [1])).toBe(0);
  });
});

describe("getClaudeModel", () => {
  it("defaults to claude-sonnet-5-5", () => {
    expect(getClaudeModel({})).toBe("claude-sonnet-5-5");
  });

  it("uses ANTHROPIC_MODEL when set", () => {
    expect(getClaudeModel({ ANTHROPIC_MODEL: "claude-opus-5-5" })).toBe("claude-opus-5-5");
  });
});

describe("createClaudeProvider", () => {
  it("returns a callable provider that does not point at Lovable", () => {
    const provider = createClaudeProvider("test-key");
    expect(typeof provider).toBe("function");
    const model = provider(getClaudeModel({})) as { config?: { baseURL?: string } };
    expect(JSON.stringify(model.config ?? {}).toLowerCase().includes("lovable")).toBe(false);
  });
});
