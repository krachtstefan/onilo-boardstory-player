import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import favicon from "@/assets/favicon.svg";
import { UnknownAddress } from "@/components/unknown-address";
import { t } from "@/i18n";
import styles from "@/styles.css?url";
import { useHeadingFocus } from "@/use-heading-focus";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: t("app.name") },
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
        {children}
        <Scripts />
      </body>
    </html>
  );
}
