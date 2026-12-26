import { raised } from "@/components/ui/raised";
import { t } from "@/i18n";
import { useMediaState } from "@vidstack/react";
import { cn } from "cn";
import { LoaderCircleIcon, RotateCcwIcon } from "lucide-react";
import { useEffect, useState } from "react";

/** Keep the same video area and controls through loading and recovery. */
export function PlayerMessage({ onRetry }: { onRetry: () => void }) {
  const error = useMediaState("error");
  const ready = useMediaState("canPlay");
  const waiting = useMediaState("waiting");
  if (ready && !error) return waiting ? <Buffering /> : null;
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 bg-accent-strong px-3 text-center type-action">
      {error ? (
        <>
          <p role="alert">{t("player.loadFailed")}</p>
          <button
            type="button"
            className="group/raised focus-visible:outline-none"
            onClick={onRetry}
          >
            <span className={cn(raised({ tone: "primary" }), "gap-2 px-4 type-control")}>
              <RotateCcwIcon aria-hidden="true" />
              {t("player.tryAgain")}
            </span>
          </button>
        </>
      ) : (
        <output>{t("player.loading")}</output>
      )}
    </div>
  );
}

function Buffering() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    // Vidstack already waits 300 ms before reporting a stall.
    const timer = setTimeout(() => setVisible(true), 700);
    return () => clearTimeout(timer);
  }, []);
  return visible ? (
    <output className="absolute top-3 right-3 rounded-full bg-card p-2 text-primary">
      <LoaderCircleIcon aria-hidden="true" className="motion-safe:animate-spin" />
      <span className="sr-only">{t("player.buffering")}</span>
    </output>
  ) : null;
}
