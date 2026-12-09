/** Text embeddings via Voyage AI. The dimension must equal the `knowledge_chunks.embedding` column. */
export const EMBEDDING_MODEL = "voyage-4";
export const EMBEDDING_DIMENSION = 1024;
const ENDPOINT = "https://api.voyageai.com/v1/embeddings";
const BATCH_SIZE = 50;

export type EmbeddingInputType = "document" | "query";

type VoyageResponse = { data: { index: number; embedding: number[] }[] };

function failureMessage(status: number): string {
  if (status === 401 || status === 403) return "The embeddings key was rejected. Check VOYAGE_API_KEY.";
  if (status === 402) return "The embeddings account is out of credit. Add credit or a payment method with Voyage to keep indexing.";
  if (status === 429) return "The embeddings service is busy right now. Try again in a moment.";
  return `Could not build the semantic index (HTTP ${status}).`;
}

/** Embed texts in batches of at most 50, returning one vector per input, in input order. */
export async function embedTexts(
  inputs: string[],
  inputType: EmbeddingInputType = "document",
  apiKey: string | undefined = process.env["VOYAGE_API_KEY"],
  fetchImpl: typeof fetch = fetch,
): Promise<number[][]> {
  if (inputs.length === 0) return [];
  if (!apiKey) throw new Error("Embeddings are not configured. Set VOYAGE_API_KEY.");

  const out: number[][] = [];
  for (let i = 0; i < inputs.length; i += BATCH_SIZE) {
    const batch = inputs.slice(i, i + BATCH_SIZE);
    const res = await fetchImpl(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ input: batch, model: EMBEDDING_MODEL, input_type: inputType, output_dimension: EMBEDDING_DIMENSION }),
    });
    if (!res.ok) throw new Error(failureMessage(res.status));

    const json = (await res.json()) as VoyageResponse;
    const sorted = [...json.data].sort((a, b) => a.index - b.index);
    if (sorted.length !== batch.length) throw new Error("The embeddings service returned an unexpected number of vectors.");
    for (const item of sorted) {
      if (item.embedding.length !== EMBEDDING_DIMENSION) {
        throw new Error(`Embedding dimension ${item.embedding.length} does not match the expected ${EMBEDDING_DIMENSION}.`);
      }
      out.push(item.embedding);
    }
  }
  return out;
}
