import { Button, buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { t } from "@/i18n";
import { positionAt } from "@/sections";
import type { LibraryStory } from "@/story-library";
import { cn } from "cn";
import { InfoIcon } from "lucide-react";
import { type RefObject, use, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { PlayerContext, useDuration, usePlayerValue } from "./player-context";
import { type ImportFile, importLabel, sampleFile, sampleLabel } from "./section-file";
import { SectionRow, optionalId, sectionColumns } from "./section-row";

/**
 * Every section with its start and title. The one under the video's position is highlighted, and
 * those with a title have a mark.
 */
export function SectionList({
  story,
  heading,
  importFile,
  onAnnounce,
}: {
  story: LibraryStory;
  /** Takes the focus when the list goes away, or the text in its place. */
  heading: RefObject<HTMLElement | null>;
  importFile: ImportFile;
  onAnnounce: (message: string) => void;
}) {
  const { sections } = story;
  const player = use(PlayerContext);
  const duration = useDuration();
  const list = useRef<HTMLDivElement>(null);
  const currentIndex = usePlayerValue(
    useCallback(
      ({ currentTime, duration: end }) => positionAt(sections, currentTime, end).index,
      [sections],
    ),
  );

  useEffect(() => {
    // Someone working in a row decides what is in view.
    if (list.current && !list.current.querySelector("li :focus")) {
      reveal(list.current, currentIndex);
    }
  }, [currentIndex]);

  if (sections.length === 0) return <NoSections heading={heading} importFile={importFile} />;
  return (
    <div ref={list} className="-mr-1.5 -ml-3 lg:min-h-0 lg:flex-1 lg:overflow-auto">
      <Header />
      <ol
        className="p-0.5 [&_:is(button,input)]:scroll-mt-12"
        // WebKit ignores the scroll margin when tabbing back under the sticky header.
        onFocusCapture={({ target }) => target.scrollIntoView?.({ block: "nearest" })}
      >
        {sections.map((section, index) => (
          <SectionRow
            key={section.id}
            story={story}
            section={section}
            number={index + 1}
            isCurrent={index === currentIndex}
            duration={duration}
            heading={heading}
            onJump={(time) => {
              if (player) player.currentTime = time;
            }}
            onAnnounce={onAnnounce}
          />
        ))}
      </ol>
    </div>
  );
}

/** The main way to start is in the player. The import below the text stays in the background. */
function NoSections({
  heading,
  importFile,
}: {
  heading: RefObject<HTMLElement | null>;
  importFile: ImportFile;
}) {
  const box = useRef<HTMLDivElement>(null);
  // A layout effect ends while the buttons are still on the page and one of them has the focus.
  useLayoutEffect(() => {
    const [buttons, next] = [box.current, heading.current];
    return () => {
      if (buttons?.contains(document.activeElement)) next?.focus();
    };
  }, [heading]);
  return (
    <Empty ref={box} className="flex-none py-6">
      <EmptyHeader>
        <EmptyTitle>{t("editor.noSections")}</EmptyTitle>
        <EmptyDescription>{t("editor.howToAdd")}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="compact" focusableWhenDisabled {...importFile}>
          {importLabel}
        </Button>
        <a {...sampleFile} className={buttonVariants({ variant: "ghost", size: "compact" })}>
          {sampleLabel}
        </a>
      </EmptyContent>
    </Empty>
  );
}

/** Screen readers skip the names, because every field and button already says what it is for. */
function Header() {
  return (
    <div
      className={cn(
        sectionColumns,
        "sticky top-0 z-1 h-10 border-b border-input bg-card pr-1.5 pl-3 type-small-strong text-muted-foreground",
      )}
    >
      <span aria-hidden="true" className="text-center">
        {t("editor.columns.number")}
      </span>
      <span aria-hidden="true" className="pl-2.5">
        {t("editor.columns.start")}
      </span>
      <div className="flex items-center gap-1.5 pl-3 whitespace-nowrap">
        <span aria-hidden="true">
          {t("editor.columns.title")} <span id={optionalId}>{t("editor.columns.optional")}</span>
        </span>
        <AboutTitles />
      </div>
    </div>
  );
}

/** A popover instead of a tooltip, because a tooltip doesn't open on touchscreens. */
function AboutTitles() {
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        aria-label={t("editor.aboutTitles")}
        render={
          // Small enough for its focus ring to fit in the header.
          <Button variant="ghost" size="icon" className="size-6 [&_svg]:size-4.5">
            <InfoIcon />
          </Button>
        }
      />
      <PopoverContent look="note" aria-label={t("editor.aboutTitles")} className="w-84">
        {t("editor.aboutTitlesText")}
      </PopoverContent>
    </Popover>
  );
}

/** Scrolls only the list. `scrollIntoView` would also move a page that is taller than the window. */
function reveal(list: HTMLElement, index: number) {
  const header = list.firstElementChild?.getBoundingClientRect();
  const row = list.querySelectorAll("li")[index]?.getBoundingClientRect();
  if (!header || !row) return;
  const hiddenBelow = row.bottom - list.getBoundingClientRect().bottom;
  if (row.top < header.bottom) list.scrollTop += row.top - header.bottom;
  else if (hiddenBelow > 0) list.scrollTop += hiddenBelow;
}
