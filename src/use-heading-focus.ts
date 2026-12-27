import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

/** The page's heading, ready to take the focus. */
export function focusableHeading() {
  const heading = document.querySelector("h1");
  if (heading) heading.tabIndex = -1;
  return heading;
}

/**
 * On Back the router restores the old scroll position, which can put the heading offscreen.
 * Return to the link that led away from this page when it's still available.
 */
export function useHeadingFocus() {
  const router = useRouter();
  useEffect(() => {
    let goingBack = false;
    const unsubscribeHistory = router.history.subscribe(({ action }) => {
      goingBack = action.type === "BACK" || (action.type === "GO" && action.index < 0);
    });
    const unsubscribeRendered = router.subscribe("onRendered", ({ fromLocation, pathChanged }) => {
      if (!fromLocation || !pathChanged) return;
      if (goingBack) {
        const link = Array.from(document.links).find(
          (item) => item.getAttribute("href") === fromLocation.href,
        );
        if (link) {
          link.focus();
          return;
        }
      }
      focusableHeading()?.focus();
    });
    return () => {
      unsubscribeHistory();
      unsubscribeRendered();
    };
  }, [router]);
}
