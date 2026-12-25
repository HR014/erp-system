import React from "react";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

const CHOICES = [
  ["rotation", "Rotation", [["manual", "Manual"], ["motorised", "Motorised"]]],
  ["crossTravel", "Cross Travel", [["manual", "Manual"], ["motorised", "Motorised"]]],
  ["hoist", "Hoist", [["carlstahl", "Carl Stahl"], ["malgudi", "Malgudi Make"], ["none", "Not included (customer scope)"]]],
];

/** Options and explanation for the approximate jib price in the Standard Working Sheet. */
export default function JibCostPanel({ inputs, state, onChange }) {
  const { data, loading } = state;
  return (
    <div style={{ marginBottom: "10px", fontSize: "12.5px" }}>
      <div className="calc-checks" style={{ marginBottom: "8px" }}>
        {CHOICES.map(([key, label, options]) => (
          <label key={key}>
            {label}:{" "}
            <select
              className="select-field"
              style={{ width: "auto", display: "inline-block", padding: "3px 8px", fontSize: "12px" }}
              value={inputs[key]}
              onChange={(e) => onChange({ [key]: e.target.value })}
            >
              {options.map(([value, text]) => (
                <option key={value} value={value}>{text}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {loading && <div>Working out the approximate price…</div>}
      {data && (
        <div className="alert-box alert-info" style={{ display: "block" }}>
          <strong>Approximate price: {money(data.price)} per crane</strong> (usual range {money(data.low)} to {money(data.high)})
          <div style={{ marginTop: "4px" }}>
            For {inputs.capacityKg} kg, {inputs.span} m span{inputs.hol ? `, ${inputs.hol} m HOL` : ""}. Based on{" "}
            {data.totalQuotes} past jib quotations, {data.similarQuotes} of them close to this crane. These are past selling
            prices, so margin is already included. Check before sending.
          </div>
        </div>
      )}
    </div>
  );
}
