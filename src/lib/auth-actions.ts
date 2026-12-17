/** Email/password auth helpers over the Supabase client. Errors are plain strings, never stacks. */
export type AuthClientLike = {
  auth: {
    signInWithPassword(args: { email: string; password: string }): Promise<{ error: { message: string } | null }>;
    signUp(args: {
      email: string;
      password: string;
      options?: { emailRedirectTo?: string };
    }): Promise<{ error: { message: string } | null; data: { session: unknown } | null }>;
  };
};

export type AuthResult = { error: string | null };
export type SignUpResult = AuthResult & { needsConfirmation?: boolean };

async function defaultClient(): Promise<AuthClientLike> {
  const { supabase } = await import("@/integrations/supabase/client");
  return supabase as unknown as AuthClientLike;
}

function firstLine(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e);
  return raw.split("\n")[0]?.trim() || "Something went wrong";
}

export async function signInWithPassword(
  email: string,
  password: string,
  client?: AuthClientLike,
): Promise<AuthResult> {
  const e = email.trim();
  if (!e) return { error: "Enter your email address." };
  if (!password) return { error: "Enter your password." };
  try {
    const c = client ?? (await defaultClient());
    const { error } = await c.auth.signInWithPassword({ email: e, password });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: firstLine(err) };
  }
}

export async function signUpWithPassword(
  email: string,
  password: string,
  redirectTo: string,
  client?: AuthClientLike,
): Promise<SignUpResult> {
  const e = email.trim();
  if (!e) return { error: "Enter your email address." };
  if (!password) return { error: "Choose a password." };
  try {
    const c = client ?? (await defaultClient());
    const { error, data } = await c.auth.signUp({
      email: e,
      password,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) return { error: error.message };
    return { error: null, needsConfirmation: !data?.session };
  } catch (err) {
    return { error: firstLine(err) };
  }
}
