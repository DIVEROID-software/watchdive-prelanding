import { createFileRoute } from "@tanstack/react-router";

import { prelaunchPreviewResponse } from "@/lib/prelaunchPreview/respond";

export const Route = createFileRoute("/prelaunch-preview/reservation")({
  server: {
    handlers: {
      GET: ({ request }) => prelaunchPreviewResponse(request),
      HEAD: ({ request }) => prelaunchPreviewResponse(request),
    },
  },
});
