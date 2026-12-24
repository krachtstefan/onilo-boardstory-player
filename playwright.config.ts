import { defineConfig } from "@playwright/test";
import process from "node:process";

const ci = Boolean(process.env["CI"]);
const port = 4173;
const url = `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: ci,
  // The example video comes from Onilo's server, which may be slow once.
  retries: ci ? 1 : 0,
  // Each axe test loads its page and video at four sizes.
  timeout: 60_000,
  reporter: ci ? [["list"], ["github"]] : "list",
  // Tests the files Vercel serves. CI has already built them. Never reuses a running server,
  // because it could belong to another checkout.
  webServer: {
    command: `${ci ? "" : "pnpm build && "}node e2e/static-server.ts`,
    env: { PORT: String(port) },
    url,
    reuseExistingServer: false,
  },
  // Installed Chrome, because Playwright's Chromium can't play the H.264 video.
  use: { baseURL: url, channel: "chrome", locale: "de-DE", trace: "retain-on-failure" },
});
