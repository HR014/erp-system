import { useEffect, useRef, useState } from "react";
import { hoistReferenceImage, nextHoistImage } from "../data/hoistImages";

const savedSheets = new WeakSet();

/** Call with the sheet rows of an opened quotation, so a quotation saved without a photo stays without one. */
export function markSavedHoistSheet(specs) {
  if (specs) savedSheets.add(specs);
}

/** Keeps the photo of the main hoist sheet in step with the chosen hoist. Shows nothing itself. */
export function HoistImageSync({ specs, image, onChange }) {
  const match = hoistReferenceImage(specs);
  const last = useRef({ match: "", image: "" });
  const removed = useRef(false);

  useEffect(() => {
    const before = last.current;
    last.current = { match, image };
    if (!match || image) removed.current = false;
    else if (savedSheets.has(specs) || (before.match === match && before.image === match)) removed.current = true;
    const next = nextHoistImage({ image, match, removed: removed.current });
    if (next !== image) onChange(next);
  }, [match, image, specs]);

  return null;
}

const HIDE_KEY = "erp_hide_hoist_rate_images";

/** Photos of the hoists in the costing sheet, with a choice to keep or remove them. */
export function HoistRateImages({ entries }) {
  const [hidden, setHidden] = useState(() => localStorage.getItem(HIDE_KEY) === "1");
  const photos = [...new Map(entries.map((entry) => [hoistReferenceImage([
    { key: "Make", value: entry.make },
    { key: "Model No.", value: entry.modelNo },
    { key: "Capacity", value: entry.capText },
    { key: "Mounting", value: entry.mounting },
  ]), entry.title])).entries()].filter(([src]) => src);
  if (!photos.length) return null;

  const toggle = () => {
    localStorage.setItem(HIDE_KEY, hidden ? "0" : "1");
    setHidden(!hidden);
  };
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center", marginBottom: "8px" }}>
      {!hidden && photos.map(([src, title]) => (
        <img key={src} src={src} alt={title} title={title}
          style={{ width: "72px", height: "84px", objectFit: "contain", background: "#fff", borderRadius: "6px", padding: "3px" }} />
      ))}
      <button type="button" className="btn-secondary" style={{ fontSize: "11.5px", padding: "4px 9px" }} onClick={toggle}>
        {hidden ? "Show hoist image" : "Remove image"}
      </button>
    </div>
  );
}
