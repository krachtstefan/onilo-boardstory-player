import { ClientOnly, HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import favicon from "@/assets/favicon.svg";
import { UnknownAddress } from "@/components/unknown-address";
import { t } from "@/i18n";
import styles from "@/styles.css?url";
import { useHeadingFocus } from "@/use-heading-focus";

export const Route = createRootRoute({
  head: ({ matches }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      {
        // Every page, including "/", matches a child route. Only unknown addresses stop here.
        title:
          matches.length === 1
            ? t("app.pageTitle", { page: t("app.unknownAddress") })
            : t("app.name"),
      },
    ],
    links: [
      { rel: "stylesheet", href: styles },
      { rel: "icon", type: "image/svg+xml", href: favicon },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: UnknownAddress,
});

function RootDocument({ children }: { children: ReactNode }) {
  useHeadingFocus();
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
