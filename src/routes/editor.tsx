import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/editor")({ component: Editor });

function Editor() {
  return (
    <main>
      <h1>Geschichte vorbereiten</h1>
    </main>
  );
}
