import React, { useEffect, useMemo, useState } from "react";
import { getHubApiBase, hubFetch } from "../utils/hubConfig";
import { catalogHoistImage } from "../data/hoistImages";
import { buildSpareLine, catalogModels, defaultPicks, findConflict, prepareCatalog, searchCatalog, sellingRate } from "../data/spareParts";

const LIMIT = 40;
const MARGIN_KEY = "erp_spares_margin_pct";
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const small = { fontSize: "11.5px", color: "var(--muted-ink)" };

/** The margin last used on this PC, shared by the picker and parts sent from the BI Hub. */
export const savedMargin = () => localStorage.getItem(MARGIN_KEY) || "0";

let catalogRequest = null;
/** Loads the price list from the BI Hub once per page; a failed try can be repeated. */
export function loadPriceCatalog() {
  catalogRequest ||= hubFetch(`${getHubApiBase()}/price-catalog`)
    .then(async (res) => {
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.success) throw new Error(body.error || "The BI Hub could not send the price list.");
      return { priceDate: body.priceDate, items: prepareCatalog(body.items) };
    })
    .catch((err) => {
      catalogRequest = null;
      throw err instanceof TypeError ? new Error("The BI Hub is not reachable.") : err;
    });
  return catalogRequest;
}

function PartRow({ item, model, marginPct, onAdd }) {
  const [picks, setPicks] = useState(() => defaultPicks(item));
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(0);
  const conflict = findConflict(item, picks);
  const photo = catalogHoistImage(item, picks);
  return (
    <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", padding: "10px 0", borderBottom: "1px solid rgba(128,128,128,.25)" }}>
      {photo
        ? <img src={photo} alt="" loading="lazy" style={{ width: 64, height: 54, objectFit: "contain", background: "#fff", borderRadius: 6 }} />
        : <div style={{ width: 64, textAlign: "center", ...small }}>No photo</div>}
      <div style={{ flex: "1 1 260px", minWidth: 0 }}>
        <strong>{item.name}</strong>
        <div style={small}>{[item.code, item.hsn && `HSN ${item.hsn}`, item.stock, item.days && `${item.days} days`].filter(Boolean).join(" · ")}</div>
        <div style={small}>For {item.models.join(", ")}{item.info ? ` · ${item.info}` : ""}</div>
        {(conflict || item.note) && <div style={{ fontSize: "11.5px", color: "#c2410c" }}>{conflict || item.note}</div>}
      </div>
      {item.options.length > 0 && (
        <div style={{ flex: "0 1 230px", display: "grid", gap: "4px" }}>
          {item.options.map(([name, values], i) => (
            <select key={name} className="select-field" aria-label={name} style={{ padding: "4px 6px", fontSize: "12px" }}
              value={picks[i]} onChange={(e) => setPicks(picks.map((pick, k) => (k === i ? Number(e.target.value) : pick)))}>
              {values.map(([label], k) => <option key={k} value={k}>{name}: {label}</option>)}
            </select>
          ))}
        </div>
      )}
      <strong style={{ width: 100, textAlign: "right" }}>{item.price ? money(sellingRate(item, picks, marginPct)) : "On request"}</strong>
      <input className="input-field" type="number" min="1" step="1" aria-label="Quantity" style={{ width: 66 }} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
      <button type="button" className="btn-secondary" disabled={Boolean(conflict)}
        onClick={() => {
          onAdd([buildSpareLine(item, { picks, quantity, marginPct, model: item.kind === "spare" ? model : "" })]);
          setAdded(added + 1);
        }}>
        {added ? `Added ✓ ${added > 1 ? added : ""}` : "Add"}
      </button>
    </div>
  );
}

/** Search window for Carl Stahl spare parts and hoists; adds priced lines to the quotation. */
export default function SparePartsPicker({ onAdd, onClose }) {
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState({ kind: "spare", model: "", text: "" });
  const [marginPct, setMarginPct] = useState(savedMargin);

  useEffect(() => {
    let active = true;
    loadPriceCatalog().then((data) => active && setCatalog(data), (err) => active && setError(err.message));
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => { active = false; window.removeEventListener("keydown", onKey); };
  }, []);

  const found = useMemo(() => (catalog ? searchCatalog(catalog.items, filter) : []), [catalog, filter]);
  const models = useMemo(() => (catalog ? catalogModels(catalog.items, filter.kind) : []), [catalog, filter.kind]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Add spare parts">
      <div className="info-card" style={{ width: "min(1040px, 96vw)", maxHeight: "90vh", display: "flex", flexDirection: "column", margin: 0 }}>
        <div className="card-head-row">
          <h3 style={{ margin: 0 }}>Add spare parts or hoists</h3>
          <button type="button" className="btn-secondary" onClick={onClose}>Done</button>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "end", margin: "8px 0" }}>
          <select className="select-field" aria-label="Spare parts or hoists" style={{ width: "auto" }} value={filter.kind} onChange={(e) => setFilter({ ...filter, kind: e.target.value, model: "" })}>
            <option value="spare">Spare parts</option>
            <option value="hoist">Hoists</option>
          </select>
          <select className="select-field" aria-label="Hoist model" style={{ width: "auto" }} value={filter.model} onChange={(e) => setFilter({ ...filter, model: e.target.value })}>
            <option value="">All models</option>
            {models.map((model) => <option key={model}>{model}</option>)}
          </select>
          <input className="input-field" type="search" autoFocus aria-label="Search parts" placeholder="Part name or number" style={{ flex: "1 1 200px" }} value={filter.text} onChange={(e) => setFilter({ ...filter, text: e.target.value })} />
          <label style={{ fontSize: "12px", fontWeight: 600 }}>
            Your margin %{" "}
            <input className="input-field" type="number" min="0" style={{ width: 76, display: "inline-block" }} value={marginPct}
              onChange={(e) => { setMarginPct(e.target.value); localStorage.setItem(MARGIN_KEY, e.target.value); }} />
          </label>
        </div>
        {error && <div className="alert-box alert-danger">{error}</div>}
        {!catalog && !error && <div>Loading the price list…</div>}
        {catalog && (
          <div style={small}>
            {found.length > LIMIT ? `First ${LIMIT} of ${found.length}` : found.length} found. Rates are Carl Stahl website prices of{" "}
            {catalog.priceDate.split("-").reverse().join("-")} plus your margin, before GST.
          </div>
        )}
        <div style={{ overflowY: "auto", minHeight: 0 }}>
          {found.slice(0, LIMIT).map((item) => <PartRow key={item.id} item={item} model={filter.model} marginPct={marginPct} onAdd={onAdd} />)}
        </div>
      </div>
    </div>
  );
}
