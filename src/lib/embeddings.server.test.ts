import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { EMBEDDING_DIMENSION, embedTexts } from "./embeddings.server";

type Call = { url: string; headers: Record<string, string>; body: { input: string[]; model: string; input_type: string; output_dimension: number } };

function fakeFetch(options: { dimension?: number; reverse?: boolean; status?: number; text?: string } = {}) {
  const calls: Call[] = [];
  const impl = (async (url: string, init: { headers: Record<string, string>; body: string }) => {
    const body = JSON.parse(init.body) as Call["body"];
    calls.push({ url, headers: init.headers, body });
    if (options.status && options.status !== 200) {
      return new Response(options.text ?? "error", { status: options.status });
    }
    const dim = options.dimension ?? EMBEDDING_DIMENSION;
    const data = body.input.map((text, index) => ({ index, embedding: new Array<number>(dim).fill(text.length) }));
    return Response.json({ data: options.reverse ? [...data].reverse() : data });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

const inputs = (n: number) => Array.from({ length: n }, (_, i) => "x".repeat(i + 1));

async function errorMessage(run: () => Promise<unknown>): Promise<string> {
  try {
    await run();
  } catch (e) {
    return (e as Error).message;
  }
  return "";
}

describe("embedTexts", () => {
  it("returns no vectors and makes no request for empty input", async () => {
    const { impl, calls } = fakeFetch();
    expect(await embedTexts([], "document", "key", impl)).toEqual([]);
    expect(calls.length).toBe(0);
  });

  it("splits 120 inputs into 3 requests of at most 50", async () => {
    const { impl, calls } = fakeFetch();
    const vectors = await embedTexts(inputs(120), "document", "key", impl);
    expect(vectors.length).toBe(120);
    expect(calls.length).toBe(3);
    expect(calls.every((c) => c.body.input.length <= 50)).toBe(true);
  });

  it("keeps vectors in input order when the API returns them shuffled", async () => {
    const { impl } = fakeFetch({ reverse: true });
    const vectors = await embedTexts(inputs(5), "query", "key", impl);
    expect(vectors.map((v) => v[0])).toEqual([1, 2, 3, 4, 5]);
  });

  it("sends the model, input type, dimension and bearer key to Voyage", async () => {
    const { impl, calls } = fakeFetch();
    await embedTexts(["hello"], "query", "secret-key", impl);
    expect(calls[0]!.url).toBe("https://api.voyageai.com/v1/embeddings");
    expect(calls[0]!.headers["Authorization"]).toBe("Bearer secret-key");
    expect(calls[0]!.body.model).toBe("voyage-4");
    expect(calls[0]!.body.input_type).toBe("query");
    expect(calls[0]!.body.output_dimension).toBe(EMBEDDING_DIMENSION);
  });

  it("maps HTTP 429 to a busy message", async () => {
    const { impl } = fakeFetch({ status: 429 });
    expect((await errorMessage(() => embedTexts(["a"], "document", "key", impl))).includes("busy")).toBe(true);
  });

  it("maps 401 to a key message without leaking the key", async () => {
    const { impl } = fakeFetch({ status: 401, text: "bad key secret-key" });
    let message = "";
    try {
      await embedTexts(["a"], "document", "secret-key", impl);
    } catch (e) {
      message = (e as Error).message;
    }
    expect(message.includes("VOYAGE_API_KEY")).toBe(true);
    expect(message.includes("secret-key")).toBe(false);
  });

  it("rejects vectors whose length is not the configured dimension", async () => {
    const { impl } = fakeFetch({ dimension: 5 });
    expect((await errorMessage(() => embedTexts(["a"], "document", "key", impl))).includes("dimension")).toBe(true);
  });

  it("fails clearly when the Voyage key is missing", async () => {
    const { impl } = fakeFetch();
    expect((await errorMessage(() => embedTexts(["a"], "document", "", impl))).includes("VOYAGE_API_KEY")).toBe(true);
  });
});

describe("database vector dimension", () => {
  it("matches the embedding column defined by the latest migration", () => {
    const dir = "supabase/migrations";
    const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
    let latest: number | undefined;
    for (const file of files) {
      const sql = readFileSync(`${dir}/${file}`, "utf8");
      for (const match of sql.matchAll(/embedding\s+(?:type\s+)?vector\((\d+)\)/gi)) latest = Number(match[1]);
    }
    expect(latest).toBe(EMBEDDING_DIMENSION);
  });
});
