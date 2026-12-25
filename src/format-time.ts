import { t } from "./i18n";

/** 65 → "1:05" */
export function formatTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Time fields show hundredths of a second. A stored start can be finer. */
export const toHundredths = (seconds: number) => Math.round(seconds * 100);

/** 47.52 → "0:47,52" */
export function formatPreciseTime(seconds: number) {
  const hundredths = toHundredths(seconds);
  return `${formatTime(hundredths / 100)},${String(hundredths % 100).padStart(2, "0")}`;
}

/** Reads "0:47,52", "0:47.52" or plain seconds, rounded to hundredths. Anything else is undefined. */
export function parseTime(text: string) {
  const [, minutes, seconds] =
    /^(?:(\d+):(?=[0-5]?\d(?!\d)))?(\d+(?:[.,]\d+)?)$/.exec(text.trim()) ?? [];
  if (seconds === undefined) return undefined;
  return toHundredths(Number(minutes ?? 0) * 60 + Number(seconds.replace(",", "."))) / 100;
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
