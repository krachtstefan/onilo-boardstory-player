import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import process from "node:process";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig({
  fmt: {
    // Markdown is hand-formatted prose; vendored skills follow upstream. Teachers download the
    // sample file, so it keeps one section per line.
    ignorePatterns: [
      "src/routeTree.gen.ts",
      "**/*.md",
      ".agents/**",
      "skills-lock.json",
      "src/assets/abschnitte-beispiel.json",
    ],
  },
  lint: {
    ignorePatterns: ["src/routeTree.gen.ts"],
    plugins: ["oxc", "typescript", "unicorn", "react", "jsx-a11y", "vitest"],
    categories: { correctness: "error", suspicious: "error" },
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      // The automatic JSX runtime doesn't need React in scope.
      "react/react-in-jsx-scope": "off",
    },
    options: { typeAware: true, typeCheck: true },
  },
  // Playwright runs the tests in e2e.
  test: { environment: "jsdom", dir: "src" },
  resolve: { tsconfigPaths: true },
  // Vite starts one dev server per cache. The one for the Playwright tests brings its own, so it can
  // run next to `pnpm dev`.
  cacheDir: process.env["VITE_CACHE_DIR"] ?? "node_modules/.vite",
  plugins: lazyPlugins(() => [
    tailwindcss(),
    // Tests next to the routes aren't pages.
    tanstackStart({ spa: { enabled: true }, router: { routeFileIgnorePattern: "__tests__" } }),
    viteReact(),
  ]),
});
