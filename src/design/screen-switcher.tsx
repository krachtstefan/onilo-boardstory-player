import { StoryCredit } from "@/components/story-credit";
import { Link } from "@tanstack/react-router";
import { type Screen, screens } from "./screens";

/** Switches between the approved screens. Goes away with the design route. */
export function ScreenSwitcher({
  screen,
  note,
  onVisit,
}: {
  screen: Screen;
  note: string;
  onVisit: (screen: Screen) => void;
}) {
  return (
    // In the empty margin on desktop. Smaller windows have no margin, so it sticks to the bottom edge
    // until the end of the page, where it has its own space below the controls.
    <div className="pointer-events-none sticky bottom-0 left-0 z-30 flex w-fit flex-col items-start gap-2 p-3 type-small *:pointer-events-auto min-[1201px]:fixed">
      <output className="max-w-38 rounded-md border bg-card px-3 py-2 empty:hidden">{note}</output>
      <details className="max-w-60 rounded-md border bg-card">
        <summary className="cursor-pointer px-3 py-1.5">Entwurf</summary>
        <nav aria-label="Entworfene Ansichten" className="border-t p-1">
          {screens.map(({ id, label }) => (
            <Link
              key={id}
              to="/design"
              search={{ screen: id }}
              onClick={() => onVisit(id)}
              aria-current={id === screen ? "page" : undefined}
              className="block rounded-sm px-2 py-1.5 hover:bg-accent aria-[current=page]:font-extrabold aria-[current=page]:text-primary"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t p-3 type-caption">
          <StoryCredit />
        </div>
      </details>
    </div>
  );
}
