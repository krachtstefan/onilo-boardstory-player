import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/recordings")({ component: Recordings });

function Recordings() {
  return (
    <main>
      <h1>Aufnahmen anhören</h1>
    </main>
  );
}
