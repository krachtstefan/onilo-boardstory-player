import { ClientOnly, HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import styles from "@/styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Onilo Boardstory Player" },
    ],
    links: [
      { rel: "stylesheet", href: styles },
      // Empty icon until the design phase supplies one; avoids a /favicon.ico 404.
      { rel: "icon", href: "data:," },
    ],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <head>
        <HeadContent />
      </head>
      <body>
        {/* _shell.html is empty, so React's first render has to be empty too. If the page's code
            has already loaded, React would otherwise render the page and fail with error #418. */}
        <ClientOnly>{children}</ClientOnly>
        <Scripts />
      </body>
    </html>
  );
}
