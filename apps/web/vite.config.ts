import { PRESETS } from "../../packages/api/src/invites/card";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  server: {
    port: 3001,
  },
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      // A design preview is drawn in the browser, so its page is the same for everyone: built once and served as a
      // file, which costs no Worker request. `preview/kite.html` answers `/preview/kite` with no redirect.
      pages: PRESETS.map((preset) => ({ path: `/preview/${preset}` })),
      prerender: { enabled: true, crawlLinks: false, autoStaticPathsDiscovery: false, autoSubfolderIndex: false, failOnError: true },
    }),
    viteReact(),
  ],
});
