import { RaisedButton } from "@/components/ui/raised-button";
import { t } from "@/i18n";
import { useMediaState } from "@vidstack/react";
import { LoaderCircleIcon, RotateCcwIcon } from "lucide-react";
import { useEffect, useState } from "react";

/** Keep the same video area and controls through loading and recovery. */
export function PlayerMessage({
  status,
  onRetry,
}: {
  status: "loading" | "ready" | "failed";
  onRetry: () => void;
}) {
  const waiting = useMediaState("waiting");
  if (status === "ready") return waiting ? <Buffering /> : null;
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 bg-accent-strong px-3 text-center type-action">
      {status === "failed" ? (
        <>
          <p role="alert">{t("player.loadFailed")}</p>
          <RaisedButton tone="primary" onClick={onRetry}>
            <RotateCcwIcon aria-hidden="true" />
            {t("player.tryAgain")}
          </RaisedButton>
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
