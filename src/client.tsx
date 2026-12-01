import { StrictMode, startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { StartClient } from "@tanstack/react-start/client";

// This import also gives the standalone documents a separately addressable client chunk.
if (document.querySelector('script[src="/prelaunch-preview/measurement.js"]')) {
  void import("./lib/prelaunchPreview/measurement");
} else {
  startTransition(() => {
    hydrateRoot(document, <StrictMode><StartClient /></StrictMode>);
  });
}
