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
  if (status === 529) return 429;
  if (status === 400 && collectErrorText(error).includes("credit balance is too low")) return 402;
  return status;
}
