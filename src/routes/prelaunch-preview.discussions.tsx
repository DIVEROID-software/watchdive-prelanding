import { createFileRoute } from "@tanstack/react-router";

import { prelaunchPreviewResponse } from "@/lib/prelaunchPreview/respond";

export const Route = createFileRoute("/prelaunch-preview/discussions")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (request.headers.get("accept") !== "application/json") return prelaunchPreviewResponse(request);
        const { discussions } = await import("@/lib/prelaunchPreview/discussions.server");
        return discussions(request);
      },
      POST: async ({ request }) => {
        const { discussions } = await import("@/lib/prelaunchPreview/discussions.server");
        return discussions(request);
      },
      HEAD: ({ request }) => prelaunchPreviewResponse(request),
    },
  },
});
