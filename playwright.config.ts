import { defineConfig } from "@playwright/test";
import process from "node:process";

const ci = Boolean(process.env["CI"]);
const staticPort = 4173;
// Not the port of `pnpm dev`, which may be running at the same time.
const devPort = 4174;
const staticUrl = `http://localhost:${staticPort}`;
const devUrl = `http://localhost:${devPort}`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: ci,
  // The example video comes from Onilo's server, which may be slow once.
  retries: ci ? 1 : 0,
  // Each axe test loads its page and video at four sizes.
  timeout: 60_000,
  reporter: ci ? [["list"], ["github"]] : "list",
  // Neither reuses a running server, because it could belong to another checkout.
  webServer: [
    {
      // The files Vercel serves. CI has already built them.
      command: `${ci ? "" : "pnpm build && "}node e2e/static-server.ts`,
      env: { PORT: String(staticPort) },
      url: staticUrl,
      reuseExistingServer: false,
    },
    {
      command: `vp dev --port ${devPort} --strictPort`,
      env: { VITE_CACHE_DIR: "node_modules/.vite-e2e" },
      url: devUrl,
      reuseExistingServer: false,
    },
  ],
  // Installed Chrome, because Playwright's Chromium can't play the H.264 video.
  use: { channel: "chrome", locale: "de-DE", trace: "retain-on-failure" },
  projects: [
    { name: "static files", use: { baseURL: staticUrl } },
    {
      // React's development build looks into the props of components, so it can fail where the
      // production build works.
      name: "dev server",
      testMatch: "page-errors.spec.ts",
      use: { baseURL: devUrl },
    },
  ],
});
