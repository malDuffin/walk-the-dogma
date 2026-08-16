import { createFileRoute } from "@tanstack/react-router";
import { World } from "@/game/World";
import { Hud } from "@/game/hud";

export const Route = createFileRoute("/")({
  ssr: false,
  component: Home,
});

function Home() {
  return (
    <main
      className="fixed inset-0 touch-none overflow-hidden bg-bg text-fg select-none [-webkit-touch-callout:none]"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="absolute inset-0">
        <World />
      </div>
      <Hud />
    </main>
  );
}
