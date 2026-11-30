import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/prelaunch-preview/poll")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { previewPollResponse } = await import("@/lib/prelaunchPreview/signupRequest");
        const { pollVerification } = await import("@/lib/api/waitlist.functions");
        return previewPollResponse(request, (handle) => pollVerification({ data: { handle } }));
      },
    },
  },
});
