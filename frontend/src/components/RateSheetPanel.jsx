import React, { useState, useEffect } from 'react';
import { KbkStandardRates } from './KbkCostingPanel';
import { getEotHoistPricing } from '../data/craneTemplates';
import { getEotPlateDimensions } from '../data/eotCostingMaster';
import { getQuotationHoistOptions } from '../data/quotationHoists';
import { parseHoistCapacityTonnes } from '../data/quotationRfq';
import {
  RATE_SHEET_MODULES,
  DEFAULT_RATE_SHEETS,
  getModuleKeyForProduct,
  isEotRateModule,
  loadStoredRateSheets
} from '../data/rateSheetDefaults';

const inrRate = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0
});

export default function RateSheetPanel({
  userSession,
  activeProductType,
  rateSheets,
  onUpdateRateSheet,
  onApplyNonEotSheet,
  rfqInputs,
  kbkCosting,
  eotSummary,
  includedComponents,
  onComponentChange,
  panelChoice,
  selectedPanel,
  onPanelChange,
  manualSchedule,
  eotPlateOverrides,
  onEotPlateOverridesChange,
  selectedHoist = null,
  primarySpecs = null,
  additionalTechnicalSheets = []
}) {
  const [selectedModule, setSelectedModule] = useState(() =>
    getModuleKeyForProduct(activeProductType)
  );
  const [inflationInput, setInflationInput] = useState(5);
  const [hoistMounting, setHoistMounting] = useState('hook');
  const [manualMountingOverride, setManualMountingOverride] = useState(false);
  const [hoistMarkupPct, setHoistMarkupPct] = useState(0);
  const [malgudiBrand, setMalgudiBrand] = useState('all');
  const [includeWirePanel, setIncludeWirePanel] = useState(false);
  const [includeWirePendant, setIncludeWirePendant] = useState(false);
  const [saveNote, setSaveNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const isAdmin = (userSession?.role || '').toUpperCase().includes('ADMIN');

  // Auto-switch right-side sheet when product type changes on the left
  useEffect(() => {
    setSelectedModule(getModuleKeyForProduct(activeProductType));
    setManualMountingOverride(false);
  }, [activeProductType]);

  // Auto-sync sidebar mounting option whenever left Hoist Model dropdown changes
  useEffect(() => {
    setManualMountingOverride(false);
    const lbl = String(selectedHoist?.label || '').toLowerCase();
    if (!lbl) return;
    if (/single hole.*2-way/i.test(lbl)) setHoistMounting('lcs_s2');
    else if (/single hole.*4-way/i.test(lbl)) setHoistMounting('lcs_s4');
    else if (/single hole.*6-way/i.test(lbl)) setHoistMounting('lcs_s6');
    else if (/double hole.*4-way/i.test(lbl)) setHoistMounting('lcs_d4');
    else if (/double hole.*6-way/i.test(lbl)) setHoistMounting('lcs_d6');
    else if (/double hole.*2-way|\blcs\b|eye|suspension/i.test(lbl)) setHoistMounting('lcs_d2');
    else if (/push-pull/i.test(lbl)) setHoistMounting('push');
    else if (/manual|geared/i.test(lbl)) setHoistMounting('geared');
    else if (/(electric|power|motor).*6-way/i.test(lbl)) setHoistMounting('electric6');
    else if (/electric|power|motor/i.test(lbl)) setHoistMounting('electric');
    else if (/hook/i.test(lbl)) setHoistMounting('hook');
  }, [selectedHoist?.id, selectedHoist?.label]);

  const currentSheet = rateSheets[selectedModule] || DEFAULT_RATE_SHEETS[selectedModule];

  const isEotSheet = isEotRateModule(selectedModule);
  const showEotHoist = isEotSheet && selectedModule === getModuleKeyForProduct(activeProductType);
  const panelPicker = showEotHoist && includedComponents;
  const panelRows = currentSheet.rows.filter(row => ['vfdPanelSg', 'vfdPanelDg'].includes(row.id));
  const eotCapacity = parseHoistCapacityTonnes(rfqInputs?.cap);
  const eotLift = Number(rfqInputs?.hol);
  const eotSpan = Number(rfqInputs?.span);
  const isDoubleGirder = activeProductType.includes('DGEOT');
  const girderPlates = showEotHoist && eotCapacity >= 1 && eotSpan > 0
    ? getEotPlateDimensions(isDoubleGirder ? 'DG EOT' : 'SG EOT', eotCapacity, eotSpan, eotPlateOverrides)
    : null;
  const eotHoist = showEotHoist && eotCapacity >= 1 && eotLift > 0
    && ['Carlstahl', 'Malgudi'].includes(rfqInputs?.hoistMake)
    ? getEotHoistPricing({
      isDoubleGirder,
      capacity: eotCapacity,
      hol: eotLift,
      hoistMake: rfqInputs.hoistMake
    })
    : null;

  const handleRowRateChange = (rowId, newVal) => {
    if (!isAdmin) return;
    const updatedRows = currentSheet.rows.map((r) =>
      r.id === rowId ? { ...r, rate: Number(newVal) || 0 } : r
    );
    onUpdateRateSheet(selectedModule, { ...currentSheet, rows: updatedRows });
  };

  const handleApplyInflation = () => {
    if (!isAdmin) return;
    const pct = Number(inflationInput) || 0;
    const factor = 1 + pct / 100;
    const updatedRows = currentSheet.rows.map((r) => ({
      ...r,
      rate: Math.round(r.rate * factor)
    }));
    const nextInflation = (Number(currentSheet.inflationPct) || 0) + pct;
    onUpdateRateSheet(selectedModule, {
      ...currentSheet,
      inflationPct: nextInflation,
      rows: updatedRows
    });
    setSaveNote(`Applied ${pct >= 0 ? '+' : ''}${pct}% inflation to ${selectedModule}. Click Save to persist.`);
  };

  const handleResetDefaults = () => {
    if (!isAdmin) return;
    const def = DEFAULT_RATE_SHEETS[selectedModule];
    onUpdateRateSheet(selectedModule, JSON.parse(JSON.stringify(def)));
    setSaveNote('Reset to factory base rates.');
  };

  const handleSaveToServer = async () => {
    if (!isAdmin) return;
    setIsSaving(true);
    setSaveNote('');

    // Always persist in localStorage
    const nextAll = { ...loadStoredRateSheets(), [selectedModule]: currentSheet };
    localStorage.setItem('erp_rate_sheets', JSON.stringify(nextAll));

    try {
      const res = await fetch(`/api/rates/${selectedModule}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ratesJson: JSON.stringify(currentSheet),
          updatedBy: userSession?.name || 'Admin'
        })
      });
      if (res.ok) {
        setSaveNote('✅ Saved to MySQL Rate Sheet!');
      } else {
        setSaveNote('💾 Saved locally (backend returned error).');
      }
    } catch {
      setSaveNote('💾 Saved locally (Spring Boot offline).');
    } finally {
      setIsSaving(false);
    }
  };

  const isHoistModule = selectedModule === 'WIRE_ROPE_HOIST' || selectedModule === 'CHAIN_HOIST';
  const hoistEntriesData = isHoistModule ? (() => {
    const isWire = selectedModule === 'WIRE_ROPE_HOIST';
    const cap = parseHoistCapacityTonnes(rfqInputs?.cap) || (isWire ? 1 : 0.25);
    const hol = Number(rfqInputs?.hol) || (isWire ? 6 : 4);
    const qty = Math.max(1, Number(rfqInputs?.qty) || 1);
    const make = ['Carlstahl', 'Malgudi'].includes(rfqInputs?.hoistMake) ? rfqInputs.hoistMake : 'Malgudi';
    const capText = cap < 1 ? `${Math.round(cap * 1000)} Kg` : `${cap}T`;
    const matchesModule = selectedModule === getModuleKeyForProduct(activeProductType);
    const allOpts = getQuotationHoistOptions({ make, capacity: cap, lift: hol, flangeWidth: rfqInputs?.flangeWidth });
    const byType = allOpts.filter((o) => (isWire ? o.id.startsWith('wire-rope') : !o.id.startsWith('wire-rope')));
    const filtered = (!isWire && make === 'Malgudi' && malgudiBrand !== 'all')
      ? byType.filter((o) => (malgudiBrand === 'tej' ? /^TEJ/i.test(o.id) : /^Loadmate/i.test(o.id)))
      : byType;
    const matchMounting = (o) => {
      const lbl = String(o.label || '').toLowerCase();
      if (hoistMounting === 'lcs_s2') return /single hole.*2-way/i.test(lbl);
      if (hoistMounting === 'lcs_s4') return /single hole.*4-way/i.test(lbl);
      if (hoistMounting === 'lcs_s6') return /single hole.*6-way/i.test(lbl);
      if (hoistMounting === 'lcs_d2' || hoistMounting === 'lcs') return (/double hole.*2-way|\blcs\b|eye|suspension/i.test(lbl)) && !/single hole|4-way|6-way/i.test(lbl);
      if (hoistMounting === 'lcs_d4' || hoistMounting === 'lcs4') return /double hole.*4-way|\blcs\b.*4-way/i.test(lbl);
      if (hoistMounting === 'lcs_d6' || hoistMounting === 'lcs6') return /double hole.*6-way|\blcs\b.*6-way/i.test(lbl);
      if (hoistMounting === 'push') return /push-pull/i.test(lbl);
      if (hoistMounting === 'geared') return /manual|geared/i.test(lbl);
      if (hoistMounting === 'electric6') return /(electric|power).*6-way/i.test(lbl);
      if (hoistMounting === 'electric') return /electric|power|motor/i.test(lbl) && !/6-way/i.test(lbl);
      return /hook/i.test(lbl);
    };
    const pickedFromSidebar = filtered.find((o) => matchMounting(o) && o.rate != null)
      || filtered.find((o) => o.rate != null)
      || filtered[0];
    const picked = (!manualMountingOverride && matchesModule && selectedHoist
      && (isWire ? selectedHoist.id?.startsWith('wire-rope') : !selectedHoist.id?.startsWith('wire-rope')))
      ? selectedHoist
      : pickedFromSidebar;

    const resolveFromSpecs = (specRows, fallbackObj = {}) => {
      const specMap = Object.fromEntries((specRows || []).map((s) => [s.key, s.value]));
      const sModel = specMap['Model No.'] || '';
      const sSwl = specMap['Load Capacity (SWL)'] || '';
      const sHol = specMap['Height of Clear Lift'] || '';
      const sMnt = specMap['Mounting'] || fallbackObj.label || '';
      const sMakeRaw = specMap['Make'] || fallbackObj.make || '';
      const sMake = /carl/i.test(sMakeRaw) ? 'Carlstahl' : (/malgudi|tej|loadmate/i.test(sMakeRaw) ? 'Malgudi' : make);
      const parsedCap = Number(fallbackObj.capacity) || parseHoistCapacityTonnes(sSwl) || cap;
      const parsedHol = Number(fallbackObj.hol) || parseFloat(String(sHol || '').replace(/[^0-9.]/g, '')) || hol;
      const liveOpts = getQuotationHoistOptions({
        make: sMake,
        capacity: parsedCap,
        lift: parsedHol,
        flangeWidth: rfqInputs?.flangeWidth
      }).filter((o) => (isWire ? o.id.startsWith('wire-rope') : !o.id.startsWith('wire-rope')));
      const mntLow = String(sMnt || '').toLowerCase();
      const matchedOpt = (fallbackObj.id && liveOpts.find((o) => o.id === fallbackObj.id))
        || (sModel && liveOpts.find((o) => o.id.toLowerCase().includes(sModel.toLowerCase()) || String(o.specs?.find(r => r.key === 'Model No.')?.value || '').toLowerCase() === sModel.toLowerCase()))
        || (mntLow && liveOpts.find((o) => String(o.label || '').toLowerCase().includes(mntLow) && o.rate != null))
        || (fallbackObj.title && liveOpts.find((o) => o.title === fallbackObj.title))
        || null;
      const entryCapText = parsedCap < 1 ? `${Math.round(parsedCap * 1000)} Kg` : `${parsedCap}T`;
      const baseUnitRate = matchedOpt?.rate ?? fallbackObj.rate ?? 0;
      const unitRate = Math.round(baseUnitRate * (1 + (Number(hoistMarkupPct) || 0) / 100));
      return {
        id: matchedOpt?.id || fallbackObj.id || `${sModel || fallbackObj.title || 'hoist'}-${sMnt}`,
        title: matchedOpt?.title || fallbackObj.title || (isWire ? `Wire Rope Hoist ${entryCapText}` : `Chain Hoist ${entryCapText}`),
        mounting: matchedOpt?.label || sMnt || '',
        make: sMake,
        capText: entryCapText,
        hol: parsedHol,
        qty: Math.max(1, Number(fallbackObj.qty) || qty),
        baseLift: matchedOpt?.baseLift ?? fallbackObj.baseLift ?? 3,
        baseRate: matchedOpt?.baseRate ?? fallbackObj.baseRate ?? baseUnitRate,
        perMtr: matchedOpt?.perMtr ?? fallbackObj.perMtr ?? 0,
        baseUnitRate,
        unitRate
      };
    };

    const markupMult = 1 + (Number(hoistMarkupPct) || 0) / 100;
    const primaryPickedEntry = {
      id: picked?.id || 'primary-hoist',
      title: picked?.title || (isWire ? `Wire Rope Hoist ${capText}` : `Chain Hoist ${capText}`),
      mounting: picked?.label || '',
      make,
      capText,
      hol,
      qty,
      baseLift: picked?.baseLift ?? 3,
      baseRate: picked?.baseRate ?? picked?.rate ?? 0,
      perMtr: picked?.perMtr ?? 0,
      baseUnitRate: picked?.rate ?? 0,
      unitRate: Math.round((picked?.rate ?? 0) * markupMult)
    };

    const extraSheets = (additionalTechnicalSheets || [])
      .filter((s) => s && (s.kind === 'hoist' || /hoist/i.test(s.title || '')))
      .filter((s) => (isWire ? /wire/i.test(s.title || s.id || '') : !/wire/i.test(s.title || s.id || '')))
      .map((s) => resolveFromSpecs(s.specs, s));

    const hasPrimarySpecModel = Boolean(
      Array.isArray(primarySpecs) && primarySpecs.find((r) => r.key === 'Model No.' && String(r.value || '').trim())
    );
    const primarySpecEntry = hasPrimarySpecModel ? resolveFromSpecs(primarySpecs, { qty, hol }) : null;

    const dedupe = (arr) => {
      const seen = new Set();
      return arr.filter((item) => {
        const k = String(item.id || `${item.title}|${item.mounting}|${item.capText}|${item.hol}`).toLowerCase().replace(/\s+/g, '');
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    };

    let entries;
    if (extraSheets.length === 0) {
      entries = [primaryPickedEntry];
    } else if (primarySpecEntry) {
      entries = dedupe([primarySpecEntry, ...extraSheets]);
    } else if (extraSheets.length === 1) {
      entries = dedupe([primaryPickedEntry, ...extraSheets]);
    } else {
      entries = dedupe(extraSheets);
    }

    const panelRate = isWire && includeWirePanel ? (currentSheet.rows?.find((r) => r.id === 'hoistPanel' || /control panel/i.test(r.name))?.rate || 0) : 0;
    const pendantRate = isWire && includeWirePendant ? (currentSheet.rows?.find((r) => r.id === 'hoistPendant' || /pendant/i.test(r.name))?.rate || 0) : 0;
    const hoistSubtotal = entries.reduce((sum, item) => sum + item.unitRate * item.qty, 0);
    const totalEst = hoistSubtotal + panelRate * qty + pendantRate * qty;
    return { isWire, cap, hol, qty, make, capText, entries, panelRate, pendantRate, totalEst };
  })() : null;

  return (
    <aside className="info-card rate-sheet-panel no-print">
      <div className="card-head-row" style={{ marginBottom: '10px' }}>
        <h3 style={{ fontSize: '15px' }}>📊 Costing Data Sheet</h3>
        <span className="badge-pill">
          {isAdmin && selectedModule !== 'KBK_LCS' ? '🔓 Admin Editable' : '🔒 Read-Only'}
        </span>
      </div>

      <div className="form-group" style={{ marginBottom: '12px' }}>
        <label className="form-label">Product Rate Module</label>
        <select
          className="select-field"
          value={selectedModule}
          onChange={(e) => {
            setSelectedModule(e.target.value);
            setSaveNote('');
          }}
        >
          {RATE_SHEET_MODULES.map((m) => (
            <option key={m.key} value={m.key}>{m.label}</option>
          ))}
        </select>
      </div>

      {isEotSheet && (
        <section className="rate-cost-summary" aria-label="EOT Cost Summary">
          <h4>Cost Summary · {selectedModule}</h4>
          {showEotHoist && eotSummary ? (
            <dl>
              <div><dt>Crane cost per unit</dt><dd>{inrRate.format(eotSummary.rawCraneCost)}</dd></div>
              <div><dt>Crane selling price per unit</dt><dd>{inrRate.format(eotSummary.craneUnitSellingPrice)}</dd></div>
              <div><dt>Project total without margin</dt><dd>{inrRate.format(eotSummary.projectCostBeforeMargin)}</dd></div>
              <div><dt>Margin added ({eotSummary.marginPct}%)</dt><dd>{inrRate.format(eotSummary.marginAmount)}</dd></div>
              <div><dt>Project total with margin</dt><dd>{inrRate.format(eotSummary.projectCostWithMargin)}</dd></div>
            </dl>
          ) : (
            <p>{showEotHoist
              ? 'Enter capacity, span, lift, quantity and hoist make to see the estimate.'
              : 'Select ' + selectedModule + ' in the quotation to see its cost summary.'}</p>
          )}
        </section>
      )}

      {selectedModule === 'KBK_LCS' ? <KbkStandardRates rfq={rfqInputs} savedInputs={kbkCosting?.inputs} /> : <>
      {hoistEntriesData && (() => {
        const { isWire, cap, hol, qty, make, capText, entries, panelRate, pendantRate, totalEst } = hoistEntriesData;
        const fmt = (n) => inrRate.format(n || 0);
        return (
          <div style={{ background: 'rgba(15, 23, 42, 0.04)', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '8px', padding: '10px 12px', marginBottom: '12px', fontSize: '12px' }}>
            <div style={{ fontWeight: 700, color: '#1e3a8a', marginBottom: '6px' }}>
              {isWire ? 'Wire Rope Hoist' : 'Chain Hoist'} Costing ({entries.length > 1 ? `${entries.length} Models Selected | ${make}` : `${capText} | ${hol}m HOL | ${make}`})
            </div>
            {!isWire && make === 'Malgudi' && (
              <div style={{ marginBottom: '6px' }}>
                <select className="select-field" style={{ fontSize: '11.5px', padding: '5px 8px', width: '100%' }} value={malgudiBrand} onChange={(e) => { setManualMountingOverride(true); setMalgudiBrand(e.target.value); }}>
                  <option value="all">Brand / Series: All Malgudi (TEJ &amp; Loadmate)</option>
                  <option value="tej">TEJ (TCH Series)</option>
                  <option value="loadmate">Loadmate (EURO / SE Series)</option>
                </select>
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 85px', gap: '6px', marginBottom: '8px', alignItems: 'center' }}>
              {!isWire ? (
              <select className="select-field" style={{ fontSize: '11.5px', padding: '5px 8px' }} value={hoistMounting} onChange={(e) => { setManualMountingOverride(true); setHoistMounting(e.target.value); }}>
                <option value="hook">Just Hoist (Hook Mounted)</option>
                {make === 'Carlstahl' && cap <= 0.5 && <option value="lcs_s2">LCS Single Hole (2-Way Pendant)</option>}
                {make === 'Carlstahl' && cap <= 0.5 && <option value="lcs_s4">LCS Single Hole (4-Way Pendant)</option>}
                {make === 'Carlstahl' && cap <= 0.5 && <option value="lcs_s6">LCS Single Hole (6-Way Pendant)</option>}
                {make === 'Carlstahl' && <option value="lcs_d2">LCS Double Hole (2-Way Pendant)</option>}
                {make === 'Carlstahl' && <option value="lcs_d4">LCS Double Hole (4-Way Pendant)</option>}
                {make === 'Carlstahl' && <option value="lcs_d6">LCS Double Hole (6-Way Pendant)</option>}
                {make === 'Malgudi' && malgudiBrand !== 'tej' && <option value="push">Push-Pull Trolley (Loadmate)</option>}
                <option value="geared">Geared / Manual Trolley</option>
                <option value="electric">{make === 'Carlstahl' ? 'Motorized / Power Trolley (4-Way)' : 'Motorized / Electric Trolley'}</option>
                {make === 'Carlstahl' && <option value="electric6">Motorized / Power Trolley (6-Way)</option>}
              </select>
              ) : (
                <span style={{ fontSize: '11.5px', color: '#475569', fontWeight: 600 }}>In-built Motorized Trolley (Markup %)</span>
              )}
              <input
                type="number"
                className="input-field"
                style={{ fontSize: '11.5px', padding: '5px 8px' }}
                value={hoistMarkupPct}
                onChange={(e) => setHoistMarkupPct(e.target.value)}
                title="Markup %"
                placeholder="Markup %"
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', rowGap: '6px', columnGap: '8px' }}>
              {entries.map((entry, idx) => (
                <React.Fragment key={`${entry.id}-${idx}`}>
                  <div>
                    <span>{entries.length > 1 ? `${idx + 1}. ` : ''}{entry.title} × {entry.qty}</span>
                    {entry.mounting && entries.length > 1 && (
                      <div style={{ fontSize: '10.5px', color: '#64748b' }}>{entry.capText} | {entry.hol}m HOL | {entry.mounting}</div>
                    )}
                    {entry.perMtr > 0 && (
                      <div style={{ fontSize: '11px', color: '#475569' }}>
                        Base ({entry.baseLift}m): {fmt(entry.baseRate)} + Extra ({Math.max(0, entry.hol - entry.baseLift)}m × {fmt(entry.perMtr)}/m)
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong>{fmt(entry.unitRate * entry.qty)}</strong>
                    {entry.perMtr > 0 && (
                      <div style={{ fontSize: '11px', color: '#475569' }}>{fmt(entry.baseUnitRate)}</div>
                    )}
                  </div>
                </React.Fragment>
              ))}
              {isWire && (
                <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '11px', marginTop: '2px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={includeWirePendant} onChange={(e) => setIncludeWirePendant(e.target.checked)} /> Separate Pendant
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={includeWirePanel} onChange={(e) => setIncludeWirePanel(e.target.checked)} /> Separate Control Panel
                  </label>
                </div>
              )}
              {isWire && pendantRate > 0 && (
                <>
                  <span>Pendant Push Button × {qty}</span>
                  <span>{fmt(pendantRate * qty)}</span>
                </>
              )}
              {isWire && panelRate > 0 && (
                <>
                  <span>Control Panel × {qty}</span>
                  <span>{fmt(panelRate * qty)}</span>
                </>
              )}
              <span style={{ borderTop: '1px solid #cbd5e1', paddingTop: '5px', marginTop: '3px', fontWeight: 800, color: '#0f172a' }}>
                Estimated Hoist Total
              </span>
              <strong style={{ borderTop: '1px solid #cbd5e1', paddingTop: '5px', marginTop: '3px', fontSize: '13.5px', color: '#15803d' }}>
                {fmt(totalEst)}
              </strong>
            </div>
          </div>
        );
      })()}
      {/* Inflation Adjustment Bar */}
      <div className="inflation-box">
        <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--link-ink)', marginBottom: '6px' }}>
          INFLATION / ESCALATION ADJUSTER (Current: {currentSheet.inflationPct || 0}%)
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            type="number"
            className="input-field"
            style={{ width: '90px', padding: '7px 10px' }}
            value={inflationInput}
            onChange={(e) => setInflationInput(e.target.value)}
            disabled={!isAdmin}
            title="Inflation %"
          />
          <button
            type="button"
            className="btn-secondary"
            style={{ flex: 1, padding: '8px 10px', fontSize: '12px' }}
            disabled={!isAdmin}
            onClick={handleApplyInflation}
          >
            📈 Apply {Number(inflationInput) >= 0 ? `+${inflationInput}` : inflationInput}%
          </button>
        </div>
      </div>

      {showEotHoist && (
        <fieldset className="rate-cost-summary rate-girder-plates">
          <legend>Girder plates (mm)</legend>
          {girderPlates ? (
            <>
              <p>{girderPlates.reference
                ? 'Reference: ' + girderPlates.reference.cap + 'T · span up to ' + girderPlates.reference.spanUpTo + 'm'
                : 'No matching reference. Enter all six dimensions to use your own plates.'}</p>
              <div className="rate-girder-grid">
                {[
                  ['Top plate', 'topWidth', 'Width', 'topThickness'],
                  ['Bottom plate', 'bottomWidth', 'Width', 'bottomThickness'],
                  ['Web plate', 'webHeight', 'Height', 'webThickness']
                ].map(([label, dimension, dimensionLabel, thickness]) => (
                  <div className="rate-girder-row" key={dimension}>
                    <strong>{label}</strong>
                    {[[dimension, dimensionLabel], [thickness, 'Thickness']].map(([key, name]) => (
                      <label key={key}>
                        {name}
                        <input className="rate-cell-input" type="number" min="0.1" step="any"
                          aria-label={label + ' ' + name.toLowerCase() + ' (mm)'}
                          placeholder={String(girderPlates.base[key] ?? '')}
                          value={eotPlateOverrides[key] ?? girderPlates.base[key] ?? ''}
                          onChange={(event) => onEotPlateOverridesChange({ ...eotPlateOverrides, [key]: event.target.value })} />
                      </label>
                    ))}
                  </div>
                ))}
              </div>
              {Object.keys(eotPlateOverrides).length > 0 && (
                <button type="button" className="btn-secondary" onClick={() => onEotPlateOverridesChange({})}>
                  Reset plate dimensions
                </button>
              )}
            </>
          ) : <p>Select capacity and span to edit the plate dimensions.</p>}
        </fieldset>
      )}

      {/* Editable Raw Cost Table */}
      {showEotHoist && includedComponents && (
        <div className="scope-hint">
          <strong>Quotation scope</strong>
          <span>Tick items to include in the estimate. Save Draft keeps these choices for this quotation.</span>
          <label>VFD control panel · one per crane
            <select className="input-field" aria-label="VFD control panel" value={panelChoice}
              onChange={event => onPanelChange(event.target.value)}>
              {panelChoice === 'none' && <option value="none">Excluded in saved draft</option>}
              <option value="auto">Auto · {isDoubleGirder || eotCapacity >= 7.5 ? 'Heavy' : 'Standard'}</option>
              {panelRows.map(row => <option key={row.id} value={row.id}>
                {row.id === 'vfdPanelSg' ? 'Standard' : 'Heavy'} · {inrRate.format(row.rate)}
              </option>)}
            </select>
          </label>
          {manualSchedule && <strong>Manual schedule retained. Calculate Price replaces single-offer rows. Review imported bay prices separately.</strong>}
        </div>
      )}
      <div className="rate-table-wrap">
        <table className="rate-table">
          <thead>
            <tr>
              <th>Component / Head</th>
              <th>Unit</th>
              <th style={{ textAlign: 'right' }}>Rate (₹)</th>
            </tr>
          </thead>
          <tbody>
            {showEotHoist && (
              <tr>
                <td>
                  <strong>Hoist</strong>
                  {eotHoist ? (
                    <>
                      <div>Model {eotHoist.model || 'unlisted'}</div>
                      <small>Rate basis: {eotHoist.rateCapacity}T · {eotHoist.rateLift}m HOL</small>
                    </>
                  ) : <div>Select capacity, lift and hoist make</div>}
                </td>
                <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>₹/nos</td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }} title="Hoist rate before crane markup">
                  {eotHoist ? <strong>{inrRate.format(eotHoist.unitPrice)}</strong> : '—'}
                </td>
              </tr>
            )}
            {currentSheet.rows
              .filter(row => !panelPicker || !panelRows.includes(row) || row.id === selectedPanel)
              .filter((row) => (selectedModule !== 'CHAIN_HOIST' || (row.id !== 'cTrack' && row.id !== 'hoistPanel'))
                && (selectedModule !== 'WIRE_ROPE_HOIST' || (row.id !== 'trolleyDrive' && row.id !== 'cTrack')))
              .flatMap((row) => {
                if (hoistEntriesData && row.id === 'hoistBase') {
                  return hoistEntriesData.entries.map((entry, idx) => (
                    <tr key={`${row.id}-${idx}`}>
                      <td>{`${entry.title} (${entry.capText}, ${entry.hol}m HOL)`}{entry.qty > 1 ? ` × ${entry.qty}` : ''}</td>
                      <td style={{ color: 'var(--muted-ink)', fontSize: '11px' }}>{row.unit}</td>
                      <td style={{ textAlign: 'right' }}>
                        <input
                          type="number"
                          className="rate-cell-input"
                          value={entry.unitRate}
                          disabled
                          onChange={() => {}}
                        />
                      </td>
                    </tr>
                  ));
                }
                const displayName = row.name;
                const displayRate = row.rate;
                return [(
                <tr key={row.id}>
                  <td>{panelPicker && row.id === selectedPanel ? (
                    <strong>{displayName} · 1 per crane</strong>
                  ) : showEotHoist && includedComponents && Object.hasOwn(includedComponents, row.id) ? (
                    <label className="rate-scope">
                      <input type="checkbox" checked={includedComponents[row.id]}
                        onChange={event => onComponentChange(row.id, event.target.checked)} />
                      {displayName}
                    </label>
                  ) : displayName}</td>
                  <td style={{ color: 'var(--muted-ink)', fontSize: '11px' }}>{row.unit}</td>
                  <td style={{ textAlign: 'right' }}>
                    <input
                      type="number"
                      className="rate-cell-input"
                      value={displayRate}
                      disabled={!isAdmin}
                      onChange={(e) => handleRowRateChange(row.id, e.target.value)}
                    />
                  </td>
                </tr>
                )];
              })}
          </tbody>
        </table>
      </div>

      {saveNote && (
        <div className="alert-box alert-info" style={{ padding: '8px 10px', fontSize: '12px', marginTop: '10px', marginBottom: '10px' }}>
          {saveNote}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
        {!isEotSheet && (
          <button
            type="button"
            className="submit-btn"
            style={{ padding: '9px 12px', fontSize: '12.5px' }}
            onClick={() => onApplyNonEotSheet(selectedModule, currentSheet, hoistEntriesData?.entries || null)}
          >
            ⚡ Apply {selectedModule.replace('_', ' ')} Rates to Quote
          </button>
        )}
        {isAdmin && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ flex: 1, fontSize: '12px' }}
              disabled={isSaving}
              onClick={handleSaveToServer}
            >
              {isSaving ? 'Saving...' : '💾 Save Sheet'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: '12px' }}
              onClick={handleResetDefaults}
            >
              ↺ Reset
            </button>
          </div>
        )}
      </div>
      </>}
    </aside>
  );
}
