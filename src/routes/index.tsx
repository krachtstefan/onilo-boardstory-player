import exampleStill from "@/assets/example-story.webp";
import { OniloLogo } from "@/components/onilo-logo";
import { StoryCredit } from "@/components/story-credit";
import { raised } from "@/components/ui/raised";
import { t } from "@/i18n";
import { exampleId, loadActiveCover } from "@/story-library";
import { teacherTasks } from "@/teacher/tasks";
import { useMediaUrl } from "@/use-media-url";
import { Link, createFileRoute } from "@tanstack/react-router";
import { cn } from "cn";
import { PlayIcon } from "lucide-react";
import { useId } from "react";

export const Route = createFileRoute("/")({
  // Coming back waits for the active story instead of showing the one from the last visit first.
  loader: { handler: () => loadActiveCover(), staleReloadMode: "blocking" },
  component: Home,
});

function Home() {
  const { id } = Route.useLoaderData();
  return (
    <div className="mx-auto max-w-280 px-4 pt-4 pb-6">
      <header>
        <OniloLogo />
      </header>
      <main className="mt-5">
        <h1 className="mb-4 type-headline text-primary">{t("home.headline")}</h1>
        <StoryCard />
        {id === exampleId && (
          <div className="mt-4 type-small text-muted-foreground">
            <StoryCredit />
          </div>
        )}
        <TeacherTasks />
      </main>
    </div>
  );
}

/** One big link. Its button is only drawn, so a child can press anywhere and Tab stops once. */
function StoryCard() {
  const { id, title, still } = Route.useLoaderData();
  const stillUrl = useMediaUrl(id === exampleId ? exampleStill : still);
  return (
    <Link
      to="/player"
      className="group/raised grid items-center gap-x-6 gap-y-4 rounded-3xl border-2 bg-card p-2.5 shadow-frame sm:grid-cols-[minmax(0,1fr)_minmax(15.5rem,34%)]"
    >
      {/* The title next to it says which story this is. */}
      <img
        src={stillUrl}
        alt=""
        width={1364}
        height={768}
        className="aspect-video w-full rounded-xl bg-accent-strong object-contain"
      />
      <div className="flex flex-col items-start gap-5 px-2 pb-3 sm:pl-0">
        <h2 className="type-title text-primary wrap-anywhere">{title}</h2>
        <span
          className={cn(
            raised({ tone: "primary" }),
            "gap-2 pr-4 pl-3 type-control whitespace-nowrap group-focus-visible/raised:outline-0",
          )}
        >
          <PlayIcon aria-hidden="true" className="size-5.5 fill-current" />
          {t("home.watch")}
        </span>
      </div>
    </Link>
  );
}

function TeacherTasks() {
  const id = useId();
  return (
    <section aria-labelledby={id} className="mt-8">
      <h2 id={id} className="type-section-title">
        {t("home.teachers")}
      </h2>
      <ul className="mt-2 grid gap-3 sm:grid-cols-2">
        {teacherTasks.map(({ to, label, description, icon: Icon }) => (
          <li
            key={to}
            className="relative flex items-center gap-3 rounded-lg border px-4 py-3 hover:bg-accent-strong has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
            <div>
              {/* The link's hit area covers the whole box. */}
              <Link
                to={to}
                aria-describedby={`${id}${to}`}
                className="type-action text-primary after:absolute after:inset-0 focus-visible:outline-none"
              >
                {label}
              </Link>
              <p id={`${id}${to}`} className="type-small text-muted-foreground">
                {description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
