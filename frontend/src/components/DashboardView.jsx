import React, { useState, useEffect } from 'react';
import QuotationBuilder from './QuotationBuilder';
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
    { id: 'quotations', label: 'Quotation Generator', icon: '📄' },
    { id: 'costing', label: 'Costing / Working Engine', icon: '🧮' },
    { id: 'overview', label: 'Session & Architecture', icon: '📊' },
    ...(isAdmin ? [
      { id: 'admin', label: 'Admin Approvals', icon: '🛡️', count: pendingApprovalsCount },
      { id: 'company', label: 'Company Settings', icon: '⚙️' }
    ] : [])
  ];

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

        {activeModule === 'quotations' ? (
          <QuotationBuilder userSession={userSession} initialLead={initialLead} initialWorking={pendingWorking} />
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
