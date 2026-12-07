import React, { useState, useEffect } from 'react';
import QuotationBuilder from './QuotationBuilder';
import { formatDisplayDate } from '../data/craneTemplates';
import CostingEngine from './CostingEngine';
import AdminApprovalsPanel from './AdminApprovalsPanel';
import CompanySettings from './CompanySettings';

export default function DashboardView({ userSession, initialLead, theme = 'dark', onToggleTheme, onLogout, onCompanyProfileChange }) {
  const hubUrl = new URL(window.location.origin);
  hubUrl.port = '3000';

  const isAdmin = userSession?.role === 'ROLE_ADMIN';
  const [activeModule, setActiveModule] = useState(() =>
    isAdmin && new URLSearchParams(window.location.search).get('view') === 'company-settings'
      ? 'company' : 'quotations');
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [pendingWorking, setPendingWorking] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.matchMedia('(max-width: 680px)').matches);

  const modules = [
    { id: 'home', label: 'Home & Insights', icon: '🏠' },
    { id: 'quotations', label: 'Quotation Generator', icon: '📄' },
    { id: 'costing', label: 'Costing / Working Engine', icon: '🧮' },
    { id: 'overview', label: 'Session & Architecture', icon: '📊' },
    ...(isAdmin ? [
      { id: 'admin', label: 'Admin Approvals', icon: '🛡️', count: pendingApprovalsCount },
      { id: 'company', label: 'Company Settings', icon: '⚙️' }
    ] : [])
  ];

  const [homeStats, setHomeStats] = useState({ quotes: [], pendingLeadsList: [], workingsCount: 0 });
  const [showPendingPopup, setShowPendingPopup] = useState(false);
  const [selectedPendingLead, setSelectedPendingLead] = useState(null);

  useEffect(() => {
    if (activeModule !== 'home') return;
    let workingsCount = 0;
    try {
      const w = JSON.parse(localStorage.getItem('erp_costing_workings') || '[]');
      workingsCount = Array.isArray(w) ? w.length : 0;
    } catch {
      workingsCount = 0;
    }
    const localQuotes = (() => {
      try {
        const q = JSON.parse(localStorage.getItem(`erp_quotes_${userSession?.companyId}`) || '[]');
        return Array.isArray(q) ? q : [];
      } catch {
        return [];
      }
    })();

    fetch(`/api/quotations?companyId=${encodeURIComponent(userSession?.companyId || '')}`, {
      headers: { Authorization: `Bearer ${userSession?.token || ''}` }
    })
      .then((r) => (r.ok ? r.json() : localQuotes))
      .then((quotes) => {
        const serverList = Array.isArray(quotes) ? quotes : [];
        const seen = new Set(serverList.map((q) => String(q.quoteNumber || q.id || '').trim().toUpperCase()));
        const merged = [
          ...serverList,
          ...localQuotes.filter((q) => !seen.has(String(q.quoteNumber || q.id || '').trim().toUpperCase()))
        ];
        setHomeStats((prev) => ({ ...prev, quotes: merged, workingsCount }));
      })
      .catch(() => setHomeStats((prev) => ({ ...prev, quotes: localQuotes, workingsCount })));

    fetch(new URL('/api/leads?year=all', hubUrl).href, {
      headers: { 'x-hub-user': 'admin' }
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((leadsData) => {
        const arr = Array.isArray(leadsData) ? leadsData : (leadsData?.leads || leadsData?.data || []);
        const pendingList = arr.filter((l) => /QUOTATION\s*REQ/i.test(String(l['Inquiry Status'] || '')));
        setHomeStats((prev) => ({ ...prev, pendingLeadsList: pendingList }));
      })
      .catch(() => {});
  }, [activeModule, userSession?.companyId, userSession?.token]);

  function openModule(id) {
    setActiveModule(id);
    if (window.matchMedia('(max-width: 680px)').matches) setSidebarCollapsed(true);
  }

  useEffect(() => {
    if (!isAdmin || !userSession?.companyId || !userSession?.userId) return;
    fetch(
      `/api/admin/overview?companyId=${encodeURIComponent(userSession.companyId)}`,
      { headers: { Authorization: `Bearer ${userSession.token || ''}` } }
    )
      .then((r) => r.json())
      .then((data) => {
        if (data?.success) {
          const pendingU = (data.users || []).filter((u) => u.status === 'PENDING').length;
          const pendingR = (data.passwordResets || []).filter((p) => p.status === 'PENDING').length;
          setPendingApprovalsCount(pendingU + pendingR);
        }
      })
      .catch(() => {});
  }, [isAdmin, userSession?.companyId, userSession?.userId, userSession?.token]);

  return (
    <div className={'dashboard-container erp-dashboard' + (sidebarCollapsed ? ' erp-sidebar-collapsed' : '')}>
      <aside className="erp-sidebar no-print" aria-label="ERP modules"
        onKeyDown={(event) => {
          if (event.key === 'Escape') setSidebarCollapsed(true);
        }}>
        <div className="erp-sidebar-header">
          {!sidebarCollapsed && <span>Modules</span>}
          <button type="button" className="erp-sidebar-toggle" aria-controls="erp-module-nav"
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? 'Expand modules' : 'Collapse modules'}
            aria-label={sidebarCollapsed ? 'Expand modules' : 'Collapse modules'}
            onClick={() => setSidebarCollapsed((value) => !value)}>
            <span aria-hidden="true">{sidebarCollapsed ? '›' : '‹'}</span>
          </button>
        </div>
        <nav id="erp-module-nav" className="erp-module-nav" aria-label="ERP navigation">
          {modules.map(({ id, label, icon, count }) => (
            <button key={id} type="button" className="erp-module-link"
              aria-current={activeModule === id ? 'page' : undefined}
              aria-label={count > 0 ? label + ', ' + count + ' pending' : label}
              title={sidebarCollapsed ? label : undefined}
              onClick={() => openModule(id)}>
              <span className="erp-module-icon" aria-hidden="true">{icon}</span>
              {!sidebarCollapsed && <span className="erp-module-label">{label}</span>}
              {count > 0 && <span className="erp-module-count" aria-hidden="true">{count}</span>}
            </button>
          ))}
          <a href={new URL('/leads.html', hubUrl).href} target="_blank" rel="noreferrer"
            className="erp-module-link erp-module-external" aria-label="Open Malgudi BI Hub"
            title={sidebarCollapsed ? 'Open Malgudi BI Hub' : undefined}>
            <span className="erp-module-icon" aria-hidden="true">🔗</span>
            {!sidebarCollapsed && <span className="erp-module-label">Open Malgudi BI Hub</span>}
          </a>
        </nav>
      </aside>
      <main className="erp-dashboard-content">
        <header className="dash-header no-print">
          <div>
            <span className="brand-badge">ERP Core Platform</span>
            <h1 className="dash-title">
              🏢 {userSession.companyName}{' '}
              <span style={{ fontSize: '13px', color: '#93c5fd', fontWeight: 'normal' }}>
                [{userSession.companyCode}]
              </span>
            </h1>
          </div>

          <div className="dash-user-info">
            <button type="button" className="theme-toggle-btn" onClick={onToggleTheme}>
              {theme === 'light' ? '🌙 Night' : '☀️ Day'}
            </button>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '14px', fontWeight: '600' }}>{userSession.name}</div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                {userSession.role}
              </div>
            </div>
            <button className="btn-secondary" onClick={onLogout}>
              Switch Company / Logout
            </button>
          </div>
        </header>

        {activeModule === 'home' ? (
          <div className="info-card" style={{ display: 'grid', gap: '14px' }}>
            <div className="card-head-row" style={{ flexWrap: 'wrap', gap: '10px' }}>
              <h3 style={{ margin: 0 }}>🏠 ERP Home &amp; Quotation Insights</h3>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" className="submit-btn" style={{ width: 'auto', padding: '8px 16px' }} onClick={() => openModule('quotations')}>
                  + Prepare Quotation
                </button>
                <button type="button" className="btn-secondary" onClick={() => openModule('costing')}>
                  🧮 Open Costing Engine
                </button>
              </div>
            </div>

            {(() => {
              const shared = homeStats.quotes.filter((q) => ['SENT', 'SHARED'].includes(String(q.status || '').toUpperCase()));
              const drafts = homeStats.quotes.filter((q) => !['SENT', 'SHARED'].includes(String(q.status || '').toUpperCase()));
              const sharedValue = shared.reduce((s, q) => s + (Number(q.grandTotal) || 0), 0);
              const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);

              // Detect missing / duplicate / unnumbered quotation numbers
              const seqCounts = new Map();
              const unnumbered = [];
              homeStats.quotes.forEach((q) => {
                const raw = String(q.quoteNumber || '').trim();
                const m = raw.match(/^(\d+)/);
                if (!m) {
                  unnumbered.push(q.customerName || 'Unnamed');
                } else {
                  const num = Number(m[1]);
                  seqCounts.set(num, (seqCounts.get(num) || 0) + 1);
                }
              });
              const seqNums = Array.from(seqCounts.keys()).sort((a, b) => a - b);
              const missingSeqs = [];
              for (let i = 1; i < seqNums.length; i += 1) {
                for (let n = seqNums[i - 1] + 1; n < seqNums[i]; n += 1) {
                  missingSeqs.push(n);
                }
              }
              const duplicateSeqs = Array.from(seqCounts.entries()).filter(([, c]) => c > 1).map(([n]) => n);
              const hasSeqIssue = missingSeqs.length > 0 || duplicateSeqs.length > 0 || unnumbered.length > 0;

              return (
                <>
                  {hasSeqIssue && (
                    <div
                      role="alert"
                      style={{
                        padding: '10px 14px',
                        borderRadius: '8px',
                        background: 'rgba(239, 68, 68, 0.08)',
                        border: '1px solid rgba(239, 68, 68, 0.35)',
                        color: '#b91c1c',
                        fontSize: '12.5px',
                        fontWeight: 600
                      }}
                    >
                      ⚠️ Quotation Number Consistency Alert:{' '}
                      {missingSeqs.length > 0 && <span>Missing sequence no(s) in between: <strong>{missingSeqs.join(', ')}</strong>. </span>}
                      {duplicateSeqs.length > 0 && <span>Duplicate sequence no(s): <strong>{duplicateSeqs.join(', ')}</strong>. </span>}
                      {unnumbered.length > 0 && <span>Unnumbered quote(s): <strong>{unnumbered.join(', ')}</strong>.</span>}
                    </div>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                    <div
                      className="info-card"
                      role="button"
                      tabIndex={0}
                      onClick={() => setShowPendingPopup(true)}
                      style={{ margin: 0, padding: '12px', cursor: 'pointer', borderColor: 'rgba(217, 119, 6, 0.4)' }}
                      title="Click to view pending quotations"
                    >
                      <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>Pending RFQs (BI Hub) ↗</div>
                      <strong style={{ fontSize: '22px', color: '#d97706' }}>{homeStats.pendingLeadsList.length}</strong>
                    </div>
                    <div className="info-card" style={{ margin: 0, padding: '12px' }}>
                      <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>Quotations Shared</div>
                      <strong style={{ fontSize: '22px', color: '#16a34a' }}>{shared.length}</strong>
                    </div>
                    <div className="info-card" style={{ margin: 0, padding: '12px' }}>
                      <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>Shared Value (Incl. GST)</div>
                      <strong style={{ fontSize: '18px', color: '#1d4ed8' }}>{fmt(sharedValue)}</strong>
                    </div>
                    <div className="info-card" style={{ margin: 0, padding: '12px' }}>
                      <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>Drafts / Saved Workings</div>
                      <strong style={{ fontSize: '22px', color: '#0f172a' }}>{drafts.length} / {homeStats.workingsCount}</strong>
                    </div>
                  </div>

                  <div>
                    <h4 style={{ margin: '6px 0 8px' }}>Recent Quotations ({homeStats.quotes.length})</h4>
                    <div className="table-scroll">
                      <table className="quotes-table">
                        <thead>
                          <tr>
                            <th>Quote No</th>
                            <th>Customer</th>
                            <th>Product</th>
                            <th style={{ textAlign: 'right' }}>Total (₹)</th>
                            <th>Status</th>
                            <th>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {homeStats.quotes.slice(0, 12).map((q, idx) => (
                            <tr key={q.id || idx}>
                              <td><strong>{q.quoteNumber}</strong></td>
                              <td>{q.customerName}</td>
                              <td>{q.productType}</td>
                              <td style={{ textAlign: 'right' }}>{fmt(q.grandTotal)}</td>
                              <td>{q.status || 'DRAFT'}</td>
                              <td>{formatDisplayDate(q.quoteDate)}</td>
                            </tr>
                          ))}
                          {homeStats.quotes.length === 0 && (
                            <tr><td colSpan="6" style={{ textAlign: 'center', color: '#64748b' }}>No quotations saved yet.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {showPendingPopup && (
                    <div
                      role="dialog"
                      aria-modal="true"
                      style={{
                        position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px'
                      }}
                      onClick={() => setShowPendingPopup(false)}
                    >
                      <div
                        className="info-card"
                        style={{ width: '100%', maxWidth: '680px', maxHeight: '80vh', overflowY: 'auto', margin: 0, padding: '16px' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="card-head-row" style={{ marginBottom: '10px' }}>
                          <h4 style={{ margin: 0 }}>📋 Pending Quotations ({homeStats.pendingLeadsList.length})</h4>
                          <button type="button" className="btn-secondary" onClick={() => setShowPendingPopup(false)}>✕ Close</button>
                        </div>
                        {homeStats.pendingLeadsList.length === 0 ? (
                          <p style={{ color: '#64748b', fontSize: '13px' }}>No pending QUOTATION REQ. enquiries found.</p>
                        ) : (
                          <div style={{ display: 'grid', gap: '8px' }}>
                            {homeStats.pendingLeadsList.map((lead, idx) => (
                              <div
                                key={idx}
                                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 10px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '12.5px' }}
                              >
                                <div>
                                  <strong>SR #{lead['Sr No'] || lead['SR NO'] || '-'}</strong> — {lead['Company Name'] || lead['Company'] || 'Customer'}
                                  <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                                    {lead['Product Type'] || 'Crane'}{lead['Capacity/Specs'] ? ` · ${lead['Capacity/Specs']}` : ''}{lead.Date ? ` · ${formatDisplayDate(lead.Date)}` : ''}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  className="submit-btn"
                                  style={{ width: 'auto', padding: '6px 12px', fontSize: '12px', whiteSpace: 'nowrap' }}
                                  onClick={() => {
                                    setSelectedPendingLead({
                                      leadRef: `LEAD-${lead['Sr No'] || lead['SR NO'] || ''}`,
                                      customerName: lead['Company Name'] || lead['Company'] || '',
                                      contactPerson: lead['Contact Person'] || '',
                                      location: lead.Location || '',
                                      state: lead.State || 'Maharashtra',
                                      productType: lead['Product Type'] || 'EOT Crane',
                                      remarks: lead.Remarks || lead['Capacity/Specs'] || '',
                                      expectedValue: lead['Expected Order Value'] || 0
                                    });
                                    setShowPendingPopup(false);
                                    openModule('quotations');
                                  }}
                                >
                                  Prepare →
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        ) : activeModule === 'quotations' ? (
          <QuotationBuilder userSession={userSession} initialLead={selectedPendingLead || initialLead} initialWorking={pendingWorking} />
        ) : activeModule === 'costing' ? (
          <CostingEngine
            onPushToQuotation={(working) => {
              setPendingWorking({ ...working, _ts: Date.now() });
              setActiveModule('quotations');
            }}
          />
        ) : activeModule === 'company' && isAdmin ? (
          <CompanySettings userSession={userSession} onCompanyProfileChange={onCompanyProfileChange}
            onSwitchCompany={onLogout} />
        ) : activeModule === 'admin' && isAdmin ? (
          <AdminApprovalsPanel
            userSession={userSession}
            onPendingCountChange={setPendingApprovalsCount}
          />
        ) : (
          <div className="card-grid">
            <div className="info-card">
              <h3>🔐 Session Context</h3>
              <ul className="info-list">
                <li className="info-item">
                  <span className="info-label">Current Organization</span>
                  <span className="info-val">{userSession.companyName}</span>
                </li>
                <li className="info-item">
                  <span className="info-label">Tenant ID</span>
                  <span className="info-val">#{userSession.companyId}</span>
                </li>
                <li className="info-item">
                  <span className="info-label">Assigned Role</span>
                  <span className="info-val" style={{ color: '#60a5fa' }}>{userSession.role}</span>
                </li>
                <li className="info-item">
                  <span className="info-label">Auth Token</span>
                  <span className="info-val" style={{ fontFamily: 'monospace', fontSize: '11px' }}>
                    {userSession.token.slice(0, 20)}...
                  </span>
                </li>
              </ul>
            </div>

            <div className="info-card">
              <h3>🔗 Malgudi BI Hub Bridge</h3>
              <ul className="info-list">
                <li className="info-item">
                  <span className="info-label">BI Hub URL</span>
                  <span className="info-val">{hubUrl.origin}</span>
                </li>
                <li className="info-item">
                  <span className="info-label">Leads API</span>
                  <span className="info-val">GET /api/leads</span>
                </li>
                <li className="info-item">
                  <span className="info-label">ERP Quote API</span>
                  <span className="info-val">POST /api/quotations</span>
                </li>
                <li className="info-item">
                  <span className="info-label">Database</span>
                  <span className="info-val">MySQL (erp_db)</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
