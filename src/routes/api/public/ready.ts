import { createFileRoute } from "@tanstack/react-router";
import { readinessResponse } from "@/lib/health";

export const Route = createFileRoute("/api/public/ready")({
  server: {
    handlers: {
      GET: async () => readinessResponse(),
    },
  },
});
