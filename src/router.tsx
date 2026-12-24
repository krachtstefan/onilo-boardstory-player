import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    // Wraps each page in a Suspense boundary, so React can hydrate the empty _shell.html even if
    // the page's code has already loaded. Without it, `/` fails with React error #418.
    defaultPendingComponent: () => null,
    // Keeps the current page on screen during a slow page change instead of that empty component.
    defaultPendingMs: Infinity,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
