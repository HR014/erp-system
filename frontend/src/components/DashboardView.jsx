import React, { useState, useEffect } from 'react';
import QuotationBuilder from './QuotationBuilder';
import AdminApprovalsPanel from './AdminApprovalsPanel';

export default function DashboardView({ userSession, initialLead, theme = 'dark', onToggleTheme, onLogout }) {
  const [activeModule, setActiveModule] = useState(initialLead ? 'quotations' : 'quotations');
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const isAdmin = userSession?.role === 'ROLE_ADMIN';

  useEffect(() => {
    if (!isAdmin || !userSession?.companyId || !userSession?.userId) return;
    fetch(
      `http://localhost:8080/api/admin/overview?companyId=${encodeURIComponent(userSession.companyId)}&adminUserId=${encodeURIComponent(userSession.userId)}`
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
  }, [isAdmin, userSession?.companyId, userSession?.userId]);

  return (
    <div className="dashboard-container">
      {/* Top Header */}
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

        <div className="dash-nav-links">
          <button
            className={`tab-btn ${activeModule === 'quotations' ? 'active' : ''}`}
            onClick={() => setActiveModule('quotations')}
          >
            📄 Quotation Generator
          </button>
          <button
            className={`tab-btn ${activeModule === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveModule('overview')}
          >
            📊 Session & Architecture
          </button>
          {isAdmin && (
            <button
              className={`tab-btn ${activeModule === 'admin' ? 'active' : ''}`}
              onClick={() => setActiveModule('admin')}
            >
              🛡️ Admin Approvals{pendingApprovalsCount > 0 ? ` (${pendingApprovalsCount})` : ''}
            </button>
          )}
          <a
            href="http://localhost:3000/leads.html"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            🔗 Open Malgudi BI Hub
          </a>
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
        <QuotationBuilder userSession={userSession} initialLead={initialLead} />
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
                <span className="info-val">http://localhost:3000</span>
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
    </div>
  );
}
