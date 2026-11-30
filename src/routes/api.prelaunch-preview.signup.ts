import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/prelaunch-preview/signup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { previewSignupResponse } = await import("@/lib/prelaunchPreview/signupRequest");
        // Production registration. Isolated tests call previewSignupResponse with a fake join.
        const { joinWaitlist } = await import("@/lib/api/waitlist.functions");
        return previewSignupResponse(request, (input) => joinWaitlist({ data: input }));
      },
    },
  },
});
