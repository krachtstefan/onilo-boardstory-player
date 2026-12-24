import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

/**
 * A link disappears together with its page, and the focus with it. Moving the focus to the new
 * page's heading tells screen readers where they are and lets Tab continue from the top. The first
 * page keeps the browser's own starting point, and new search params stay on the same page.
 */
export function useHeadingFocus() {
  const router = useRouter();
  useEffect(
    () =>
      router.subscribe("onRendered", ({ fromLocation, pathChanged }) => {
        if (!fromLocation || !pathChanged) return;
        const heading = document.querySelector("h1");
        if (!heading) return;
        heading.tabIndex = -1;
        // The router restores the scroll position itself.
        heading.focus({ preventScroll: true });
      }),
    [router],
  );
}
