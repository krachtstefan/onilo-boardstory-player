const COUNT_FROM = 3;
/** Milliseconds each number stays. */
const COUNT_EVERY = 1000;

/** Shows 3, 2 and 1. Once aborted, it shows nothing more and never ends. */
export function countDown(show: (count: number) => void, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    let count = COUNT_FROM;
    const timer = window.setInterval(() => {
      count -= 1;
      if (count > 0) {
        show(count);
        return;
      }
      window.clearInterval(timer);
      resolve();
    }, COUNT_EVERY);
    signal.addEventListener("abort", () => window.clearInterval(timer), { once: true });
    show(count);
  });
}
