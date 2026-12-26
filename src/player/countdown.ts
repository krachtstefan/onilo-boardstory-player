const COUNT_FROM = 3;
/** Milliseconds each number stays. */
const COUNT_EVERY = 1000;

/** Shows 3, 2 and 1, or rejects if the take is cancelled. */
export function countDown(show: (count: number) => void, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    let count = COUNT_FROM;
    const timer = window.setInterval(() => {
      count -= 1;
      if (count > 0) {
        show(count);
        return;
      }
      window.clearInterval(timer);
      signal.removeEventListener("abort", abort);
      resolve();
    }, COUNT_EVERY);
    function abort() {
      window.clearInterval(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", abort, { once: true });
    show(count);
  });
}
