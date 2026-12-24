import { t } from "./i18n";

/** 65 → "1:05" */
export function formatTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** 65 → "1 Minute 5 Sekunden", for screen readers. */
export function spokenTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  const parts = [
    minutes > 0 && t("time.minutes", { count: minutes }),
    (rest > 0 || minutes === 0) && t("time.seconds", { count: rest }),
  ];
  return parts.filter(Boolean).join(" ");
}
