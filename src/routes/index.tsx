import { Link, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main>
      <h1>Boardstory Player</h1>
      <nav aria-label="Bereiche">
        <ul>
          <li>
            <Link to="/player">Geschichte ansehen</Link>
          </li>
          <li>
            <Link to="/editor">Geschichte vorbereiten</Link>
          </li>
          <li>
            <Link to="/recordings">Aufnahmen anhören</Link>
          </li>
        </ul>
      </nav>
    </main>
  );
}
