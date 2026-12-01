// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import type { Plugin } from "vite";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

import { assertVerificationEnv } from "./src/lib/verification/envPreflight";

// Fails a Vercel build whose verification environment is incomplete, before the
// deployment exists to take traffic. Off-Vercel builds only warn: a local
// checkout has no business holding the production sending key.
function verificationEnvPreflight() {
  return {
    name: "watchdive-verification-env-preflight",
    apply: "build" as const,
    buildStart() {
      assertVerificationEnv(process.env);
    },
  };
}

// The captured documents are served without the TanStack application shell.
function previewMeasurementEntry(): Plugin {
  return {
    name: "watchdive-prelaunch-measurement",
    apply: "build",
    applyToEnvironment: (environment) => environment.name === "client",
    generateBundle(_options, bundle) {
      const chunk = Object.values(bundle).find(item => item.type === "chunk" &&
        item.facadeModuleId?.endsWith("/prelaunchPreview/measurement.tsx"));
      if (!chunk) this.error("Missing Prelaunch measurement bundle");
      this.emitFile({ type: "asset", fileName: "prelaunch-preview/measurement.js",
        source: `import "/${chunk.fileName}";` });
    },
  };
}

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    client: { entry: "client" },
  },
  // Build target for hosting. In the Lovable sandbox this is forced back to
  // cloudflare-module; on Vercel's build (non-sandbox) this makes nitro emit
  // the Vercel output structure so SSR + server functions are served correctly.
  //
  // Set document caching in server.ts, where the response status, cookies,
  // and sensitive request paths can be checked before enabling shared cache.
  // The deployment's compute region is configured in vercel.json.
  nitro: { preset: "vercel" },
  vite: {
    plugins: [verificationEnvPreflight(), previewMeasurementEntry()],
    build: {
      // Fonts stay files. The 1 KB Hangul cut for the language picker would
      // otherwise be base64'd into the render-blocking stylesheet of every
      // locale, though only a page that shows Hangul ever fetches it.
      assetsInlineLimit: (filePath: string) => (filePath.endsWith(".woff2") ? false : undefined),
    },
  },
});
