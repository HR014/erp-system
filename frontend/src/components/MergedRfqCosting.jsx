import React from 'react';
import WorkingCostTable from './WorkingCostTable';
import { GANTRY_ISMB_RATES, RAIL_RATES, BUSBAR_RATES } from '../data/craneTemplates';

const capacities = [1, 2, 3, 5, 7.5, 10, 15];

// Step 2A for an RFQ merged into the quotation. It has its own values and never changes the main RFQ.
export default function MergedRfqCosting({ rfqRef, calc, working, onChange, onCalculate, priceOutdated, isMultiBay, sharedRunway }) {
  const number = (key, label) => (
    <div className="form-group">
      <label className="form-label" htmlFor={`merged-${key}`}>{label}</label>
      <input id={`merged-${key}`} type="number" min="0" step="any" className="input-field" value={calc[key]}
        onChange={(e) => onChange({ [key]: e.target.value === '' ? '' : Number(e.target.value) })} />
    </div>
  );
  const select = (key, label, options, props) => (
    <div className="form-group">
      <label className="form-label" htmlFor={`merged-${key}`}>{label}</label>
      <select id={`merged-${key}`} className="select-field" value={calc[key]} {...props}
        onChange={(e) => onChange({ [key]: key === 'cap' && e.target.value ? Number(e.target.value) : e.target.value })}>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  );
  const rates = (table) => Object.keys(table).map((name) => [name, `${name} (₹${table[name]}/m)`]);
  const check = (key, label) => (
    <label>
      <input type="checkbox" checked={Boolean(calc[key])} onChange={(e) => onChange({ [key]: e.target.checked })} /> {label}
    </label>
  );
  const capOptions = [...new Set([...capacities, ...(Number(calc.cap) > 0 ? [Number(calc.cap)] : [])])].sort((a, b) => a - b);

  return (
    <div className="info-card calc-card">
      <div className="card-head-row">
        <h3 style={{ margin: 0 }}>Step 2A: Engineering Costing Engine ({calc.type.includes('DGEOT') ? 'DGEOT' : 'SGEOT'}) — {rfqRef}</h3>
        <button type="button" className="submit-btn" style={{ width: 'auto', padding: '9px 18px', fontSize: '13px' }}
          disabled={!working} onClick={onCalculate}>⚡ Calculate Price</button>
      </div>
      <div className="form-row-3">
        {select('type', 'Crane Type', [['Single Girder EOT (SGEOT)', 'Single Girder EOT (SGEOT)'], ['Double Girder EOT (DGEOT)', 'Double Girder EOT (DGEOT)']])}
        {select('cap', 'Capacity (MT)', [['', 'Select capacity'], ...capOptions.map((c) => [c, `${c} MT`])])}
        {number('span', 'Span (Meters)')}
      </div>
      <div className="form-row-3">
        {number('hol', 'Height of Lift — HOL (Meters)')}
        {number('bay', 'Bay / Runway Length (Meters)')}
        {select('hoistMake', 'Hoist & Wheel Block Make', [['', 'Select hoist make'], ['Carlstahl', 'Carl Stahl Craftsman (German)'], ['Malgudi', 'Malgudi Make (UMH-H-ICB)']])}
      </div>
      <div className="form-row-3">
        {number('qty', 'No. of Cranes')}
        {number('profitPct', 'Profit %')}
        {select('gantry', 'Gantry Girder Section', rates(GANTRY_ISMB_RATES), { disabled: !calc.includeGantry })}
      </div>
      <div className="form-row-3">
        {select('rail', 'Runway Rail', rates(RAIL_RATES), { disabled: !calc.includeRail })}
        {select('busbar', 'DSL Bus Bar', rates(BUSBAR_RATES), { disabled: !calc.includeBusbar })}
      </div>
      <div className="calc-checks">
        {check('includeRail', 'Include Runway Rail')}
        {check('includeBusbar', 'Include DSL Bus Bar')}
        {check('includeGantry', 'Include Gantry Girder')}
        {check('loadCell', 'Load Cell')}
        {check('rrc', 'Radio Remote')}
        {check('antiCollision', 'Anti-Collision')}
        {check('installation', 'I&C')}
        {check('transportSite', 'Transport')}
      </div>
      {sharedRunway && !calc.includeRail && !calc.includeBusbar && (
        <p className="scope-hint">Rail and bus bar are already priced in the main RFQ. Tick them here only if this crane runs in a separate bay.</p>
      )}
      {working ? (
        <div>
          <div className="eot-live-scope" aria-live="polite">
            <span>Unit crane price ₹{working.unitPrice.toLocaleString('en-IN')} · Est. weight {working.craneWeightTon} T · Wheel load {working.wheelLoadTon} T</span>
            <strong>Basic total ₹{working.total.toLocaleString('en-IN')}</strong>
          </div>
          <p className="scope-hint">
            {isMultiBay
              ? 'Estimate only. Update the bay prices in Step 3.'
              : priceOutdated
                ? `Press Calculate Price to put this price in the quotation. Only the ${rfqRef} rows change.`
                : `This price is in the quotation.`}
          </p>
          <WorkingCostTable title={`EOT Working Cost — ${rfqRef}`} rows={working.rows} total={working.total} />
        </div>
      ) : (
        <p className="scope-hint">Enter capacity (1 T or more), span, height of lift, quantity and hoist make to see the price.</p>
      )}
    </div>
  );
}
