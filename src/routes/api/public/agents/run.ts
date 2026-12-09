import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/agents/run")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!/^Bearer \S+$/.test(request.headers.get("authorization") ?? "")) {
          return new Response("Unauthorized", { status: 401 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const db = supabaseAdmin as any;

        // CRON_SECRET (or the previous one) first; legacy per-database scheduler token as fallback.
        const { isAuthorizedScheduler } = await import("@/lib/scheduler-auth.server");
        const allowed = await isAuthorizedScheduler(
          request.headers.get("authorization"),
          {
            CRON_SECRET: process.env["CRON_SECRET"],
            CRON_SECRET_PREVIOUS: process.env["CRON_SECRET_PREVIOUS"],
          },
          async () => {
            const { data: row } = await db.from("scheduler_tokens").select("token").eq("id", 1).maybeSingle();
            return row?.token ?? null;
          },
        );
        if (!allowed) return new Response("Unauthorized", { status: 401 });

        const key = process.env["ANTHROPIC_API_KEY"];
        if (!key) return new Response("AI not configured", { status: 500 });

        const { runAgents } = await import("@/lib/agents.server");
        const { data: orgs } = await db.from("organizations").select("id").limit(20);
        const results: Record<string, unknown> = {};
        for (const org of (orgs ?? []) as { id: string }[]) {
          try {
            results[org.id] = await runAgents(db, org.id, key, "schedule");
          } catch (error) {
            results[org.id] = { status: "error", reason: (error as Error).message };
          }
        }
        return Response.json({ ok: true, results });
      },
    },
  },
});
