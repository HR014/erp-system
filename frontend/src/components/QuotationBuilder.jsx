import React, { useState, useEffect } from 'react';
import {
  PRODUCT_TYPES,
  CRANE_TEMPLATES,
  DEFAULT_SUPPLIER_SCOPE,
  DEFAULT_CUSTOMER_SCOPE,
  DEFAULT_COMMERCIAL_TERMS,
  FALLBACK_LEADS
} from '../data/craneTemplates';

const formatINR = (num) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(num) || 0);
};

export default function QuotationBuilder({ userSession, initialLead }) {
  const [subTab, setSubTab] = useState('builder'); // 'builder' | 'saved' | 'preview'
  const [leads, setLeads] = useState([]);
  const [leadsSource, setLeadsSource] = useState('loading');
  const [selectedLeadIdx, setSelectedLeadIdx] = useState('');

  // Quotation form state
  const [leadRef, setLeadRef] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [customerLocation, setCustomerLocation] = useState('');
  const [customerState, setCustomerState] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const [productType, setProductType] = useState('EOT Crane');
  const [subject, setSubject] = useState(CRANE_TEMPLATES['EOT Crane'].defaultSubject);
  const [specs, setSpecs] = useState(CRANE_TEMPLATES['EOT Crane'].specs);
  const [items, setItems] = useState(CRANE_TEMPLATES['EOT Crane'].defaultItems);

  const [validityDays, setValidityDays] = useState(30);
  const [packingForwarding, setPackingForwarding] = useState(25000);
  const [gstRate, setGstRate] = useState(18);
  const [gstType, setGstType] = useState('IGST');

  const [supplierScope, setSupplierScope] = useState(DEFAULT_SUPPLIER_SCOPE);
  const [customerScope, setCustomerScope] = useState(DEFAULT_CUSTOMER_SCOPE);
  const [commercialTerms, setCommercialTerms] = useState(DEFAULT_COMMERCIAL_TERMS);

  const [savedQuotes, setSavedQuotes] = useState([]);
  const [activePreviewQuote, setActivePreviewQuote] = useState(null);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [isSaving, setIsSaving] = useState(false);

  // Fetch leads from Malgudi BI Hub (Port 3000) & saved quotes from ERP Backend (Port 8080)
  useEffect(() => {
    fetchHubLeads();
    fetchSavedQuotes();
  }, [userSession.companyId]);

  // Pre-fill if opened from Malgudi BI Hub URL query params
  useEffect(() => {
    if (initialLead && initialLead.customerName) {
      applyLeadData({
        Sr: initialLead.leadRef || 'HUB',
        'Company Name': initialLead.customerName,
        'Contact Person': initialLead.contactPerson || '',
        Location: initialLead.location || '',
        State: initialLead.state || '',
        'Product Type': initialLead.productType || 'EOT Crane',
        Remarks: initialLead.remarks || '',
        'Expected Order Value': initialLead.expectedValue || 0
      });
    }
  }, [initialLead]);

  const fetchHubLeads = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/leads?limit=200');
      if (res.ok) {
        const json = await res.json();
        if (json.data && json.data.length > 0) {
          setLeads(json.data);
          setLeadsSource('live');
          return;
        }
      }
      throw new Error('BI Hub offline');
    } catch {
      setLeads(FALLBACK_LEADS);
      setLeadsSource('fallback');
    }
  };

  const fetchSavedQuotes = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/quotations?companyId=${userSession.companyId}`);
      if (res.ok) {
        const data = await res.json();
        setSavedQuotes(data);
        return;
      }
    } catch {
      // Fallback to localStorage if Spring Boot is not running
      const local = JSON.parse(localStorage.getItem(`erp_quotes_${userSession.companyId}`) || '[]');
      setSavedQuotes(local);
    }
  };

  const detectGstType = (stateName) => {
    const s = (stateName || '').toLowerCase();
    const code = userSession.companyCode || '';
    if (code === 'MCE-CRANES' && s.includes('karnataka')) return 'CGST+SGST';
    if (code === 'MCE-SPARES' && s.includes('tamil nadu')) return 'CGST+SGST';
    if (code === 'MCE-AUTO' && s.includes('telangana')) return 'CGST+SGST';
    return 'IGST';
  };

  const handleProductChange = (newType) => {
    setProductType(newType);
    const tpl = CRANE_TEMPLATES[newType] || CRANE_TEMPLATES['EOT Crane'];
    setSubject(tpl.defaultSubject);
    setSpecs(tpl.specs.map((s) => ({ ...s })));
    setItems(tpl.defaultItems.map((i) => ({ ...i })));
  };

  const applyLeadData = (lead) => {
    setLeadRef(`LEAD-${lead.Sr || 'HUB'}`);
    setCustomerName(lead['Company Name'] || '');
    setContactPerson(lead['Contact Person'] || '');
    setCustomerLocation(lead['Location'] || '');
    const st = lead['State'] || '';
    setCustomerState(st);
    setCustomerEmail(lead['Email'] || '');
    setCustomerPhone(lead['Phone'] || '');
    setGstType(detectGstType(st));

    const matchedProduct = PRODUCT_TYPES.find(
      (p) => p.toLowerCase() === (lead['Product Type'] || '').toLowerCase()
    ) || 'EOT Crane';

    const tpl = CRANE_TEMPLATES[matchedProduct];
    setProductType(matchedProduct);
    setSubject(
      `${tpl.defaultSubject}${lead['Remarks'] ? ` (${lead['Remarks']})` : ''}`
    );
    setSpecs(tpl.specs.map((s) => ({ ...s })));
    setItems(tpl.defaultItems.map((i) => ({ ...i })));
  };

  const handleSelectLead = (idxStr) => {
    setSelectedLeadIdx(idxStr);
    if (idxStr === '') return;
    const lead = leads[Number(idxStr)];
    if (lead) {
      applyLeadData(lead);
      setStatusMessage({
        type: 'info',
        text: `Loaded lead "${lead['Company Name']}" from Malgudi BI Hub.`
      });
    }
  };

  const handleSpecChange = (idx, field, value) => {
    const updated = [...specs];
    updated[idx] = { ...updated[idx], [field]: value };
    setSpecs(updated);
  };

  const addSpecRow = () => setSpecs([...specs, { key: 'Additional Spec', value: '' }]);
  const removeSpecRow = (idx) => setSpecs(specs.filter((_, i) => i !== idx));

  const handleItemChange = (idx, field, value) => {
    const updated = [...items];
    updated[idx] = {
      ...updated[idx],
      [field]: field === 'quantity' || field === 'unitPrice' ? Number(value) : value
    };
    setItems(updated);
  };

  const addItemRow = () =>
    setItems([
      ...items,
      { itemName: 'Optional Accessory', description: '', quantity: 1, unit: 'Nos', unitPrice: 0 }
    ]);
  const removeItemRow = (idx) => setItems(items.filter((_, i) => i !== idx));

  // Calculations
  const subtotal = items.reduce((sum, item) => sum + (item.quantity || 0) * (item.unitPrice || 0), 0);
  const taxableAmount = subtotal + (Number(packingForwarding) || 0);
  const gstAmount = Math.round(taxableAmount * ((Number(gstRate) || 0) / 100));
  const grandTotal = taxableAmount + gstAmount;

  const handleSaveQuotation = async (targetStatus = 'DRAFT') => {
    if (!customerName.trim()) {
      setStatusMessage({ type: 'danger', text: 'Please enter or select a Customer Name.' });
      return;
    }

    setIsSaving(true);
    setStatusMessage({ type: '', text: '' });

    const payload = {
      companyId: userSession.companyId,
      leadRef,
      customerName: customerName.trim(),
      contactPerson,
      customerLocation,
      customerState,
      customerEmail,
      customerPhone,
      productType,
      subject,
      technicalSpecsJson: JSON.stringify(specs),
      validityDays: Number(validityDays) || 30,
      packingForwarding: Number(packingForwarding) || 0,
      gstRate: Number(gstRate) || 18,
      gstType,
      supplierScope,
      customerScope,
      commercialTerms,
      status: targetStatus,
      createdBy: userSession.name,
      items: items.map((it) => ({
        itemName: it.itemName,
        description: it.description,
        quantity: Number(it.quantity) || 1,
        unit: it.unit || 'Nos',
        unitPrice: Number(it.unitPrice) || 0
      }))
    };

    try {
      const res = await fetch('http://localhost:8080/api/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Backend save failed');
      const saved = await res.json();
      setSavedQuotes([saved, ...savedQuotes]);
      setActivePreviewQuote(saved);
      setStatusMessage({
        type: 'info',
        text: `Quotation ${saved.quoteNumber} saved to MySQL database!`
      });
      setSubTab('preview');
    } catch {
      // Offline / Demo fallback
      const localQuote = {
        ...payload,
        id: Date.now(),
        quoteNumber: `QT-${userSession.companyCode}-2026-${String(savedQuotes.length + 1).padStart(3, '0')}`,
        quoteDate: new Date().toISOString().slice(0, 10),
        subtotal,
        gstAmount,
        grandTotal,
        items: payload.items.map((it) => ({ ...it, lineTotal: it.quantity * it.unitPrice })),
        company: { code: userSession.companyCode, name: userSession.companyName }
      };
      const updated = [localQuote, ...savedQuotes];
      setSavedQuotes(updated);
      localStorage.setItem(`erp_quotes_${userSession.companyId}`, JSON.stringify(updated));
      setActivePreviewQuote(localQuote);
      setStatusMessage({
        type: 'info',
        text: `Saved ${localQuote.quoteNumber} locally (Spring Boot offline).`
      });
      setSubTab('preview');
    } finally {
      setIsSaving(false);
    }
  };

  const openQuotePreview = (quote) => {
    setActivePreviewQuote(quote);
    setSubTab('preview');
  };

  const parseSpecs = (jsonStr) => {
    try {
      return JSON.parse(jsonStr || '[]');
    } catch {
      return [];
    }
  };

  return (
    <div className="quote-module">
      {/* Sub-Navigation */}
      <div className="sub-nav no-print">
        <div className="sub-nav-tabs">
          <button
            className={`tab-btn ${subTab === 'builder' ? 'active' : ''}`}
            onClick={() => setSubTab('builder')}
          >
            📝 New Quotation Builder
          </button>
          <button
            className={`tab-btn ${subTab === 'saved' ? 'active' : ''}`}
            onClick={() => setSubTab('saved')}
          >
            📂 Saved Quotations ({savedQuotes.length})
          </button>
          {activePreviewQuote && (
            <button
              className={`tab-btn ${subTab === 'preview' ? 'active' : ''}`}
              onClick={() => setSubTab('preview')}
            >
              🖨️ Print / PDF Preview ({activePreviewQuote.quoteNumber})
            </button>
          )}
        </div>
        <span className="badge-pill">
          {leadsSource === 'live' ? '🟢 BI Hub Connected (Port 3000)' : '🟡 BI Hub Standby Leads'}
        </span>
      </div>

      {statusMessage.text && (
        <div className={`alert-box ${statusMessage.type === 'danger' ? 'alert-danger' : 'alert-info'} no-print`}>
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* TAB 1: QUOTATION BUILDER */}
      {subTab === 'builder' && (
        <div className="builder-grid">
          {/* Step 1: Pull Lead from Malgudi BI Hub */}
          <div className="info-card">
            <h3>1. Import Lead from Malgudi BI Hub</h3>
            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Select Lead (from Lead Tracker)</label>
                <select
                  className="select-field"
                  value={selectedLeadIdx}
                  onChange={(e) => handleSelectLead(e.target.value)}
                >
                  <option value="">-- Choose a Lead or Enter Manually --</option>
                  {leads.map((lead, idx) => (
                    <option key={idx} value={idx}>
                      {lead['Company Name']} — {lead['Product Type']} ({lead['Location']})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Crane / Product Type</label>
                <select
                  className="select-field"
                  value={productType}
                  onChange={(e) => handleProductChange(e.target.value)}
                >
                  {PRODUCT_TYPES.map((pt) => (
                    <option key={pt} value={pt}>{pt}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">Customer / Company Name *</label>
                <input
                  className="input-field"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Kirloskar Brothers Ltd"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Person</label>
                <input
                  className="input-field"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g. Mr. Ashok Kirloskar"
                />
              </div>
              <div className="form-group">
                <label className="form-label">City / Location</label>
                <input
                  className="input-field"
                  value={customerLocation}
                  onChange={(e) => setCustomerLocation(e.target.value)}
                  placeholder="e.g. Pune"
                />
              </div>
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">State (Auto-sets GST Type)</label>
                <input
                  className="input-field"
                  value={customerState}
                  onChange={(e) => {
                    setCustomerState(e.target.value);
                    setGstType(detectGstType(e.target.value));
                  }}
                  placeholder="e.g. Maharashtra / Karnataka"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Lead Reference</label>
                <input
                  className="input-field"
                  value={leadRef}
                  onChange={(e) => setLeadRef(e.target.value)}
                  placeholder="e.g. LEAD-03"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Offer Validity (Days)</label>
                <input
                  type="number"
                  className="input-field"
                  value={validityDays}
                  onChange={(e) => setValidityDays(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Quotation Subject Line</label>
              <input
                className="input-field"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
          </div>

          {/* Step 2: Technical Specifications */}
          <div className="info-card">
            <div className="card-head-row">
              <h3>2. Technical Specifications ({productType})</h3>
              <button type="button" className="btn-secondary" onClick={addSpecRow}>
                + Add Parameter
              </button>
            </div>
            <div className="spec-table">
              {specs.map((spec, idx) => (
                <div key={idx} className="spec-row">
                  <input
                    className="input-field"
                    value={spec.key}
                    onChange={(e) => handleSpecChange(idx, 'key', e.target.value)}
                    placeholder="Parameter (e.g. SWL)"
                  />
                  <input
                    className="input-field"
                    value={spec.value}
                    onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                    placeholder="Specification Value"
                  />
                  <button
                    type="button"
                    className="btn-icon-del"
                    onClick={() => removeSpecRow(idx)}
                    title="Remove row"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Step 3: Commercial Price Schedule */}
          <div className="info-card">
            <div className="card-head-row">
              <h3>3. Price Schedule & GST Calculation</h3>
              <button type="button" className="btn-secondary" onClick={addItemRow}>
                + Add Line Item
              </button>
            </div>
            <div className="items-table">
              {items.map((item, idx) => (
                <div key={idx} className="item-row">
                  <input
                    className="input-field"
                    value={item.itemName}
                    onChange={(e) => handleItemChange(idx, 'itemName', e.target.value)}
                    placeholder="Item Name"
                  />
                  <input
                    className="input-field"
                    value={item.description}
                    onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                    placeholder="Description"
                  />
                  <input
                    type="number"
                    className="input-field"
                    value={item.quantity}
                    onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                    min="1"
                  />
                  <input
                    className="input-field"
                    value={item.unit}
                    onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                  />
                  <input
                    type="number"
                    className="input-field"
                    value={item.unitPrice}
                    onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                  />
                  <div className="line-total-cell">
                    {formatINR((item.quantity || 0) * (item.unitPrice || 0))}
                  </div>
                  <button
                    type="button"
                    className="btn-icon-del"
                    onClick={() => removeItemRow(idx)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="totals-panel">
              <div className="totals-inputs">
                <div className="form-group">
                  <label className="form-label">Packing & Forwarding (₹)</label>
                  <input
                    type="number"
                    className="input-field"
                    value={packingForwarding}
                    onChange={(e) => setPackingForwarding(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">GST Type</label>
                  <select
                    className="select-field"
                    value={gstType}
                    onChange={(e) => setGstType(e.target.value)}
                  >
                    <option value="IGST">IGST (Inter-State)</option>
                    <option value="CGST+SGST">CGST + SGST (Intra-State)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GST %</label>
                  <input
                    type="number"
                    className="input-field"
                    value={gstRate}
                    onChange={(e) => setGstRate(e.target.value)}
                  />
                </div>
              </div>

              <div className="totals-summary">
                <div className="summary-line">
                  <span>Basic Equipment Total:</span>
                  <strong>{formatINR(subtotal)}</strong>
                </div>
                <div className="summary-line">
                  <span>Packing & Forwarding:</span>
                  <strong>{formatINR(packingForwarding)}</strong>
                </div>
                <div className="summary-line">
                  <span>{gstType} ({gstRate}%):</span>
                  <strong>{formatINR(gstAmount)}</strong>
                </div>
                <div className="summary-line grand">
                  <span>Grand Total (Incl. GST):</span>
                  <strong>{formatINR(grandTotal)}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Step 4: Scope & Commercial Terms */}
          <div className="info-card">
            <h3>4. Scope of Supply & Commercial Terms</h3>
            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Supplier Scope ({userSession.companyCode})</label>
                <textarea
                  className="input-field textarea-field"
                  rows={4}
                  value={supplierScope}
                  onChange={(e) => setSupplierScope(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Customer Scope</label>
                <textarea
                  className="input-field textarea-field"
                  rows={4}
                  value={customerScope}
                  onChange={(e) => setCustomerScope(e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Commercial Terms & Conditions</label>
              <textarea
                className="input-field textarea-field"
                rows={4}
                value={commercialTerms}
                onChange={(e) => setCommercialTerms(e.target.value)}
              />
            </div>

            <div className="action-bar">
              <button
                type="button"
                className="btn-secondary"
                disabled={isSaving}
                onClick={() => handleSaveQuotation('DRAFT')}
              >
                💾 Save as Draft
              </button>
              <button
                type="button"
                className="submit-btn"
                style={{ width: 'auto', padding: '12px 28px' }}
                disabled={isSaving}
                onClick={() => handleSaveQuotation('SENT')}
              >
                {isSaving ? 'Saving...' : '✅ Save & Generate Offer PDF'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SAVED QUOTATIONS */}
      {subTab === 'saved' && (
        <div className="info-card">
          <h3>📂 Saved Quotations — {userSession.companyName}</h3>
          {savedQuotes.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: '14px' }}>
              No quotations saved yet for this company. Create one from the Builder tab!
            </p>
          ) : (
            <div className="table-scroll">
              <table className="quotes-table">
                <thead>
                  <tr>
                    <th>Quote No</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Product</th>
                    <th>Grand Total</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {savedQuotes.map((q) => (
                    <tr key={q.id || q.quoteNumber}>
                      <td style={{ fontFamily: 'monospace', color: '#93c5fd' }}>{q.quoteNumber}</td>
                      <td>{q.quoteDate}</td>
                      <td>
                        <strong>{q.customerName}</strong>
                        <div style={{ fontSize: '11px', color: '#9ca3af' }}>{q.customerLocation}</div>
                      </td>
                      <td>{q.productType}</td>
                      <td><strong>{formatINR(q.grandTotal)}</strong></td>
                      <td><span className="badge-pill">{q.status}</span></td>
                      <td>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => openQuotePreview(q)}
                        >
                          View / Print
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PRINT / PDF LETTERHEAD PREVIEW */}
      {subTab === 'preview' && activePreviewQuote && (
        <div>
          <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginBottom: '16px' }}>
            <button type="button" className="btn-secondary" onClick={() => setSubTab('builder')}>
              ← Back to Builder
            </button>
            <button type="button" className="submit-btn" style={{ width: 'auto', padding: '10px 22px' }} onClick={() => window.print()}>
              🖨️ Print / Save as PDF
            </button>
          </div>

          <div className="print-sheet">
            <div className="print-header">
              <div>
                <h2 className="print-company">{userSession.companyName}</h2>
                <p>Material Handling & Crane Engineering Solutions | [{userSession.companyCode}]</p>
              </div>
              <div className="print-meta">
                <div><strong>TECHNO-COMMERCIAL OFFER</strong></div>
                <div>Ref: <strong>{activePreviewQuote.quoteNumber}</strong></div>
                <div>Date: {activePreviewQuote.quoteDate}</div>
                <div>Validity: {activePreviewQuote.validityDays} Days</div>
              </div>
            </div>

            <div className="print-customer">
              <div>
                <strong>To,</strong><br />
                <strong>{activePreviewQuote.customerName}</strong><br />
                {activePreviewQuote.customerLocation}{activePreviewQuote.customerState ? `, ${activePreviewQuote.customerState}` : ''}<br />
                {activePreviewQuote.contactPerson && <>Kind Attn: {activePreviewQuote.contactPerson}</>}
              </div>
              {activePreviewQuote.leadRef && (
                <div style={{ textAlign: 'right', fontSize: '12px' }}>
                  BI Hub Ref: <strong>{activePreviewQuote.leadRef}</strong>
                </div>
              )}
            </div>

            <div className="print-subject">
              <strong>Subject:</strong> {activePreviewQuote.subject}
            </div>

            <h4>A. Technical Specifications ({activePreviewQuote.productType})</h4>
            <table className="print-table">
              <tbody>
                {parseSpecs(activePreviewQuote.technicalSpecsJson).map((s, idx) => (
                  <tr key={idx}>
                    <td style={{ width: '38%', fontWeight: 600 }}>{s.key}</td>
                    <td>{s.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h4>B. Commercial Price Schedule</h4>
            <table className="print-table">
              <thead>
                <tr>
                  <th>Sr</th>
                  <th>Description</th>
                  <th>Qty</th>
                  <th>Unit</th>
                  <th style={{ textAlign: 'right' }}>Unit Price (₹)</th>
                  <th style={{ textAlign: 'right' }}>Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                {(activePreviewQuote.items || []).map((it, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>
                      <strong>{it.itemName}</strong>
                      {it.description && <div style={{ fontSize: '11px', color: '#4b5563' }}>{it.description}</div>}
                    </td>
                    <td>{it.quantity}</td>
                    <td>{it.unit}</td>
                    <td style={{ textAlign: 'right' }}>{formatINR(it.unitPrice)}</td>
                    <td style={{ textAlign: 'right' }}>{formatINR(it.lineTotal ?? it.quantity * it.unitPrice)}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan="5" style={{ textAlign: 'right' }}>Packing & Forwarding</td>
                  <td style={{ textAlign: 'right' }}>{formatINR(activePreviewQuote.packingForwarding)}</td>
                </tr>
                <tr>
                  <td colSpan="5" style={{ textAlign: 'right' }}>
                    {activePreviewQuote.gstType} @ {activePreviewQuote.gstRate}%
                  </td>
                  <td style={{ textAlign: 'right' }}>{formatINR(activePreviewQuote.gstAmount)}</td>
                </tr>
                <tr style={{ background: '#f3f4f6', fontWeight: 700 }}>
                  <td colSpan="5" style={{ textAlign: 'right' }}>GRAND TOTAL (INR)</td>
                  <td style={{ textAlign: 'right' }}>{formatINR(activePreviewQuote.grandTotal)}</td>
                </tr>
              </tbody>
            </table>

            <div className="print-scope-grid">
              <div>
                <h4>C. Supplier Scope</h4>
                <pre className="print-pre">{activePreviewQuote.supplierScope}</pre>
              </div>
              <div>
                <h4>D. Customer Scope</h4>
                <pre className="print-pre">{activePreviewQuote.customerScope}</pre>
              </div>
            </div>

            <h4>E. Commercial Terms & Conditions</h4>
            <pre className="print-pre">{activePreviewQuote.commercialTerms}</pre>

            <div className="print-footer">
              <div>For <strong>{userSession.companyName}</strong></div>
              <div>Prepared by: {activePreviewQuote.createdBy || userSession.name}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
