import { useEffect, useState } from 'react';
import { calculate, defaults, standardRates } from '../data/kbkCosting';
import { computeKbkCostingSheet, DEFAULT_KBK_RATES } from '../data/eotCostingMaster';

const capacities = [['250', '250 kg'], ['500', '500 kg'], ['1000', '1,000 kg'], ['2000', '2,000 kg']];
const rateTemplates = [['250', '250 kg manual'], ['500', '500 kg manual'], ['1000', '1,000 kg manual'],
  ['1000-M', '1,000 kg motorised'], ['2000', '2,000 kg']];
const steelFields = [
  ['columns', 'Number of columns (Auto from Bay)', 1],
  ['cross', 'Total cross beam length (m) (Cols/2 × Total CT)'],
  ['run', 'Total runway beam length (m) (Bay × 2)'],
  ['anchors', 'Chemical anchors', 1], ['hardware', 'Hardware units', 1]
];
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const qty = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 });

function SelectField({ label, value, onChange, options }) {
  return <label className="form-group">
    <span className="form-label">{label}</span>
    <select className="select-field" value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map(([key, text, disabled]) => <option key={key} value={key} disabled={disabled}>{text}</option>)}
    </select>
  </label>;
}

function NumberField({ label, value, onChange, step = 'any', min = 0 }) {
  return <label className="form-group">
    <span className="form-label">{label}</span>
    <input className="input-field" type="number" min={min} step={step} value={value ?? ''}
      onChange={(event) => onChange(event.target.value)} />
  </label>;
}

function RateTable({ rows, results, overrides, onOverride }) {
  const calculated = results && new Map(results.map((row) => [row.code, row]));
  return <div className="rate-table-wrap"><table className="rate-table">
    <thead><tr><th>Component</th><th>Unit</th>{calculated && <th>Qty</th>}
      <th>Standard rate</th>{onOverride && <th>Quote rate</th>}{calculated && <th>Amount</th>}
    </tr></thead>
    <tbody>{rows.map((row) => {
      const result = calculated?.get(row.code);
      return <tr key={row.code}>
        <td title={row.source}>{row.description}</td><td>{row.unit}</td>
        {calculated && <td>{qty.format(result.quantity)}</td>}
        <td>{inr.format(row.rate)}</td>
        {onOverride && <td><input type="number" min="0" step="any" className="input-field kbk-rate-input"
          aria-label={row.description + ' quote rate'} placeholder={String(row.rate)}
          value={overrides[row.code] ?? ''} onChange={(event) => onOverride(row.code, event.target.value)} /></td>}
        {calculated && <td>{inr.format(result.amount)}</td>}
      </tr>;
    })}</tbody>
  </table></div>;
}

function resolveTemplateFromRfq(rfq, savedInputs) {
  const kg = String(Math.round((Number(rfq?.cap) || 0) * 1000));
  if (kg === '1000' && savedInputs?.travel === 'motorised') return '1000-M';
  if (rateTemplates.some(([k]) => k === kg)) return kg;
  if (savedInputs?.capacity) {
    if (savedInputs.capacity === '1000' && savedInputs.travel === 'motorised') return '1000-M';
    if (rateTemplates.some(([k]) => k === savedInputs.capacity)) return savedInputs.capacity;
  }
  return '1000';
}

function computeSteelTakeoff(span, runway, lift) {
  const spanNum = Number(span) || 6;
  const runNum = Number(runway) || 16;
  const liftNum = Number(lift) || 5;
  const cols = Math.max(4, Math.floor((runNum / 5 + 1) * 2));
  const height = Math.max(4, Math.ceil(liftNum + 1));
  const totalCt = spanNum + 1;
  return {
    columns: cols,
    height,
    cross: (cols / 2) * totalCt,
    run: runNum * 2,
    anchors: cols * height,
    hardware: 50
  };
}

