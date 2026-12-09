import { describe, expect, it } from "bun:test";
import { signInWithPassword, signUpWithPassword, type AuthClientLike } from "./auth-actions";

function fakeClient(result: { error: { message: string } | null }) {
  const calls: string[] = [];
  const client: AuthClientLike = {
    auth: {
      signInWithPassword: async () => {
        calls.push("signIn");
        return result;
      },
      signUp: async () => {
        calls.push("signUp");
        return { ...result, data: { session: null } };
      },
    },
  };
  return { client, calls };
}

describe("signInWithPassword", () => {
  it("returns no error on success", async () => {
    const { client } = fakeClient({ error: null });
    expect(await signInWithPassword("a@b.co", "secret1", client)).toEqual({ error: null });
  });

  it("returns a readable error for a wrong password", async () => {
    const { client } = fakeClient({ error: { message: "Invalid login credentials" } });
    const r = await signInWithPassword("a@b.co", "bad", client);
    expect(r.error).toBe("Invalid login credentials");
  });

  it("rejects an empty email without calling the client", async () => {
    const { client, calls } = fakeClient({ error: null });
    const r = await signInWithPassword("  ", "secret1", client);
    expect(typeof r.error).toBe("string");
    expect(calls.length).toBe(0);
  });

  it("converts a thrown failure into a plain message", async () => {
    const client: AuthClientLike = {
      auth: {
        signInWithPassword: async () => {
          throw new Error("network down\n    at stack frame");
        },
        signUp: async () => ({ error: null, data: { session: null } }),
      },
    };
    const r = await signInWithPassword("a@b.co", "x", client);
    expect(r.error).toBe("network down");
  });
});

describe("signUpWithPassword", () => {
  it("reports success and whether email confirmation is pending", async () => {
    const { client } = fakeClient({ error: null });
    expect(await signUpWithPassword("a@b.co", "secret1", "https://x.test", client)).toEqual({
      error: null,
      needsConfirmation: true,
    });
  });

  it("rejects an empty email without calling the client", async () => {
    const { client, calls } = fakeClient({ error: null });
    const r = await signUpWithPassword("", "secret1", "https://x.test", client);
    expect(typeof r.error).toBe("string");
    expect(calls.length).toBe(0);
  });
});
