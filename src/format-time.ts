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
    minutes > 0 && `${minutes} ${minutes === 1 ? "Minute" : "Minuten"}`,
    (rest > 0 || minutes === 0) && `${rest} ${rest === 1 ? "Sekunde" : "Sekunden"}`,
  ];
  return parts.filter(Boolean).join(" ");
}
