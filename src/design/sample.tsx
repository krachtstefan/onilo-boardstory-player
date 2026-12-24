import type { ReactNode } from "react";

/** One card on the Designsystem page. */
export function Section({
  title,
  source,
  surface = "page",
  children,
}: {
  title: string;
  /** Where the part lives in `src`. */
  source?: string;
  /** Player parts sit on the same light blue panel as in the player. */
  surface?: "player" | "page";
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl border bg-card p-6">
      <div className="mb-5 flex flex-wrap items-baseline gap-x-3">
        <h2 className="type-section-title">{title}</h2>
        {source && <code className="type-caption text-muted-foreground">{source}</code>}
      </div>
      {surface === "player" ? (
        <div className="rounded-xl bg-background p-5">{children}</div>
      ) : (
        children
      )}
    </section>
  );
}

export function Samples({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-end gap-x-8 gap-y-6">{children}</div>;
}

export function Sample({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <p className="mb-2 type-caption text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}
