import { DesignSystemScreen } from "@/design/design-system-screen";
import { createFileRoute } from "@tanstack/react-router";

/** The design system. The README links to it, but the app doesn't. */
export const Route = createFileRoute("/design")({ component: DesignSystemScreen });
