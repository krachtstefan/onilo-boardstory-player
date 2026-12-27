import process from "node:process";
import { preview } from "vite-plus";
import vercel from "../vercel.json" with { type: "json" };

// Serve the build files directly, as Vercel does, with its headers. Other paths get its rewrites.
const rewrites = vercel.rewrites.map(({ source, destination }) => ({
  source: new RegExp(`^${source}$`),
  destination,
}));

const headerRules = vercel.headers.map(({ source, headers }) => ({
  source: new RegExp(`^${source}$`),
  headers,
}));

await preview({
  configFile: false,
  appType: "mpa",
  build: { outDir: vercel.outputDirectory },
  preview: { port: Number(process.env["PORT"]), strictPort: true },
  plugins: [
    {
      name: "vercel-headers-and-rewrites",
      configurePreviewServer: (server) => {
        server.middlewares.use((req, res, next) => {
          const { pathname } = new URL(req.url ?? "/", "http://localhost");
          const matching = headerRules.filter(({ source }) => source.test(pathname));
          for (const { key, value } of matching.flatMap(({ headers }) => headers)) {
            res.setHeader(key, value);
          }
          next();
        });
        // The returned function runs after the lookup for a matching file.
        return () => {
          server.middlewares.use((req, _res, next) => {
            const { pathname } = new URL(req.url ?? "/", "http://localhost");
            req.url = rewrites.find(({ source }) => source.test(pathname))?.destination ?? req.url;
            next();
          });
        };
      },
    },
  ],
});
