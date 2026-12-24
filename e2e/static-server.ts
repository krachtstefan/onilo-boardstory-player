import process from "node:process";
import { preview } from "vite-plus";
import vercel from "../vercel.json" with { type: "json" };

// `pnpm preview` renders each page on the server, which Vercel doesn't do. This serves the files
// in the output directory as they are and applies the rewrites from vercel.json to other paths.
const rewrites = vercel.rewrites.map(({ source, destination }) => ({
  source: new RegExp(`^${source}$`),
  destination,
}));

await preview({
  configFile: false,
  appType: "mpa",
  build: { outDir: vercel.outputDirectory },
  preview: { port: Number(process.env["PORT"]), strictPort: true },
  plugins: [
    {
      name: "vercel-rewrites",
      // The returned function runs after the lookup for a matching file.
      configurePreviewServer: (server) => () => {
        server.middlewares.use((req, _res, next) => {
          const { pathname } = new URL(req.url ?? "/", "http://localhost");
          req.url = rewrites.find(({ source }) => source.test(pathname))?.destination ?? req.url;
          next();
        });
      },
    },
  ],
});
