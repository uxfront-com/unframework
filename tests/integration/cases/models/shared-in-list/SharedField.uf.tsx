import Faded from "./Faded.uf.tsx";
import Grid from "./Grid.uf.tsx";
import Notes from "./Notes.uf.tsx";
import Owned from "./Owned.uf.tsx";
import Rows from "./Rows.uf.tsx";
import Slots from "./Slots.uf.tsx";

export interface SharedFieldProps {
  part: "rows" | "notes" | "grid" | "slots" | "owned" | "faded";
}

// Shows one part at a time, so each test mounts only what it checks.
export default function SharedField({ part }: SharedFieldProps) {
  return (
    <main>
      {part === "rows" && <Rows />}
      {part === "notes" && <Notes />}
      {part === "grid" && <Grid />}
      {part === "slots" && <Slots />}
      {part === "owned" && <Owned />}
      {part === "faded" && <Faded />}
    </main>
  );
}