export function KbkStandardRates({ rfq, savedInputs, onUpdateLcsParams }) {
  const [template, setTemplate] = useState(() => resolveTemplateFromRfq(rfq, savedInputs));
  const [includeSteel, setIncludeSteel] = useState(() => savedInputs?.scope === 'with-steel');
  const [localCtSpan, setLocalCtSpan] = useState('');
  const [localLtBay, setLocalLtBay] = useState('');
  const [localBridges, setLocalBridges] = useState('');
  const [localHoistsPerBridge, setLocalHoistsPerBridge] = useState('');

  useEffect(() => {
    setTemplate(resolveTemplateFromRfq(rfq, savedInputs));
  }, [rfq?.cap, savedInputs?.capacity, savedInputs?.travel]);

  useEffect(() => {
    if (rfq?.span !== undefined && rfq?.span !== '') setLocalCtSpan(String(rfq.span));
  }, [rfq?.span]);
  useEffect(() => {
    if (rfq?.bay !== undefined && rfq?.bay !== '') setLocalLtBay(String(rfq.bay));
  }, [rfq?.bay]);
  useEffect(() => {
    if (rfq?.bridges !== undefined && rfq?.bridges !== '') setLocalBridges(String(rfq.bridges));
  }, [rfq?.bridges]);
  useEffect(() => {
    if (rfq?.hoistsPerBridge !== undefined && rfq?.hoistsPerBridge !== '') setLocalHoistsPerBridge(String(rfq.hoistsPerBridge));
  }, [rfq?.hoistsPerBridge]);

  useEffect(() => {
    if (savedInputs?.scope) setIncludeSteel(savedInputs.scope === 'with-steel');
  }, [savedInputs?.scope]);

  const rates = standardRates(template);
  const base = defaults(template);
  const span = Math.max(0.01, Number(localCtSpan) || Number(rfq?.span) || Number(savedInputs?.span) || base.span);
  const runway = Math.max(0.01, Number(localLtBay) || Number(rfq?.bay) || Number(savedInputs?.runway) || base.runway);
  const lift = Math.max(0.01, Number(rfq?.hol) || Number(savedInputs?.lift) || base.lift);
  const bridges = Math.max(1, Math.round(Number(localBridges) || Number(rfq?.bridges) || Number(savedInputs?.bridges) || 1));
  const hoistsPerBridge = Math.max(1, Math.round(Number(localHoistsPerBridge) || Number(rfq?.hoistsPerBridge) || Number(savedInputs?.hoistsPerBridge) || 1));
  const totalHoists = bridges * hoistsPerBridge;
  const cranesPerBay = Math.max(1, Math.round(Number(rfq?.qty) || Number(savedInputs?.cranesPerBay) || 1));
  const markupMode = savedInputs?.markupMode === 'fixed' ? 'fixed' : 'pct';
  const markup = savedInputs?.markup !== '' && savedInputs?.markup != null ? Number(savedInputs.markup) : base.markup;
  const discount = savedInputs?.discount !== '' && savedInputs?.discount != null ? Number(savedInputs.discount) : base.discount;
  const steelMarkupMode = savedInputs?.steelMarkupMode === 'fixed' ? 'fixed' : 'pct';
  const steelMarkup = savedInputs?.steelMarkup !== '' && savedInputs?.steelMarkup != null ? Number(savedInputs.steelMarkup) : base.steelMarkup;
  const steelDiscount = savedInputs?.steelDiscount !== '' && savedInputs?.steelDiscount != null ? Number(savedInputs.steelDiscount) : base.steelDiscount;
  const drive = template === '1000-M' || template === '2000' ? Math.max(1, Math.round(Number(savedInputs?.drive) || 1)) : 0;
  const remote = template === '1000-M' || template === '2000' ? Math.max(0, Math.round(Number(savedInputs?.remote) || 0)) : 0;

  const autoSteel = computeSteelTakeoff(span, runway, lift);
  const totalCt = span + 1;
  const steelPayload = includeSteel
    ? (savedInputs?.steelAutoSync === false && savedInputs?.steel?.columns
        ? {
            columns: Math.max(1, Math.round(Number(savedInputs.steel.columns))),
            height: Math.max(0.01, Number(savedInputs.steel.height) || autoSteel.height),
            cross: Math.max(0.01, Number(savedInputs.steel.cross) || autoSteel.cross),
            run: Math.max(0.01, Number(savedInputs.steel.run) || autoSteel.run),
            anchors: Math.max(0, Math.round(Number(savedInputs.steel.anchors) || autoSteel.anchors)),
            hardware: Math.max(0, Math.round(Number(savedInputs.steel.hardware) || 50))
          }
        : autoSteel)
    : null;

  let estimate = null;
  try {
    estimate = calculate({
      template,
      span,
      runway,
      lift,
      bridges,
      cranesPerBay,
      remote,
      drive,
      markupMode,
      markup,
      discount,
      steelMarkupMode,
      steelMarkup,
      steelDiscount,
      freight: 0,
      installation: 0,
      steel: steelPayload
    });
  } catch {
    estimate = null;
  }

  let engineBay = null;
  try {
    let kbkRates = DEFAULT_KBK_RATES;
    try {
      const savedRates = JSON.parse(localStorage.getItem('erp_kbk_master_rates') || 'null');
      if (savedRates) kbkRates = { ...DEFAULT_KBK_RATES, ...savedRates };
    } catch {
      // use default
    }
    const engineCalc = computeKbkCostingSheet(
      [{
        areaName: 'Bay 1 (Plant Area)',
        capacityTon: Number(template.split('-')[0]) / 1000 || Number(rfq?.cap) || 1,
        span,
        liftHeight: lift,
        bayLength: runway,
        qty: cranesPerBay,
        bridges,
        hoistsPerBridge,
        hoistMake: rfq?.hoistMake || 'Malgudi',
        travel: template === '1000-M' || template === '2000' ? 'motorised' : 'manual',
        withStructure: includeSteel,
        includeIc: false,
        includeTransport: false,
        kbkMarkupMode: markupMode,
        profitMarginPct: markup,
        kbkDiscountPct: discount,
        structureMarkupMode: steelMarkupMode,
        structureMarginPct: steelMarkup,
        structureDiscountPct: steelDiscount
      }],
      kbkRates
    );
    engineBay = engineCalc.bays[0] || null;
  } catch {
    engineBay = null;
  }

  return <section className="kbk-costing">
    <h4>LCS standard rates &amp; live working</h4>
    <SelectField label="Rate template" value={template} options={rateTemplates} onChange={setTemplate} />
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', margin: '8px 0' }}>
      <label className="form-group" style={{ marginBottom: 0 }}>
        <span className="form-label" style={{ fontSize: '11px' }}>CT Span (m)</span>
        <input
          type="number"
          step="0.1"
          min="0.5"
          className="input-field"
          value={localCtSpan !== '' ? localCtSpan : span}
          onChange={(e) => {
            setLocalCtSpan(e.target.value);
            onUpdateLcsParams?.({ span: e.target.value });
          }}
        />
      </label>
      <label className="form-group" style={{ marginBottom: 0 }}>
        <span className="form-label" style={{ fontSize: '11px' }}>LT Bay (m)</span>
        <input
          type="number"
          step="0.5"
          min="1"
          className="input-field"
          value={localLtBay !== '' ? localLtBay : runway}
          onChange={(e) => {
            setLocalLtBay(e.target.value);
            onUpdateLcsParams?.({ bay: e.target.value });
          }}
        />
      </label>
      <label className="form-group" style={{ marginBottom: 0 }}>
        <span className="form-label" style={{ fontSize: '11px' }}>No. of CT (Bridges)</span>
        <input
          type="number"
          min="1"
          step="1"
          className="input-field"
          value={localBridges !== '' ? localBridges : bridges}
          onChange={(e) => {
            const val = Math.max(1, Math.round(Number(e.target.value) || 1));
            setLocalBridges(String(val));
            onUpdateLcsParams?.({ bridges: val });
          }}
        />
      </label>
      <label className="form-group" style={{ marginBottom: 0 }}>
        <span className="form-label" style={{ fontSize: '11px' }}>Hoists / Bridge (Total: {totalHoists})</span>
        <input
          type="number"
          min="1"
          step="1"
          className="input-field"
          value={localHoistsPerBridge !== '' ? localHoistsPerBridge : hoistsPerBridge}
          onChange={(e) => {
            const val = Math.max(1, Math.round(Number(e.target.value) || 1));
            setLocalHoistsPerBridge(String(val));
            onUpdateLcsParams?.({ hoistsPerBridge: val });
          }}
        />
      </label>
    </div>
    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 600, margin: '8px 0', cursor: 'pointer' }}>
      <input
        type="checkbox"
        checked={includeSteel}
        onChange={(e) => setIncludeSteel(e.target.checked)}
      />
      Include Support Structure (Total CT = {totalCt}m, {steelPayload?.columns || autoSteel.columns} cols)
    </label>

    {(engineBay || estimate) && (
      <div style={{ background: 'rgba(15, 23, 42, 0.04)', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '8px', padding: '10px 12px', marginBottom: '12px', fontSize: '12px' }}>
        <div style={{ fontWeight: 700, color: '#1e3a8a', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
          <span>Working Cost (Matches Costing Engine)</span>
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#475569' }}>
            Span {span}m · Bay {runway}m · {bridges} CT · {totalHoists} Hoist(s) · Qty {cranesPerBay}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', rowGap: '4px', columnGap: '8px' }}>
          {(() => {
            const kbkNet = engineBay ? (engineBay.rows[0]?.unitPrice || 0) * (engineBay.rows[0]?.qty || 1) : estimate.totals.lcsNet;
            const kbkBase = markupMode === 'fixed' ? Math.max(0, kbkNet - markup) : kbkNet / (1 + (markup || 0) / 100);
            const kbkMarkupAmt = kbkNet - kbkBase;
            const structNet = engineBay?.structureWorking?.structureTotal ?? estimate.totals.steelNet;
            const structBase = engineBay?.structureWorking?.rows
              ? engineBay.structureWorking.rows.reduce((s, r) => s + (r.amount || 0), 0)
              : estimate.totals.steelSubtotal;
            const structMarkupAmt = structNet - structBase;
            return (
              <>
                <span>LCS Base Cost</span><strong>{inr.format(kbkBase)}</strong>
                <span>+ LCS Markup ({markupMode === 'fixed' ? 'Fixed' : `${markup}%`})</span><span>{inr.format(kbkMarkupAmt)}</span>
                <span>LCS Net Cost</span><strong>{inr.format(kbkNet)}</strong>
                {includeSteel && (
                  <>
                    <span style={{ marginTop: '4px', borderTop: '1px dashed #cbd5e1', paddingTop: '4px' }}>Structure Base Cost</span>
                    <strong style={{ marginTop: '4px', borderTop: '1px dashed #cbd5e1', paddingTop: '4px' }}>{inr.format(structBase)}</strong>
                    <span>+ Structure Markup ({steelMarkupMode === 'fixed' ? 'Fixed' : `${steelMarkup}%`})</span>
                    <span>{inr.format(structMarkupAmt)}</span>
                    <span>Support Structure Net</span>
                    <strong>{inr.format(structNet)}</strong>
                  </>
                )}
                <span style={{ borderTop: '1px solid #cbd5e1', paddingTop: '5px', marginTop: '3px', fontWeight: 800, fontSize: '13px', color: '#0f172a' }}>
                  Total Working Cost (Excl. I&amp;C / Transport)
                </span>
                <strong style={{ borderTop: '1px solid #cbd5e1', paddingTop: '5px', marginTop: '3px', fontSize: '14px', color: '#15803d' }}>
                  {inr.format(engineBay ? engineBay.totalCostPerBay : estimate.totals.total)}
                </strong>
              </>
            );
          })()}
        </div>
      </div>
    )}

    <details open><summary>LCS equipment rates &amp; working</summary><RateTable rows={rates.lcs} results={estimate?.lcs} /></details>
    <details open={includeSteel}><summary>Support structure rates {includeSteel ? '& working' : ''}</summary><RateTable rows={rates.steel} results={includeSteel ? estimate?.steel : undefined} /></details>
    <p className="kbk-note">Equipment rates come from LCS COSTING.xlsx. Support structure base rates follow LCS Structure Working (Tube ₹75/kg, Beam ₹65/kg, Plate ₹70/kg + 5% wastage + ₹25/kg labour) before markup.</p>
  </section>;
}

function initialInputs(rfq) {
  const kg = String(Number(rfq.cap) * 1000);
  const capacity = capacities.some(([key]) => key === kg) ? kg : rfq.cap ? '' : '1000';
  const base = defaults(capacity || '1000');
  return {
    capacity, travel: 'manual', scope: 'kbk', rateMode: 'standard', overrides: {},
    span: rfq.span || base.span, runway: rfq.bay || base.runway, lift: rfq.hol || base.lift,
    bridges: 1, cranesPerBay: 1, remote: 0, drive: 1,
    markupMode: base.markupMode, markup: base.markup, discount: base.discount,
    steelMarkupMode: base.steelMarkupMode, steelMarkup: base.steelMarkup, steelDiscount: base.steelDiscount,
    freight: 0, installation: 0, steel: {}
  };
}

const toNumber = (value) => value === '' || value == null ? NaN : Number(value);

export default function KbkCostingPanel({ rfq, savedInputs, onApply }) {
  const [inputs, setInputs] = useState(() => savedInputs || initialInputs(rfq));
  const [autoSyncSteel, setAutoSyncSteel] = useState(() => savedInputs?.steelAutoSync !== false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const kg = String(Math.round((Number(rfq?.cap) || 0) * 1000));
    const nextCap = capacities.some(([key]) => key === kg) ? kg : undefined;
    setInputs((previous) => {
      const nextSpan = rfq?.span || previous.span;
      const nextRunway = rfq?.bay || previous.runway;
      const nextLift = rfq?.hol || previous.lift;
      const nextQty = rfq?.qty || previous.cranesPerBay;
      const next = {
        ...previous,
        ...(nextCap ? { capacity: nextCap } : {}),
        span: nextSpan,
        runway: nextRunway,
        lift: nextLift,
        cranesPerBay: nextQty
      };
      if (previous.scope === 'with-steel' && autoSyncSteel) {
        next.steel = computeSteelTakeoff(nextSpan, nextRunway, nextLift);
      }
      return next;
    });
  }, [rfq?.cap, rfq?.span, rfq?.bay, rfq?.hol, rfq?.qty, autoSyncSteel]);
  const { capacity, travel, scope, rateMode, overrides, steel } = inputs;
  const canMotorise = capacity === '1000' || capacity === '2000';
  const template = capacity === '1000' && travel === 'motorised' ? '1000-M' : capacity;
  const rates = template ? standardRates(template) : null;
  const includeSteel = scope === 'with-steel';
  const update = (key, value) => {
    setInputs((previous) => {
      const next = { ...previous, [key]: value };
      if (previous.scope === 'with-steel' && autoSyncSteel && (key === 'span' || key === 'runway' || key === 'lift')) {
        next.steel = computeSteelTakeoff(
          key === 'span' ? value : previous.span,
          key === 'runway' ? value : previous.runway,
          key === 'lift' ? value : previous.lift
        );
      }
      return next;
    });
    setMessage('');
  };
  function changeCapacity(value) {
    setInputs((previous) => ({
      ...previous, capacity: value, travel: 'manual', remote: 0, drive: 1, overrides: {}, steel: {}
    }));
    setMessage('');
  }
  const onOverride = rateMode === 'custom' ? (code, value) =>
    update('overrides', { ...overrides, [code]: value }) : undefined;
  const overrideRates = rateMode === 'custom' ? Object.fromEntries(Object.entries(overrides)
    .filter(([, value]) => value !== '').map(([code, value]) => [code, Number(value)])) : {};
  let estimate;
  let error;
  try {
    const numericKeys = ['span', 'runway', 'lift', 'bridges', 'cranesPerBay', 'markup', 'discount',
      'steelMarkup', 'steelDiscount', 'freight', 'installation'];
    const numericInputs = Object.fromEntries(numericKeys.map((key) => [key, toNumber(inputs[key] ?? 0)]));
    if (!template) throw new Error('Select a supported LCS capacity.');
    if (includeSteel && steelFields.some(([key]) => !Number.isFinite(toNumber(steel[key])))) {
      throw new Error('Enter the support structure takeoff to calculate the combined price.');
    }
    estimate = calculate({
      ...numericInputs,
      markupMode: inputs.markupMode === 'fixed' ? 'fixed' : 'pct',
      steelMarkupMode: inputs.steelMarkupMode === 'fixed' ? 'fixed' : 'pct',
      freight: 0,
      installation: 0,
      template,
      drive: travel === 'motorised' ? toNumber(inputs.drive) : 0,
      remote: canMotorise && template !== '1000' ? toNumber(inputs.remote) : 0,
      steel: includeSteel
        ? {
            height: Number(steel.height) || Math.max(4, Math.ceil((Number(inputs.lift) || 5) + 1)),
            ...Object.fromEntries(steelFields.map(([key]) => [key, toNumber(steel[key])]))
          }
        : null
    }, overrideRates);
    if (travel === 'motorised' && Number(inputs.drive) < 1) {
      throw new Error('Enter at least one friction drive for motorised travel.');
    }
  } catch (problem) {
    estimate = null;
    error = problem.message;
  }

  return <section className="kbk-costing no-print" aria-label="LCS costing">
    <h4>LCS costing</h4>
    <div className="kbk-fields">
      <SelectField label="Capacity" value={capacity} onChange={changeCapacity} options={[['', 'Select capacity'], ...capacities]} />
      <SelectField label="Travel option" value={travel} options={[['manual', 'Manual'],
        ['motorised', 'Motorised', !canMotorise]]} onChange={(value) => {
          setInputs((previous) => ({ ...previous, travel: value, overrides: {}, remote: 0 }));
          setMessage('');
        }} />
      <SelectField label="Supply scope" value={scope} onChange={(value) => {
          if (value === 'with-steel') {
            setAutoSyncSteel(true);
            setInputs((previous) => ({
              ...previous,
              scope: value,
              steel: computeSteelTakeoff(previous.span, previous.runway, previous.lift)
            }));
            setMessage('');
          } else {
            update('scope', value);
          }
        }}
        options={ [['kbk', 'LCS only'], ['with-steel', 'LCS and support structure']] } />
      <SelectField label="Rate basis" value={rateMode} onChange={(value) => update('rateMode', value)}
        options={ [['standard', 'Standard rates'], ['custom', 'Change rates for this quote']] } />
      <SelectField label="LCS markup mode" value={inputs.markupMode || 'pct'} onChange={(value) => update('markupMode', value)}
        options={ [['pct', '% Percentage'], ['fixed', 'Fixed (₹)']] } />
      {[
        ['span', includeSteel ? `Total CT (${(Number(inputs.span) || 0) + 1}m for structure)` : 'CT span (m)'],
        ['runway', 'LT bay length (m)'], ['lift', 'Lift height (m)'],
        ['bridges', 'CT bridges', 1], ['cranesPerBay', 'Cranes per bay', 1],
        ['markup', inputs.markupMode === 'fixed' ? 'LCS fixed markup (₹)' : 'LCS markup (%)'],
        ['discount', 'LCS discount (%)'],
        ...(travel === 'motorised' ? [['drive', 'Friction drive quantity', 1]] : []),
        ...(template === '1000-M' || template === '2000' ? [['remote', 'Radio remote quantity', 1]] : [])
      ].map(([key, label, step]) => <NumberField key={key} label={label} value={inputs[key]} step={step}
        onChange={(value) => update(key, value)} />)}
    </div>
    {!canMotorise && <p className="kbk-note">The supplied 250 kg and 500 kg templates contain manual travel only.</p>}
    {capacity === '2000' && travel === 'manual' && <p className="kbk-note">The 2,000 kg manual estimate uses the supplied 2,000 kg equipment list with friction drives excluded.</p>}
    {includeSteel && <div className="kbk-structure">
      <div className="card-head-row" style={{ flexWrap: 'wrap', gap: '8px' }}>
        <h4>Support structure takeoff &amp; markup</h4>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button type="button" className="btn-secondary" onClick={() => {
            setAutoSyncSteel(true);
            update('steel', computeSteelTakeoff(inputs.span, inputs.runway, inputs.lift));
          }}>Sync from Span / Bay / Lift</button>
          <button type="button" className="btn-secondary" disabled={!template}
            onClick={() => {
              setAutoSyncSteel(false);
              update('steel', defaults(template).steel);
            }}>Load workbook example</button>
        </div>
      </div>
      <p className="kbk-note">
        {autoSyncSteel
          ? 'Auto-syncing from CT span (+1m), LT bay length, and Lift height. Edit any field below to override manually.'
          : 'Manual override active. Click "Sync from Span / Bay / Lift" to re-link with technical parameters.'}
      </p>
      <div className="kbk-fields">
        {steelFields.map(([key, label, step]) => <NumberField key={key} label={label} value={steel[key]}
          step={step} onChange={(value) => {
            setAutoSyncSteel(false);
            update('steel', { ...steel, [key]: value });
          }} />)}
        <SelectField label="Structure markup mode" value={inputs.steelMarkupMode || 'pct'}
          onChange={(value) => update('steelMarkupMode', value)}
          options={ [['pct', '% Percentage'], ['fixed', 'Fixed (₹)']] } />
        <NumberField
          label={inputs.steelMarkupMode === 'fixed' ? 'Structure fixed markup (₹)' : 'Structure markup (%)'}
          value={inputs.steelMarkup ?? 35}
          onChange={(value) => update('steelMarkup', value)}
        />
        <NumberField
          label="Structure discount (%)"
          value={inputs.steelDiscount ?? 0}
          onChange={(value) => update('steelDiscount', value)}
        />
      </div>
      {rates && <details open><summary>Support structure working</summary>
        <RateTable rows={rates.steel} results={estimate?.steel} overrides={overrides} onOverride={onOverride} />
      </details>}
    </div>}
    {rates && <details open><summary>LCS bill of materials</summary>
      <RateTable rows={rates.lcs} results={estimate?.lcs} overrides={overrides} onOverride={onOverride} />
    </details>}
    <details><summary>Browse all standard rates</summary><KbkStandardRates rfq={rfq} savedInputs={inputs} /></details>
    {error && <p className="kbk-note" role="status">{error}</p>}
    {estimate && <dl className="kbk-totals">
      {[
        ['LCS material subtotal', estimate.totals.subtotal],
        ['LCS markup', estimate.totals.lcsMarkup],
        ['LCS discount', estimate.totals.lcsDiscount],
        ['LCS net', estimate.totals.lcsNet],
        ...(includeSteel ? [
          ['Support structure base', estimate.totals.steelSubtotal],
          ['Support structure markup', estimate.totals.steelMarkup],
          ['Support structure discount', estimate.totals.steelDiscount],
          ['Support structure net', estimate.totals.steelNet]
        ] : []),
        ...(estimate.totals.freight > 0 ? [['Freight', estimate.totals.freight]] : []),
        ...(estimate.totals.installation > 0 ? [['Installation and commissioning', estimate.totals.installation]] : []),
        ['Total before GST', estimate.totals.total]
      ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{inr.format(value)}</dd></div>)}
    </dl>}
    <p className="kbk-note">The estimate covers one configured bay. GST and any other existing quotation charges are calculated in the price schedule.</p>
    <button type="button" className="btn-secondary" disabled={!estimate} onClick={() => {
      onApply({ ...inputs, steelAutoSync: autoSyncSteel }, estimate);
      setMessage('Applied to the single-offer price schedule.');
    }}>Apply costing to quotation</button>
    {message && <p className="kbk-note" role="status">{message}</p>}
  </section>;
}
