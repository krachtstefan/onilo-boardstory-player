import { OniloLogo } from "@/components/onilo-logo";
import { t } from "@/i18n";
import { Link } from "@tanstack/react-router";
import { BookOpenIcon, HouseIcon, MicIcon } from "lucide-react";
import type { ReactNode } from "react";

const destinations = [
  { to: "/", label: t("nav.home"), icon: HouseIcon },
  { to: "/editor", label: t("nav.editor"), icon: BookOpenIcon },
  { to: "/recordings", label: t("nav.recordings"), icon: MicIcon },
] as const;

/** Sidebar and page panel for everything teachers do. Below 1024px the sidebar moves on top. */
export function TeacherLayout({
  current,
  title,
  intro,
  children,
}: {
  current: (typeof destinations)[number]["to"];
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="lg:grid lg:h-svh lg:grid-cols-[232px_minmax(0,1fr)]">
      <header className="flex flex-col gap-4 px-4 pt-4 lg:gap-7 lg:pt-7.5">
        <OniloLogo />
        <nav aria-label={t("nav.label")}>
          <ul className="flex flex-wrap gap-1 lg:flex-col">
            {destinations.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={to === current ? "page" : undefined}
                  className="flex h-10 items-center gap-2.5 rounded-md border-[1.5px] border-transparent px-2.5 type-small-strong whitespace-nowrap hover:bg-accent-strong aria-[current=page]:border-primary aria-[current=page]:bg-card aria-[current=page]:font-extrabold aria-[current=page]:text-primary"
                >
                  <Icon aria-hidden="true" className="size-4.5 shrink-0 text-primary" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="m-3 flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card px-6 pt-6 lg:mr-4 lg:ml-0 lg:min-h-0">
        <h1 className="type-heading text-primary">{title}</h1>
        <p className="mt-0.5 text-muted-foreground">{intro}</p>
        {children}
      </main>
    </div>
  );
}
