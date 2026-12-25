import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { configure, render, screen } from "@testing-library/react";
import { vi } from "vite-plus/test";
import { routeTree } from "../routeTree.gen";

// The first visit to a page also loads its code, by address or by link. On a busy computer that takes
// longer than the usual second.
configure({ asyncUtilTimeout: 4000 });

/** jsdom has no layout. With `visible`, Vidstack believes its player is on screen and loads. */
export function stubLayout({ visible }: { visible: boolean }) {
  class Observer {
    readonly report: (entries: { isIntersecting: boolean }[]) => void;
    constructor(report: (entries: { isIntersecting: boolean }[]) => void) {
      this.report = report;
    }
    observe() {
      if (visible) this.report([{ isIntersecting: true }]);
    }
    unobserve() {}
    disconnect() {}
  }
  class SizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("ResizeObserver", SizeObserver);
  vi.stubGlobal("scrollTo", () => {});
}

/** Opens the app at an address, like a first visit. */
export async function visit(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  // The root route renders <html>.
  render(<RouterProvider router={router} />, { container: document });
  const heading = await screen.findByRole("heading", { level: 1 });
  return { router, heading };
}
