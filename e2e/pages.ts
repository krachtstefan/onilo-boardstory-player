import { type Page, expect } from "@playwright/test";

export type PageCase = {
  name: string;
  path: string;
  ready: (page: Page) => Promise<unknown>;
};

export const heading = (name: string) => (page: Page) =>
  expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();

export const videoReady = (page: Page) =>
  page.waitForFunction(() => {
    const video = document.querySelector("video");
    return video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !video.seeking;
  });

export const pages: PageCase[] = [
  { name: "home", path: "/", ready: heading("Hör zu und lies selbst vor!") },
  { name: "editor", path: "/editor", ready: heading("Boardstory vorbereiten") },
  { name: "recordings", path: "/recordings", ready: heading("Aufnahmen") },
  { name: "player", path: "/player", ready: videoReady },
  {
    name: "unknown address",
    path: "/gibt-es-nicht",
    ready: heading("Diese Seite gibt es nicht."),
  },
  { name: "listening", path: "/design", ready: videoReady },
];
