import { createAnthropic } from "@ai-sdk/anthropic";

/** Claude provider (Anthropic Messages API) used for every chat/reasoning call. */
export function createClaudeProvider(apiKey: string) {
  return createAnthropic({ apiKey });
}

/** Model id for every chat call; override with ANTHROPIC_MODEL. */
export function getClaudeModel(env: Record<string, string | undefined> = process.env): string {
  return env["ANTHROPIC_MODEL"] || "claude-sonnet-5-5";
}

/** Split long text into overlapping, sentence-aware chunks for embedding. */
export function chunkText(text: string, target = 1100, overlap = 180): string[] {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (clean.length <= target) return clean ? [clean] : [];

  const sentences = clean.split(/(?<=[.!?\n])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if ((current + " " + sentence).trim().length > target && current) {
      chunks.push(current.trim());
      current = current.slice(Math.max(0, current.length - overlap));
    }
    current = (current ? current + " " : "") + sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter((c) => c.length > 0);
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
