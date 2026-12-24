import { defineConfig } from "@playwright/test";
import process from "node:process";

// CI tests the production build. Locally a running dev server is reused.
const ci = Boolean(process.env["CI"]);
const url = ci ? "http://localhost:4173" : "http://localhost:3000";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: ci,
  // The example video comes from Onilo's server, which may be slow once.
  retries: ci ? 1 : 0,
  // Each test loads its page and video at four sizes.
  timeout: 60_000,
  reporter: ci ? [["list"], ["github"]] : "list",
  webServer: {
    command: ci ? "pnpm preview --port 4173 --strictPort" : "pnpm dev",
    url,
    reuseExistingServer: !ci,
  },
  // Installed Chrome, because Playwright's Chromium can't play the H.264 video.
  use: { baseURL: url, channel: "chrome", locale: "de-DE", trace: "retain-on-failure" },
});
