import React, { useState, useEffect, useMemo } from 'react';
import {
  DEFAULT_MASTER_RATES,
  DEFAULT_KBK_RATES,
  GANTRY_ISMB_MASTER,
  BUSBAR_MASTER,
  RAIL_MASTER,
  WHEEL_BLOCK_TABLE,
  UNISON_HOIST_SPECS_MASTER,
  computeEotCostingMaster,
  computeKbkCostingSheet
} from '../data/eotCostingMaster';
import { parseCapacityTon } from '../data/craneTemplates';

const formatINR = (num) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(num) || 0);

export default function CostingEngine({ onPushToQuotation }) {
  const hubApi = `http://${window.location.hostname}:3000/api`;

  const [productFamily, setProductFamily] = useState('EOT'); // 'EOT' | 'KBK'
  const [workMode, setWorkMode] = useState('direct'); // 'direct' | 'rfq'
  const [workingRef, setWorkingRef] = useState(() => `WRK-${Math.floor(100 + Math.random() * 900)}`);
  const [savedWorkings, setSavedWorkings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('erp_saved_workings') || '[]');
    } catch {
      return [];
    }
  });
  const [kbkRates, setKbkRates] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('erp_kbk_master_rates') || 'null');
      return saved ? { ...DEFAULT_KBK_RATES, ...saved } : DEFAULT_KBK_RATES;
    } catch {
      return DEFAULT_KBK_RATES;
    }
  });
  const [kbkBays, setKbkBays] = useState([
    {
      areaName: 'Bay 1 (Plant Area)',
      capacityTon: 1,
      span: 6,
      liftHeight: 3,
      bayLength: 18,
      qty: 1,
      hoistMake: 'Malgudi',
      withStructure: true,
      includeIc: true,
      includeTransport: true,
      kbkMarkupMode: 'pct',
      profitMarginPct: 35,
      kbkDiscountPct: 0,
      structureMarkupMode: 'pct',
      structureMarginPct: 35,
      structureDiscountPct: 0,
      kbkPriceOverride: '',
      supportQtyOverride: '',
      supportRateOverride: '',
      icOverride: '',
      transportOverride: ''
    }
  ]);
  const [leads, setLeads] = useState([]);
  const [srInput, setSrInput] = useState('');
  const [selectedLeadIdx, setSelectedLeadIdx] = useState('');
  const [linkedLeadMeta, setLinkedLeadMeta] = useState(null);
  const [viewTab, setViewTab] = useState('summary'); // 'summary' | 'workings' | 'tech' | 'rates'
  const [statusMsg, setStatusMsg] = useState('');

  const [rates, setRates] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('erp_eot_master_rates') || 'null');
      return saved ? { ...DEFAULT_MASTER_RATES, ...saved } : DEFAULT_MASTER_RATES;
    } catch {
      return DEFAULT_MASTER_RATES;
    }
  });

  const [inputs, setInputs] = useState({
    customerName: 'Sample Customer',
    craneType: 'SG EOT',
    capacity: 3,
    span: 10,
    hol: 7,
    runwayLength: 40,
    noOfCranes: 1,
    hoistMake: 'Malgudi',
    wheelBlockMake: 'Malgudi',
    wheelBlockSize: 'Auto',
    gantryIsmb: 'ISMB 300',
    railSize: '40 x 30',
    busbarMake: 'Silver Line',
    columnSpacing: 6,
    supplyGantry: true,
    supplyRail: true,
    supplyBusbar: true,
    includeIc: true,
    platformQty: 1,
    loadCellQty: 0,
    rrcQty: 0,
    antiCollisionQty: 0,
    hoistPriceOverride: '',
    overrideFlangeW: '',
    overrideTopThk: '',
    overrideBotThk: '',
    overrideWebH: '',
    overrideWebThk: ''
  });

  useEffect(() => {
    fetch(`${hubApi}/leads?limit=5000`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data?.length) setLeads(json.data);
      })
      .catch(() => {});
  }, [hubApi]);

  const setField = (key, val) => setInputs((prev) => ({ ...prev, [key]: val }));

  const applyRfqLead = (lead) => {
    if (!lead) return;
    const srVal = String(lead['Sr'] ?? lead['Sr No'] ?? lead['SR NO'] ?? '').trim();
    const specText = String(lead['Capacity / Specs'] || lead['Remarks'] || '');
    const prodRaw = String(lead['Product Type'] || '').toLowerCase();
    const isDG = prodRaw.includes('dg') || prodRaw.includes('double');
    const cap = parseCapacityTon(specText, isDG ? 10 : 3);
    const spanM = specText.match(/Span[:\s]*([\d.]+)/i);
    const holM = specText.match(/(?:HOL|Height|Lift)[:\s]*([\d.]+)/i);
    const bayM = specText.match(/(?:Travel|Bay|Runway)[:\s]*([\d.]+)/i);
    const qtyM = specText.match(/Qty[:\s]*([\d]+)/i);
    const makeGuess = /carlstahl|craftsman/i.test(specText) ? 'Carlstahl' : 'Malgudi';

    setLinkedLeadMeta({
      leadRef: srVal ? `LEAD-${srVal}` : '',
      customerName: lead['Company Name'] || lead['Company'] || '',
      contactPerson: lead['Contact Person'] || '',
      location: lead['Location'] || '',
      state: lead['State'] || lead['States'] || 'Maharashtra',
      phone: lead['Phone'] || '',
      email: lead['Email'] || '',
      leadOwner: lead['Lead Owner'] || '',
      rfqDate: lead['Date'] ? String(lead['Date']).slice(0, 10) : ''
    });

    setInputs((prev) => ({
      ...prev,
      customerName: lead['Company Name'] || lead['Company'] || prev.customerName,
      craneType: isDG ? 'DG EOT' : 'SG EOT',
      capacity: cap,
      span: spanM ? Number(spanM[1]) : prev.span,
      hol: holM ? Number(holM[1]) : prev.hol,
      runwayLength: bayM ? Number(bayM[1]) : prev.runwayLength,
      noOfCranes: qtyM ? Number(qtyM[1]) : 1,
      hoistMake: makeGuess,
      wheelBlockMake: makeGuess
    }));
    if (prodRaw.includes('kbk') || prodRaw.includes('lcs')) {
      setProductFamily('KBK');
      setKbkBays((prev) => {
        const next = [...prev];
        next[0] = {
          ...next[0],
          areaName: lead['Location'] ? `${lead['Company Name'] || 'Plant'} (${lead['Location']})` : next[0].areaName,
          capacityTon: cap,
          span: spanM ? Number(spanM[1]) : next[0].span,
          liftHeight: holM ? Number(holM[1]) : next[0].liftHeight,
          bayLength: bayM ? Number(bayM[1]) : next[0].bayLength,
          qty: qtyM ? Number(qtyM[1]) : 1,
          withStructure: !/without\s*structure/i.test(specText)
        };
        return next;
      });
    }
    if (srVal) setWorkingRef(`WRK-${srVal}`);
    setStatusMsg(`✅ Loaded RFQ #${srVal} (${lead['Company Name'] || lead['Company']}) — fill any missing parameters below.`);
  };

  const handleFetchSr = () => {
    const q = srInput.trim().toLowerCase();
    if (!q) return;
    let idx = leads.findIndex((l) => String(l['Sr'] ?? l['Sr No'] ?? l['SR NO'] ?? '').trim().toLowerCase() === q);
    if (idx === -1) {
      idx = leads.findIndex((l) => String(l['Company Name'] || l['Company'] || '').toLowerCase().includes(q));
    }
    if (idx !== -1) {
      setSelectedLeadIdx(String(idx));
      applyRfqLead(leads[idx]);
    } else {
      setStatusMsg(`No lead found for "${srInput}" in BI Hub (${leads.length} leads loaded).`);
    }
  };

  const calc = useMemo(() => computeEotCostingMaster(inputs, rates), [inputs, rates]);
  const kbkCalc = useMemo(() => computeKbkCostingSheet(kbkBays, kbkRates), [kbkBays, kbkRates]);

  const handleSaveWorking = () => {
    const ref = workingRef.trim() || `WRK-${Date.now()}`;
    const record = {
      workingRef: ref,
      savedAt: new Date().toISOString().slice(0, 10),
      productFamily,
      workMode,
      customerName: inputs.customerName,
      linkedLeadMeta,
      inputs,
      kbkBays
    };
    const filtered = savedWorkings.filter((w) => w.workingRef !== ref);
    const updated = [record, ...filtered];
    setSavedWorkings(updated);
    localStorage.setItem('erp_saved_workings', JSON.stringify(updated));
    setStatusMsg(`💾 Saved working "${ref}" (${productFamily}) — you can recall it anytime to add to a quotation.`);
  };

  const handleLoadWorking = (ref) => {
    const found = savedWorkings.find((w) => w.workingRef === ref);
    if (!found) return;
    setWorkingRef(found.workingRef);
    setProductFamily(found.productFamily || 'EOT');
    setWorkMode(found.workMode || 'direct');
    setLinkedLeadMeta(found.linkedLeadMeta || null);
    if (found.inputs) setInputs(found.inputs);
    if (Array.isArray(found.kbkBays)) setKbkBays(found.kbkBays);
    setStatusMsg(`📂 Loaded saved working "${found.workingRef}" (${found.customerName}).`);
  };

  const pushKbkToQuotation = () => {
    const firstBay = kbkBays[0] || {};
    onPushToQuotation({
      mode: workMode,
      workingRef,
      customerName: inputs.customerName,
      leadMeta: workMode === 'rfq' ? linkedLeadMeta : null,
      productType: 'KBK / LCS Crane',
      capacity: Number(firstBay.capacityTon) || 1,
      span: Number(firstBay.span) || 6,
      hol: Number(firstBay.liftHeight) || 3,
      bayLength: Number(firstBay.bayLength) || 18,
      qty: Number(firstBay.qty) || 1,
      hoistMake: firstBay.hoistMake || 'Malgudi',
      priceMode: 'multi',
      areaSections: kbkCalc.bays.map((b) => ({ areaName: b.areaName, rows: b.rows })),
      specs: kbkCalc.techSpecs,
      subject: `Offer for supply of KBK / LCS Rail System${Number(firstBay.capacityTon) > 0 ? ` of ${firstBay.capacityTon}T Capacity` : ''}`
    });
  };

  const updateRate = (key, val) => {
    const next = { ...rates, [key]: Number(val) || 0 };
    setRates(next);
    localStorage.setItem('erp_eot_master_rates', JSON.stringify(next));
  };

  const updateNestedRate = (group, field, val) => {
    const next = { ...rates, [group]: { ...rates[group], [field]: Number(val) || 0 } };
    setRates(next);
    localStorage.setItem('erp_eot_master_rates', JSON.stringify(next));
  };

  const pushOffer = (optionKey) => {
    const isOptB = optionKey === 'B';
    const items = isOptB ? calc.optionB.items : calc.optionA.items;
    const productType = inputs.craneType === 'DG EOT' ? 'Double Girder EOT (DGEOT)' : 'Single Girder EOT (SGEOT)';
    onPushToQuotation({
      mode: workMode,
      workingRef,
      customerName: inputs.customerName,
      leadMeta: workMode === 'rfq' ? linkedLeadMeta : null,
      productType,
      capacity: inputs.capacity,
      span: inputs.span,
      hol: calc.hoist.appliedHol,
      bayLength: inputs.runwayLength,
      qty: inputs.noOfCranes,
      hoistMake: inputs.hoistMake,
      priceMode: 'single',
      specs: calc.technicalSummary,
      items,
      subject: `Offer for supply of ${inputs.craneType} Crane of ${inputs.capacity}T Capacity${isOptB ? ' (Hoist in Customer Scope)' : ''}`
    });
  };

  return (
    <div className="quote-module">
      {/* Top Mode & Action Bar */}
      <div className="info-card" style={{ marginBottom: '14px' }}>
        <div className="card-head-row" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 style={{ margin: 0 }}>🧮 Malgudi Costing &amp; Working Engine (EOT &amp; KBK)</h3>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px' }}>
              Work out Direct Costing (without RFQ) or fetch an RFQ from BI Hub, save by Reference No., and push directly to Quotation Generator.
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="quote-mode-toggle">
              <button
                type="button"
                className={`mode-pill ${productFamily === 'EOT' ? 'active' : ''}`}
                onClick={() => setProductFamily('EOT')}
              >
                🏗️ SG / DG EOT
              </button>
              <button
                type="button"
                className={`mode-pill ${productFamily === 'KBK' ? 'active' : ''}`}
                onClick={() => setProductFamily('KBK')}
              >
                🚝 KBK / LCS Rail
              </button>
            </div>
            <div className="quote-mode-toggle">
              <button
                type="button"
                className={`mode-pill ${workMode === 'direct' ? 'active' : ''}`}
                onClick={() => {
                  setWorkMode('direct');
                  setLinkedLeadMeta(null);
                }}
              >
                ⚡ Direct Costing (No RFQ)
              </button>
              <button
                type="button"
                className={`mode-pill ${workMode === 'rfq' ? 'active' : ''}`}
                onClick={() => setWorkMode('rfq')}
              >
                📥 RFQ Working (From BI Hub)
              </button>
            </div>
          </div>
        </div>

        {/* Working Reference No. Save & Recall Bar */}
        <div className="form-row-3" style={{ marginTop: '12px', marginBottom: 0 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Working Reference No.</label>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                className="input-field"
                style={{ fontWeight: 700, color: '#1d4ed8' }}
                value={workingRef}
                onChange={(e) => setWorkingRef(e.target.value)}
              />
              <button type="button" className="btn-secondary" style={{ whiteSpace: 'nowrap' }} onClick={handleSaveWorking}>
                💾 Save Working
              </button>
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Customer / Project Name</label>
            <input
              className="input-field"
              value={inputs.customerName}
              onChange={(e) => setField('customerName', e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Recall Saved Working ({savedWorkings.length})</label>
            <select
              className="select-field"
              value=""
              onChange={(e) => handleLoadWorking(e.target.value)}
            >
              <option value="">-- Choose Saved Working Ref --</option>
              {savedWorkings.map((w) => (
                <option key={w.workingRef} value={w.workingRef}>
                  {w.workingRef} | {w.customerName} ({w.productFamily})
                </option>
              ))}
            </select>
          </div>
        </div>

        {workMode === 'rfq' && (
          <div className="sr-fetch-bar" style={{ marginTop: '12px', marginBottom: 0 }}>
            <div className="form-row-2" style={{ width: '100%', marginBottom: 0 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Fetch RFQ by SR No. or Company Name</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    className="input-field"
                    value={srInput}
                    onChange={(e) => setSrInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleFetchSr();
                      }
                    }}
                    placeholder="e.g. 2928 or SIDHIGIRI..."
                  />
                  <button type="button" className="submit-btn" style={{ width: 'auto', padding: '8px 16px' }} onClick={handleFetchSr}>
                    🔍 Fetch
                  </button>
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Or Select BI Hub Lead ({leads.length} loaded)</label>
                <select
                  className="select-field"
                  value={selectedLeadIdx}
                  onChange={(e) => {
                    setSelectedLeadIdx(e.target.value);
                    if (e.target.value !== '') applyRfqLead(leads[Number(e.target.value)]);
                  }}
                >
                  <option value="">-- Choose Lead --</option>
                  {leads.slice(0, 150).map((l, idx) => (
                    <option key={idx} value={idx}>
                      #{l['Sr'] ?? l['Sr No'] ?? idx + 1} | {l['Company Name'] || l['Company']} — {l['Product Type']}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {statusMsg && (
          <div className="alert-box alert-info" style={{ marginTop: '10px', marginBottom: 0 }}>
            <span>{statusMsg}</span>
          </div>
        )}
      </div>

      {/* Main Split: EOT or KBK */}
      {productFamily === 'EOT' ? (
      <div className="costing-engine-grid">
        {/* Left: Project Inputs (Yellow Cells) */}
        <div className="info-card">
          <h3>1. EOT Project Inputs</h3>
          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Crane Type</label>
              <select className="select-field" value={inputs.craneType} onChange={(e) => setField('craneType', e.target.value)}>
                <option value="SG EOT">SG EOT (Single Girder)</option>
                <option value="DG EOT">DG EOT (Double Girder)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">
                Capacity (Tons){Number(inputs.capacity) > 0 ? ` — ${Math.round(Number(inputs.capacity) * 1000)} Kg` : ''}
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                className="input-field"
                value={inputs.capacity}
                onChange={(e) => setField('capacity', e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="e.g. 0.25, 0.5, 3, 10"
              />
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label">Span (m)</label>
              <input type="number" step="0.5" className="input-field" value={inputs.span} onChange={(e) => setField('span', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Req. HOL (m)</label>
              <input type="number" step="0.5" className="input-field" value={inputs.hol} onChange={(e) => setField('hol', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Runway (m)</label>
              <input type="number" className="input-field" value={inputs.runwayLength} onChange={(e) => setField('runwayLength', e.target.value)} />
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label">No. of Cranes</label>
              <input type="number" min="1" className="input-field" value={inputs.noOfCranes} onChange={(e) => setField('noOfCranes', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Hoist Make</label>
              <select className="select-field" value={inputs.hoistMake} onChange={(e) => setField('hoistMake', e.target.value)}>
                <option value="Malgudi">Malgudi</option>
                <option value="Carlstahl">Carlstahl</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Wheel Block Make</label>
              <select className="select-field" value={inputs.wheelBlockMake} onChange={(e) => setField('wheelBlockMake', e.target.value)}>
                <option value="Malgudi">Malgudi</option>
                <option value="Carlstahl">Carlstahl</option>
              </select>
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label">Wheel Block Size</label>
              <select className="select-field" value={inputs.wheelBlockSize} onChange={(e) => setField('wheelBlockSize', e.target.value)}>
                <option value="Auto">Auto ({calc.wheelBlock.size})</option>
                {WHEEL_BLOCK_TABLE.map((w) => (
                  <option key={w.size} value={w.size}>{w.size}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Gantry ISMB</label>
              <select className="select-field" value={inputs.gantryIsmb} onChange={(e) => setField('gantryIsmb', e.target.value)}>
                {Object.keys(GANTRY_ISMB_MASTER).map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Rail Size (mm)</label>
              <select className="select-field" value={inputs.railSize} onChange={(e) => setField('railSize', e.target.value)}>
                {Object.keys(RAIL_MASTER).map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label">Bus Bar Make</label>
              <select className="select-field" value={inputs.busbarMake} onChange={(e) => setField('busbarMake', e.target.value)}>
                {Object.keys(BUSBAR_MASTER).map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Col. Spacing (m)</label>
              <input type="number" className="input-field" value={inputs.columnSpacing} onChange={(e) => setField('columnSpacing', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Profit Margin (%)</label>
              <input type="number" className="input-field" value={rates.profitMarginPct} onChange={(e) => updateRate('profitMarginPct', e.target.value)} />
            </div>
          </div>

          <div className="calc-checks" style={{ marginBottom: '10px' }}>
            <label><input type="checkbox" checked={inputs.supplyGantry} onChange={(e) => setField('supplyGantry', e.target.checked)} /> Supply Gantry</label>
            <label><input type="checkbox" checked={inputs.supplyRail} onChange={(e) => setField('supplyRail', e.target.checked)} /> Supply Rail</label>
            <label><input type="checkbox" checked={inputs.supplyBusbar} onChange={(e) => setField('supplyBusbar', e.target.checked)} /> Supply Busbar</label>
            <label><input type="checkbox" checked={inputs.includeIc} onChange={(e) => setField('includeIc', e.target.checked)} /> I&amp;C in Scope</label>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label">Load Cell Qty</label>
              <input type="number" min="0" className="input-field" value={inputs.loadCellQty} onChange={(e) => setField('loadCellQty', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">RRC Qty</label>
              <input type="number" min="0" className="input-field" value={inputs.rrcQty} onChange={(e) => setField('rrcQty', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Anti-Collision Qty</label>
              <input type="number" min="0" className="input-field" value={inputs.antiCollisionQty} onChange={(e) => setField('antiCollisionQty', e.target.value)} />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Hoist Price Override (₹ — leave blank for auto: {formatINR(calc.hoist.listPrice)})</label>
            <input
              type="number"
              className="input-field"
              value={inputs.hoistPriceOverride}
              onChange={(e) => setField('hoistPriceOverride', e.target.value)}
              placeholder="Auto from Hoist Data table..."
            />
          </div>
        </div>

        {/* Right: Live Results, Option A / Option B, Technical Details & Workings */}
        <div className="info-card">
          <div className="card-head-row" style={{ flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
            <div className="sub-nav-tabs">
              <button type="button" className={`tab-btn ${viewTab === 'summary' ? 'active' : ''}`} onClick={() => setViewTab('summary')}>
                💰 Offer A &amp; B
              </button>
              <button type="button" className={`tab-btn ${viewTab === 'workings' ? 'active' : ''}`} onClick={() => setViewTab('workings')}>
                ⚙️ Weights &amp; Build-up
              </button>
              <button type="button" className={`tab-btn ${viewTab === 'tech' ? 'active' : ''}`} onClick={() => setViewTab('tech')}>
                📋 Technical Summary (24)
              </button>
              <button type="button" className={`tab-btn ${viewTab === 'rates' ? 'active' : ''}`} onClick={() => setViewTab('rates')}>
                🔧 Rates (Blue Cells)
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="submit-btn" style={{ width: 'auto', padding: '8px 14px', fontSize: '12.5px' }} onClick={() => pushOffer('A')}>
                🚀 Push Option A to Quotation
              </button>
              <button type="button" className="btn-secondary" style={{ fontSize: '12.5px' }} onClick={() => pushOffer('B')}>
                🚀 Push Option B (No Hoist)
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="costing-kpi-strip">
            <div className="costing-kpi">
              <span>Hoist ({calc.hoist.model})</span>
              <strong>{formatINR(calc.hoist.hoistPriceUsed)}</strong>
              <small>Std HOL: {calc.hoist.appliedHol}m | Wt: {calc.hoist.hoistWeightKg}kg</small>
            </div>
            <div className="costing-kpi">
              <span>Crane Company Cost</span>
              <strong>{formatINR(calc.summary.companyCost)}</strong>
              <small>Struct: {(calc.summary.structureWeightKg / 1000).toFixed(2)}T | Total: {calc.summary.totalCraneWeightTon}T</small>
            </div>
            <div className="costing-kpi">
              <span>Crane Selling ({calc.summary.profitMarginPct}%)</span>
              <strong style={{ color: '#10b981' }}>{formatINR(calc.summary.craneSellingPrice)}</strong>
              <small>Excl. Hoist: {formatINR(calc.summary.craneSellingPriceExclHoist)} | Wheel Load: {calc.summary.wheelLoadTon}T</small>
            </div>
            <div className="costing-kpi">
              <span>Option A Project Total</span>
              <strong style={{ color: '#3b82f6' }}>{formatINR(calc.optionA.total)}</strong>
              <small>Option B: {formatINR(calc.optionB.total)} | Cols: {calc.summary.noOfColumns}</small>
            </div>
          </div>

          {viewTab === 'summary' && (
            <div style={{ marginTop: '12px' }}>
              <h4 style={{ margin: '0 0 8px' }}>PRICE – OPTION A : FULL SUPPLY (Hoist Included)</h4>
              <div className="table-scroll">
                <table className="quotes-table">
                  <thead>
                    <tr>
                      <th>Sr</th>
                      <th>Description</th>
                      <th>Qty</th>
                      <th>UOM</th>
                      <th style={{ textAlign: 'right' }}>Rate (₹)</th>
                      <th style={{ textAlign: 'right' }}>Total (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calc.optionA.items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td>{it.itemName}</td>
                        <td>{it.quantity}</td>
                        <td>{it.unit}</td>
                        <td style={{ textAlign: 'right' }}>{formatINR(it.unitPrice)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatINR(it.quantity * it.unitPrice)}</td>
                      </tr>
                    ))}
                    <tr style={{ fontWeight: 700 }}>
                      <td colSpan="5" style={{ textAlign: 'right' }}>TOTAL PROJECT COST – OPTION A</td>
                      <td style={{ textAlign: 'right', color: '#3b82f6' }}>{formatINR(calc.optionA.total)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h4 style={{ margin: '16px 0 8px' }}>PRICE – OPTION B : CRANE WITHOUT HOIST (Hoist in Customer Scope)</h4>
              <div className="table-scroll">
                <table className="quotes-table">
                  <thead>
                    <tr>
                      <th>Sr</th>
                      <th>Description</th>
                      <th>Qty</th>
                      <th>UOM</th>
                      <th style={{ textAlign: 'right' }}>Rate (₹)</th>
                      <th style={{ textAlign: 'right' }}>Total (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calc.optionB.items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td>{it.itemName}</td>
                        <td>{it.quantity}</td>
                        <td>{it.unit}</td>
                        <td style={{ textAlign: 'right' }}>{formatINR(it.unitPrice)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatINR(it.quantity * it.unitPrice)}</td>
                      </tr>
                    ))}
                    <tr style={{ fontWeight: 700 }}>
                      <td colSpan="5" style={{ textAlign: 'right' }}>TOTAL PROJECT COST – OPTION B</td>
                      <td style={{ textAlign: 'right', color: '#10b981' }}>{formatINR(calc.optionB.total)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {viewTab === 'workings' && (
            <div style={{ marginTop: '12px' }}>
              <h4 style={{ margin: '0 0 8px' }}>
                GIRDER SECTION: {calc.girder.flangeW} × {calc.girder.webH} mm (Top {calc.girder.topThk}mm / Bot {calc.girder.botThk}mm / Web {calc.girder.webThk}mm)
              </h4>
              <table className="quotes-table">
                <thead>
                  <tr>
                    <th>Cost / Weight Component</th>
                    <th>Weight (kg)</th>
                    <th style={{ textAlign: 'right' }}>Cost (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>Girder Fabrication (incl. {rates.scrapPct}% scrap @ ₹{calc.girder.ratePerKg}/kg)</td><td>{calc.girder.totalGirderWt.toFixed(2)}</td><td style={{ textAlign: 'right' }}>{formatINR(calc.girder.cost)}</td></tr>
                  <tr><td>Platform (incl. {rates.scrapPct}% scrap @ ₹{calc.platform.ratePerKg}/kg)</td><td>{calc.platform.weightKg.toFixed(2)}</td><td style={{ textAlign: 'right' }}>{formatINR(calc.platform.cost)}</td></tr>
                  <tr><td>End Carriage Fabrication + Plate Machining</td><td>{calc.endCarriage.totalWt.toFixed(2)}</td><td style={{ textAlign: 'right' }}>{formatINR(calc.endCarriage.cost + calc.endCarriage.machiningCost)}</td></tr>
                  <tr><td>Wheel Block Set ({calc.wheelBlock.size} — {calc.wheelBlock.modelCode})</td><td>-</td><td style={{ textAlign: 'right' }}>{formatINR(calc.wheelBlock.price)}</td></tr>
                  <tr><td>Hoist ({inputs.hoistMake} — {calc.hoist.model})</td><td>{calc.hoist.hoistWeightKg}</td><td style={{ textAlign: 'right' }}>{formatINR(calc.hoist.hoistPriceUsed)}</td></tr>
                  <tr><td>Electrical &amp; Accessories (VFD Panel, Cable, Festoon, Collectors, Options)</td><td>-</td><td style={{ textAlign: 'right' }}>{formatINR(calc.electrical.subtotalExclHoist)}</td></tr>
                  <tr style={{ fontWeight: 700 }}>
                    <td>TOTAL CRANE COMPANY COST</td>
                    <td>{calc.summary.structureWeightKg.toFixed(1)} kg struct</td>
                    <td style={{ textAlign: 'right' }}>{formatINR(calc.summary.companyCost)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {viewTab === 'tech' && (
            <div style={{ marginTop: '12px' }}>
              <h4 style={{ margin: '0 0 8px' }}>TECHNICAL SUMMARY ({inputs.craneType} — {inputs.capacity}T × {inputs.span}m)</h4>
              <div className="table-scroll">
                <table className="quotes-table">
                  <thead>
                    <tr>
                      <th>Sr</th>
                      <th>Description</th>
                      <th>Specification</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calc.technicalSummary.map((row, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td style={{ fontWeight: 600 }}>{row.key}</td>
                        <td>{row.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h4 style={{ margin: '16px 0 8px' }}>UNISON / MALGUDI SG &amp; DG EOT REFERENCE TABLE</h4>
              <div className="table-scroll">
                <table className="quotes-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Cap</th>
                      <th>Wire Rope</th>
                      <th>Hoist Speed</th>
                      <th>Hoist Motor</th>
                      <th>CT Motor</th>
                      <th>CT Wheel</th>
                    </tr>
                  </thead>
                  <tbody>
                    {UNISON_HOIST_SPECS_MASTER.map((u, idx) => (
                      <tr key={idx}>
                        <td>{u.type}</td>
                        <td>{u.cap}T</td>
                        <td>{u.rope}</td>
                        <td>{u.hoistSpeed}</td>
                        <td>{u.hoistMotor}</td>
                        <td>{u.ctMotor}</td>
                        <td>{u.ctWheel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {viewTab === 'rates' && (
            <div style={{ marginTop: '12px' }}>
              <div className="card-head-row" style={{ marginBottom: '10px' }}>
                <h4 style={{ margin: 0 }}>Editable Master Rates &amp; Hoist Escalation</h4>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setRates(DEFAULT_MASTER_RATES);
                    localStorage.setItem('erp_eot_master_rates', JSON.stringify(DEFAULT_MASTER_RATES));
                  }}
                >
                  ↺ Reset Defaults
                </button>
              </div>
              <div className="form-row-3">
                <div className="form-group">
                  <label className="form-label">Malgudi Hoist Escalation %</label>
                  <input type="number" className="input-field" value={rates.malgudiHoistEscalationPct} onChange={(e) => updateRate('malgudiHoistEscalationPct', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Carlstahl Escalation %</label>
                  <input type="number" className="input-field" value={rates.carlstahlHoistEscalationPct} onChange={(e) => updateRate('carlstahlHoistEscalationPct', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">VFD Panel Cost (₹)</label>
                  <input type="number" className="input-field" value={rates.panelCost} onChange={(e) => updateRate('panelCost', e.target.value)} />
                </div>
              </div>
              <div className="form-row-3">
                <div className="form-group">
                  <label className="form-label">SG Girder Material (₹/kg)</label>
                  <input type="number" className="input-field" value={rates.sgGirder.material} onChange={(e) => updateNestedRate('sgGirder', 'material', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">SG Girder Labour (₹/kg)</label>
                  <input type="number" className="input-field" value={rates.sgGirder.labour} onChange={(e) => updateNestedRate('sgGirder', 'labour', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">DG Girder Material (₹/kg)</label>
                  <input type="number" className="input-field" value={rates.dgGirder.material} onChange={(e) => updateNestedRate('dgGirder', 'material', e.target.value)} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      ) : (
        /* ── KBK / LCS RAIL SYSTEM COSTING GENERATOR ── */
        <div className="builder-grid">
          <div className="info-card">
            <div className="card-head-row" style={{ flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0 }}>🚝 KBK / LCS Rail System Costing Generator</h3>
                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  Configure Bays, Capacity (Tons or blank if N/A), Support Structure scope &amp; Transportation, then push to Quotation.
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    setKbkBays([
                      ...kbkBays,
                      {
                        areaName: `Bay ${kbkBays.length + 1}`,
                        capacityTon: 1,
                        span: 5.5,
                        liftHeight: 3,
                        bayLength: 20,
                        qty: 1,
                        hoistMake: 'Malgudi',
                        withStructure: true,
                        includeIc: true,
                        includeTransport: true,
                        kbkMarkupMode: 'pct',
                        profitMarginPct: 35,
                        kbkDiscountPct: 0,
                        structureMarkupMode: 'pct',
                        structureMarginPct: 35,
                        structureDiscountPct: 0,
                        kbkPriceOverride: '',
                        supportQtyOverride: '',
                        supportRateOverride: '',
                        icOverride: '',
                        transportOverride: ''
                      }
                    ])
                  }
                >
                  + Add Bay / Area
                </button>
                <button
                  type="button"
                  className="submit-btn"
                  style={{ width: 'auto', padding: '9px 18px' }}
                  onClick={pushKbkToQuotation}
                >
                  🚀 Push KBK Working to Quotation
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {kbkBays.map((bay, bIdx) => {
                const capKg = Math.round((Number(bay.capacityTon) || 0) * 1000);
                const updateBay = (field, val) => {
                  const next = [...kbkBays];
                  next[bIdx] = { ...next[bIdx], [field]: val };
                  setKbkBays(next);
                };
                return (
                  <div key={bIdx} className="area-editor-card">
                    <div className="card-head-row" style={{ marginBottom: '8px' }}>
                      <input
                        className="input-field"
                        style={{ fontWeight: 700, maxWidth: '340px' }}
                        value={bay.areaName}
                        onChange={(e) => updateBay('areaName', e.target.value)}
                        placeholder="Area / Plant Name (e.g. Khed Shivapur Plant 6)"
                      />
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <strong style={{ color: '#10b981' }}>
                          Bay Total: {formatINR(kbkCalc.bays[bIdx]?.totalCostPerBay || 0)}
                        </strong>
                        {kbkBays.length > 1 && (
                          <button
                            type="button"
                            className="btn-icon-del"
                            onClick={() => setKbkBays(kbkBays.filter((_, i) => i !== bIdx))}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="form-row-3" style={{ marginBottom: '8px' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">
                          Capacity (Tons — 0 if N/A){capKg > 0 ? ` [${capKg} Kg]` : ''}
                        </label>
                        <input
                          type="number"
                          step="0.05"
                          min="0"
                          className="input-field"
                          value={bay.capacityTon}
                          onChange={(e) => updateBay('capacityTon', e.target.value)}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Span Length (m)</label>
                        <input type="number" step="0.5" className="input-field" value={bay.span} onChange={(e) => updateBay('span', e.target.value)} />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Lift Height (m)</label>
                        <input type="number" step="0.5" className="input-field" value={bay.liftHeight} onChange={(e) => updateBay('liftHeight', e.target.value)} />
                      </div>
                    </div>

                    <div className="form-row-3" style={{ marginBottom: '8px' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Bay Length (m)</label>
                        <input type="number" className="input-field" value={bay.bayLength} onChange={(e) => updateBay('bayLength', e.target.value)} />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Qty (Nos)</label>
                        <input type="number" min="1" className="input-field" value={bay.qty} onChange={(e) => updateBay('qty', e.target.value)} />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Hoist Make</label>
                        <select className="select-field" value={bay.hoistMake} onChange={(e) => updateBay('hoistMake', e.target.value)}>
                          <option value="Malgudi">Malgudi</option>
                          <option value="Carlstahl">Carlstahl</option>
                        </select>
                      </div>
                    </div>

                    <div className="calc-checks" style={{ marginBottom: '8px' }}>
                      <label><input type="checkbox" checked={bay.withStructure} onChange={(e) => updateBay('withStructure', e.target.checked)} /> With Support Structure</label>
                      <label><input type="checkbox" checked={bay.includeIc} onChange={(e) => updateBay('includeIc', e.target.checked)} /> Include I&amp;C</label>
                      <label><input type="checkbox" checked={bay.includeTransport} onChange={(e) => updateBay('includeTransport', e.target.checked)} /> Include Transportation ({bay.withStructure ? 'With Structure' : 'Without Structure'})</label>
                    </div>

                    <div className="form-row-3" style={{ marginBottom: '8px' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">KBK Markup Mode</label>
                        <select className="select-field" value={bay.kbkMarkupMode || 'pct'} onChange={(e) => updateBay('kbkMarkupMode', e.target.value)}>
                          <option value="pct">% Percentage</option>
                          <option value="fixed">Fixed (₹)</option>
                        </select>
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{bay.kbkMarkupMode === 'fixed' ? 'KBK Fixed Markup (₹)' : 'KBK Markup (%)'}</label>
                        <input type="number" className="input-field" value={bay.profitMarginPct ?? 35} onChange={(e) => updateBay('profitMarginPct', e.target.value)} />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">KBK Discount (%)</label>
                        <input type="number" min="0" max="100" className="input-field" value={bay.kbkDiscountPct ?? 0} onChange={(e) => updateBay('kbkDiscountPct', e.target.value)} />
                      </div>
                    </div>

                    {bay.withStructure && (
                      <div className="form-row-3" style={{ marginBottom: '8px' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Structure Markup Mode</label>
                          <select className="select-field" value={bay.structureMarkupMode || 'pct'} onChange={(e) => updateBay('structureMarkupMode', e.target.value)}>
                            <option value="pct">% Percentage</option>
                            <option value="fixed">Fixed (₹)</option>
                          </select>
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">{bay.structureMarkupMode === 'fixed' ? 'Structure Fixed Markup (₹)' : 'Structure Markup (%)'}</label>
                          <input type="number" className="input-field" value={bay.structureMarginPct ?? 35} onChange={(e) => updateBay('structureMarginPct', e.target.value)} />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Structure Discount (%)</label>
                          <input type="number" min="0" max="100" className="input-field" value={bay.structureDiscountPct ?? 0} onChange={(e) => updateBay('structureDiscountPct', e.target.value)} />
                        </div>
                      </div>
                    )}

                    <div className="form-row-3" style={{ marginBottom: 0 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">KBK System Rate Override (₹)</label>
                        <input type="number" className="input-field" value={bay.kbkPriceOverride} onChange={(e) => updateBay('kbkPriceOverride', e.target.value)} placeholder="Auto" />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Support Struct Override (₹ / 1 SET)</label>
                        <input type="number" className="input-field" value={bay.supportRateOverride} onChange={(e) => updateBay('supportRateOverride', e.target.value)} placeholder={`Auto ₹${kbkCalc.bays[bIdx]?.structureWorking?.structureTotal || 0}`} />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Transport Override (₹)</label>
                        <input type="number" className="input-field" value={bay.transportOverride} onChange={(e) => updateBay('transportOverride', e.target.value)} placeholder={`Auto ₹${bay.withStructure ? kbkRates.transportWithStructure : kbkRates.transportWithoutStructure}`} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Final KBK Costing Sheet Preview (Exact Green Excel Format) */}
          <div className="info-card">
            <div className="card-head-row" style={{ marginBottom: '10px' }}>
              <h3 style={{ margin: 0 }}>📄 KBK Final Costing Sheet (Ref: {workingRef})</h3>
              <strong style={{ fontSize: '15px', color: '#3b82f6' }}>
                Combined Total: {formatINR(kbkCalc.grandProjectTotal)}
              </strong>
            </div>

            {kbkCalc.bays.map((b, bIdx) => (
              <div key={bIdx} style={{ marginBottom: '16px' }}>
                <table className="print-table print-multi-area-table" style={{ marginBottom: '8px' }}>
                  <thead>
                    <tr>
                      <th colSpan="9" style={{ textAlign: 'center', background: '#548235', color: '#ffffff', fontWeight: 700, fontSize: '12px' }}>
                        {b.areaName}
                      </th>
                    </tr>
                    <tr style={{ background: '#c6e0b4', color: '#0f172a' }}>
                      <th style={{ width: '5%' }}>Sr NO</th>
                      <th>EOT Crane Option</th>
                      <th style={{ width: '7%', textAlign: 'center' }}>Qty</th>
                      <th style={{ width: '6%', textAlign: 'center' }}>UOM</th>
                      <th style={{ width: '8%', textAlign: 'center' }}>Span (mtr)</th>
                      <th style={{ width: '8%', textAlign: 'center' }}>Lift Ht (mtr)</th>
                      <th style={{ width: '8%', textAlign: 'center' }}>Bay Len</th>
                      <th style={{ width: '13%', textAlign: 'right' }}>Unit price (Rs.)</th>
                      <th style={{ width: '13%', textAlign: 'right' }}>Total Price (Rs.)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, rIdx) => (
                      <tr key={rIdx}>
                        <td style={{ textAlign: 'center' }}>{rIdx + 1}</td>
                        <td>{r.description}</td>
                        <td style={{ textAlign: 'center', fontWeight: 600 }}>{r.qty}</td>
                        <td style={{ textAlign: 'center', fontWeight: 600 }}>{r.uom || 'NOS'}</td>
                        <td style={{ textAlign: 'center' }}>{r.span || '-'}</td>
                        <td style={{ textAlign: 'center' }}>{r.liftHeight || '-'}</td>
                        <td style={{ textAlign: 'center' }}>{r.bayLength || '-'}</td>
                        <td style={{ textAlign: 'right' }}>{formatINR(r.unitPrice)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatINR((r.qty || 0) * (r.unitPrice || 0))}</td>
                      </tr>
                    ))}
                    <tr style={{ background: '#a9d08e', fontWeight: 700 }}>
                      <td colSpan="8" style={{ textAlign: 'center' }}>TOTAL COST PER BAY</td>
                      <td style={{ textAlign: 'right' }}>{formatINR(b.totalCostPerBay)}</td>
                    </tr>
                  </tbody>
                </table>

                {kbkBays[bIdx]?.withStructure && b.structureWorking && (
                  <details style={{ fontSize: '11.5px', background: 'var(--bg-soft, #f8fafc)', border: '1px solid var(--border-color, #cbd5e1)', borderRadius: '8px', padding: '8px 10px' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 700, color: '#1d4ed8' }}>
                      📐 Structure Working ({b.areaName}) — Columns: {b.structureWorking.noOfColumns} (raw {b.structureWorking.rawColumns} floored) | Weight: {b.structureWorking.totalWeightKg.toFixed(1)} kg | Structure 1 SET: {formatINR(b.structureWorking.structureTotal)}
                    </summary>
                    <div className="table-scroll" style={{ marginTop: '8px' }}>
                      <table className="quotes-table">
                        <thead>
                          <tr>
                            <th>SL</th>
                            <th>Details</th>
                            <th>Qty (Mtr/Nos)</th>
                            <th>Wt (kg)</th>
                            <th style={{ textAlign: 'right' }}>Amount (₹)</th>
                            <th style={{ textAlign: 'right' }}>Profit (₹)</th>
                            <th style={{ textAlign: 'right' }}>Total (₹)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {b.structureWorking.rows.map((sr) => (
                            <tr key={sr.sl}>
                              <td>{sr.sl}</td>
                              <td>{sr.details}</td>
                              <td>{sr.qtyMtr}</td>
                              <td>{sr.wtKg ? sr.wtKg.toFixed(1) : '-'}</td>
                              <td style={{ textAlign: 'right' }}>{formatINR(sr.amount)}</td>
                              <td style={{ textAlign: 'right' }}>{formatINR(sr.profit)}</td>
                              <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatINR(sr.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
