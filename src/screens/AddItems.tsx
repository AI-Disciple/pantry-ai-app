import { useState } from "react";
import AddFlow, { type Mode } from "../components/AddFlow";
import { Icon, Status } from "../components/ui";

export default function AddItems({ initialMode }: { initialMode: Mode }) {
  const [saved, setSaved] = useState<number | null>(null);
  const [round, setRound] = useState(0);

  return (
    <div className="stack">
      <div className="row">
        <button className="icon-btn" aria-label="Back" onClick={() => history.back()}><Icon name="back" /></button>
        <h1>Add items</h1>
      </div>
      {saved != null && (
        <Status kind="ok">
          Saved {saved} item{saved === 1 ? "" : "s"} to your kitchen. <a href="#/home">Back to home</a> or add more below.
        </Status>
      )}
      <AddFlow key={round} initialMode={["receipt", "shelf", "manual"].includes(initialMode) ? initialMode : "receipt"}
        onSaved={(items) => {
          setSaved(items.length);
          setRound(round + 1);
          window.scrollTo(0, 0);
        }} />
    </div>
  );
}
