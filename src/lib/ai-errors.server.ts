/** Safely extracts an HTTP status from nested provider/AI SDK errors. */
export function getHttpStatus(error: unknown): number | undefined {
  const queue: unknown[] = [error];
  const seen = new Set<object>();

  while (queue.length > 0) {
    const current = queue.shift();
    if (typeof current !== "object" || current === null) continue;
    if (seen.has(current)) continue;
    seen.add(current);

    const value = current as {
      status?: unknown;
      statusCode?: unknown;
      response?: { status?: unknown };
      cause?: unknown;
      errors?: unknown[];
    };

    for (const candidate of [value.statusCode, value.status, value.response?.status]) {
      if (typeof candidate === "number" && Number.isInteger(candidate) && candidate >= 100 && candidate <= 599) {
        return candidate;
      }
    }

    if (value.cause !== undefined) queue.push(value.cause);
    if (Array.isArray(value.errors)) queue.push(...value.errors);
  }

  return undefined;
}

/** Anthropic error `type` values found in an error body (also seen as SSE error events mid-stream). */
function findProviderErrorType(error: unknown): string | undefined {
  const queue: unknown[] = [error];
  const seen = new Set<object>();
  while (queue.length > 0) {
    const current = queue.shift();
    if (typeof current !== "object" || current === null || seen.has(current)) continue;
    seen.add(current);
    const v = current as { type?: unknown; error?: unknown; data?: unknown; cause?: unknown; errors?: unknown[] };
    const inner = v.error as { type?: unknown } | undefined;
    if (inner && typeof inner.type === "string" && inner.type.endsWith("_error")) return inner.type;
    if (typeof v.type === "string" && v.type.endsWith("_error")) return v.type;
    for (const next of [v.error, v.data, v.cause]) if (next !== undefined) queue.push(next);
    if (Array.isArray(v.errors)) queue.push(...v.errors);
  }
  return undefined;
}

function collectErrorText(error: unknown): string {
  const parts: string[] = [];
  let current: unknown = error;
  for (let depth = 0; depth < 5 && typeof current === "object" && current !== null; depth++) {
    const value = current as { message?: unknown; responseBody?: unknown; cause?: unknown };
    if (typeof value.message === "string") parts.push(value.message);
    if (typeof value.responseBody === "string") parts.push(value.responseBody);
    current = value.cause;
  }
  return parts.join(" ").toLowerCase();
}

/**
 * HTTP status normalised for Anthropic: overloaded (529) behaves like a rate limit (429), and a
 * 400 saying the credit balance is too low behaves like out-of-credits (402).
 */
export function getAiStatus(error: unknown): number | undefined {
  const status = getHttpStatus(error);
  if (status === undefined) {
    const type = findProviderErrorType(error);
    if (type === "overloaded_error" || type === "rate_limit_error") return 429;
    if (type === "billing_error") return 402;
    if (type === "permission_error") return 403;
  }
  if (status === 529) return 429;
  if (status === 400 && collectErrorText(error).includes("credit balance is too low")) return 402;
  return status;
}

/** Per-request ceiling for AI calls; Azure's front end cuts connections near 230s. */
export const AI_TIMEOUT_MS = 120_000;

/** Friendly message for a known AI failure, or undefined when the caller should rethrow. */
export function aiErrorMessage(error: unknown): string | undefined {
  const name = (error as { name?: unknown } | null)?.name;
  if (name === "TimeoutError" || name === "AbortError") return "The AI service took too long. Try again.";
  const status = getAiStatus(error);
  if (status === 402) return "Out of AI credits — add credits to continue.";
  if (status === 403) return "AI access is blocked for this workspace.";
  if (status === 429) return "The AI service is busy. Try again shortly.";
  return undefined;
}
