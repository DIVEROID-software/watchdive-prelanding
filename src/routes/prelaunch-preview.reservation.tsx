import { createFileRoute } from "@tanstack/react-router";

import { prelaunchPreviewResponse } from "@/lib/prelaunchPreview/respond";

export const Route = createFileRoute("/prelaunch-preview/reservation")({
  server: {
    handlers: {
      GET: ({ request }) => prelaunchPreviewResponse(request),
      POST: async ({ request }) => {
        if (request.headers.get("origin") !== new URL(request.url).origin ||
          !request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
          return new Response(null, { status: 403 });
        }
        const form = await request.formData();
        const value = form.get("email");
        const email = typeof value === "string" && value.length <= 320 ? value : undefined;
        return prelaunchPreviewResponse(request, email, form.get("emailMarketingConsent") === "true");
      },
      HEAD: ({ request }) => prelaunchPreviewResponse(request),
    },
  },
});
