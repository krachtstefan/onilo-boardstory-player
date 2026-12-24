import { t } from "@/i18n";
import { HomeLink } from "@/player/home-link";
import { CompassIcon } from "lucide-react";
import { OniloLogo } from "./onilo-logo";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "./ui/empty";

/** Children and teachers can both end up here, so it keeps to one sentence and one way out. */
export function UnknownAddress() {
  return (
    <div className="flex min-h-svh flex-col px-4 pt-4">
      <header>
        <OniloLogo />
      </header>
      <main className="flex flex-1">
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <CompassIcon />
            </EmptyMedia>
            <EmptyTitle>
              <h1 className="type-heading text-primary">{t("app.unknownAddress")}</h1>
            </EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <HomeLink />
          </EmptyContent>
        </Empty>
      </main>
    </div>
  );
}
