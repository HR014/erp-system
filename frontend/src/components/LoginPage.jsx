import React, { useState, useEffect } from 'react';
import CompanyBrandingFields from './CompanyBrandingFields';
import { isErpDemoMode } from '../utils/hubConfig';

const API_BASE = '/api';

function getUrlPrefill() {
  const params = new URLSearchParams(window.location.search);
  return {
    companyCode: params.get('companyCode') || '',
    loginId: params.get('loginId') || '',
    mode: params.get('mode') || ''
  };
}

export default function LoginPage({ onLoginSuccess, theme = 'dark', onToggleTheme }) {
  const prefill = getUrlPrefill();
  const [mode, setMode] = useState(
    ['signup', 'register-company'].includes(prefill.mode) ? prefill.mode : 'login'
  );
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [companyLinkNotice, setCompanyLinkNotice] = useState('');
  const selectedCompany = companies.find((company) => String(company.id) === selectedCompanyId);
  const heading = mode !== 'register-company' && selectedCompany ? selectedCompany.name : 'ERP System';
  const [loginId, setLoginId] = useState(prefill.loginId);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Sign-Up fields
  const [fullName, setFullName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [requestedRole, setRequestedRole] = useState('ROLE_SALES');

  // Forgot Password fields
  const [newPassword, setNewPassword] = useState('');
  const [resetReason, setResetReason] = useState('');

  // Register Company fields
  const [newCompCode, setNewCompCode] = useState('');
  const [newCompName, setNewCompName] = useState('');
  const [newCompCity, setNewCompCity] = useState('');
  const [newCompanyProfile, setNewCompanyProfile] = useState({});
  const [compAdminName, setCompAdminName] = useState('');
  const [compAdminLoginId, setCompAdminLoginId] = useState('');
  const [compAdminEmail, setCompAdminEmail] = useState('');
  const [compAdminPassword, setCompAdminPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [apiConnected, setApiConnected] = useState(false);

  useEffect(() => {
    fetchCompanies(prefill.companyCode);
  }, []);

  const fetchCompanies = async (preferredCode = '') => {
    try {
      const response = await fetch(`${API_BASE}/companies/active`);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          setCompanies(data);
          const matched = preferredCode
            ? data.find((c) => c.code.toUpperCase() === preferredCode.toUpperCase())
            : null;
          setSelectedCompanyId(matched ? String(matched.id) : (isErpDemoMode() && data.length === 1 ? String(data[0].id) : ''));
          setCompanyLinkNotice(preferredCode && !matched
            ? 'The linked company is unavailable. Select an enabled company or contact HR Groups.'
            : '');
          setApiConnected(true);
          return;
        }
      }
      throw new Error('API returned empty or invalid data');
    } catch {
      setCompanies([]);
      setSelectedCompanyId('');
      setApiConnected(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setPassword('');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!loginId.trim() || !password) {
      setErrorMessage('Please enter both Login ID and password.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId: selectedCompanyId ? Number(selectedCompanyId) : null,
          loginId: loginId.trim(),
          password
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        onLoginSuccess(data);
      } else {
        setErrorMessage(data.message || 'Invalid credentials or account awaiting Admin approval.');
      }
    } catch {
      setErrorMessage('Cannot connect to the ERP backend.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!selectedCompanyId) {
      setErrorMessage('Please select a company organization.');
      return;
    }
    if (!fullName.trim() || !loginId.trim() || !password) {
      setErrorMessage('Full Name, Login ID, and Password are required.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId: Number(selectedCompanyId),
          name: fullName.trim(),
          loginId: loginId.trim(),
          email: workEmail.trim(),
          password,
          role: requestedRole
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setSuccessMessage(data.message);
        setPassword('');
        setFullName('');
        setWorkEmail('');
      } else {
        setErrorMessage(data.message || 'Could not submit sign up request.');
      }
    } catch {
      setErrorMessage('Cannot connect to the ERP backend.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!selectedCompanyId || !loginId.trim() || !newPassword) {
      setErrorMessage('Company, Login ID, and Desired New Password are required.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId: Number(selectedCompanyId),
          loginId: loginId.trim(),
          newPassword,
          reason: resetReason.trim()
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setSuccessMessage(data.message);
        setNewPassword('');
        setResetReason('');
      } else {
        setErrorMessage(data.message || 'Could not submit password reset request.');
      }
    } catch {
      setErrorMessage('Cannot connect to the ERP backend.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterCompany = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!newCompCode.trim() || !newCompName.trim() || !compAdminLoginId.trim() || !compAdminPassword) {
      setErrorMessage('Company Code, Company Name, Admin Login ID, and Admin Password are required.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE}/companies/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newCompanyProfile,
          code: newCompCode.trim().toUpperCase(),
          name: newCompName.trim(),
          city: newCompCity.trim(),
          adminName: compAdminName.trim() || `${newCompName.trim()} Admin`,
          adminLoginId: compAdminLoginId.trim(),
          adminEmail: compAdminEmail.trim(),
          adminPassword: compAdminPassword
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        await fetchCompanies(data.active ? data.company?.code : '');
        setLoginId(data.created ? compAdminLoginId.trim() : '');
        setNewCompanyProfile({});
        setCompAdminPassword('');
        setSuccessMessage(data.message);
        setMode('login');
      } else {
        setErrorMessage(data.message || 'Could not register company.');
      }
    } catch {
      setErrorMessage('Cannot connect to the ERP backend.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span className="badge-pill">
            {apiConnected ? '🟢 Live ERP API' : '🔴 ERP API Offline'}
          </span>
          <button type="button" className="theme-toggle-btn" onClick={onToggleTheme}>
            {theme === 'light' ? '🌙 Night Mode' : '☀️ Day Mode'}
          </button>
        </div>

        <div className="brand-header">
          <div className="brand-badge">HR GROUPS</div>
          <h1 className="brand-title">{heading}</h1>
          <p className="brand-subtitle">
            {mode === 'login' && 'Sign in with your Login ID and password'}
            {mode === 'signup' && 'Create a new ERP Login ID (requires Admin approval)'}
            {mode === 'forgot' && 'Request a Password Reset (requires Admin approval)'}
            {mode === 'register-company' && 'Register a new Company for ERP & Quotations'}
          </p>
        </div>

        {isErpDemoMode() ? (
          <div style={{ marginBottom: 14, padding: '10px 12px', borderRadius: 10, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.4)', fontSize: '12.5px' }}>
            <div style={{ fontWeight: 800, color: '#f59e0b', marginBottom: 6 }}>🧪 DEMO MODE ACTIVE (Fictional Data · Port 4311)</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="btn-secondary" style={{ fontSize: '11.5px', padding: '4px 8px' }} onClick={() => { if (companies[0]) setSelectedCompanyId(String(companies[0].id)); setLoginId('admin'); setPassword('demo123'); }}>Admin (demo123)</button>
              <button type="button" className="btn-secondary" style={{ fontSize: '11.5px', padding: '4px 8px' }} onClick={() => { if (companies[0]) setSelectedCompanyId(String(companies[0].id)); setLoginId('sales'); setPassword('demo123'); }}>Sales (demo123)</button>
              <button type="button" className="btn-secondary" style={{ fontSize: '11.5px', padding: '4px 8px' }} onClick={() => { if (companies[0]) setSelectedCompanyId(String(companies[0].id)); setLoginId('service'); setPassword('demo123'); }}>Service (demo123)</button>
            </div>
          </div>
        ) : (
          ['localhost','127.0.0.1'].includes(window.location.hostname) && <a href="/api/demo/open" target="_blank" rel="noopener noreferrer" style={{display:'block', textAlign:'center', marginBottom:14}}>Demo Mode ↗</a>
        )}
          {/* Sign In / Sign Up / Forgot / Register Company Switcher */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => switchMode('signup')}
          >
            Sign Up
          </button>
        </div>

        {errorMessage && (
          <div className="alert-box alert-danger">
            <span>⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            className="alert-box"
            style={{
              background: 'rgba(16,185,129,0.16)',
              border: '1px solid #10b981',
              color: 'var(--positive-ink)',
              marginBottom: '14px'
            }}
          >
            <span>✅</span>
            <span>{successMessage}</span>
          </div>
        )}

        {mode !== 'register-company' && (
          <div className="form-group">
            <div className="form-label">
              <label htmlFor="erp-company">Company / Organization</label>
              <button
                type="button"
                onClick={() => switchMode('register-company')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--link-ink)',
                  fontSize: '12px',
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                + Register Company
              </button>
            </div>
            <select
              id="erp-company"
              aria-describedby={companyLinkNotice ? 'erp-company-notice' : undefined}
              className="select-field"
              value={selectedCompanyId}
              onChange={(event) => {
                setSelectedCompanyId(event.target.value);
                setCompanyLinkNotice('');
                setPassword('');
                setErrorMessage('');
              }}
            >
              <option value="">{mode === 'login' ? 'Select a company (optional)' : 'Select a company'}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}{c.city ? ' — ' + c.city : ''} ({c.code})
                </option>
              ))}
            </select>
            {companyLinkNotice && <p className="form-label" id="erp-company-notice" role="status">{companyLinkNotice}</p>}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Login ID / Work Email</label>
              <input
                type="text"
                className="input-field"
                placeholder="Enter your Login ID (e.g. admin or EMP001)"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <div className="form-label">
                <span>Password</span>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--notice-ink)',
                    fontSize: '12px',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  Forgot Password?
                </button>
              </div>
              <div className="input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button type="submit" className="submit-btn" disabled={isLoading}>
              {isLoading ? 'Authenticating...' : 'Sign In to ERP'}
            </button>
          </form>
        )}

        {mode === 'signup' && (
          <form onSubmit={handleSignup}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Rahul Patil"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Create Login ID</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. rahul.patil or MCE-SALES-01"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Work Email (Optional)</label>
              <input
                type="email"
                className="input-field"
                placeholder="e.g. rahul@company.com"
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Department / Role</label>
              <select
                className="select-field"
                value={requestedRole}
                onChange={(e) => setRequestedRole(e.target.value)}
              >
                <option value="ROLE_SALES">Sales Executive</option>
                <option value="ROLE_SERVICE">Service Team</option>
                <option value="ROLE_OPERATIONS_MANAGER">Operations Manager</option>
                <option value="ROLE_DESIGN">Design / Engineering</option>
                <option value="ROLE_ACCOUNTS">Accounts</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Create Password</label>
              <div className="input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field"
                  placeholder="Minimum 4 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button type="submit" className="submit-btn" disabled={isLoading}>
              {isLoading ? 'Submitting Request...' : 'Request Account Approval'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword}>
            <div className="form-group">
              <label className="form-label">Your Login ID / Work Email</label>
              <input
                type="text"
                className="input-field"
                placeholder="Enter your existing Login ID"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="Enter desired new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Reason / Note for Admin (Optional)</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Forgot password, please approve reset"
                value={resetReason}
                onChange={(e) => setResetReason(e.target.value)}
              />
            </div>

            <button type="submit" className="submit-btn" disabled={isLoading}>
              {isLoading ? 'Sending to Admin...' : 'Submit Reset for Admin Approval'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ width: '100%', marginTop: '8px' }}
              onClick={() => switchMode('login')}
            >
              ← Back to Sign In
            </button>
          </form>
        )}

        {mode === 'register-company' && (
          <form onSubmit={handleRegisterCompany}>
            <div className="form-group">
              <label className="form-label">Company Code</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. ACME-CRANES"
                value={newCompCode}
                onChange={(e) => setNewCompCode(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Company Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Acme Industrial Cranes Pvt Ltd"
                value={newCompName}
                onChange={(e) => setNewCompName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">City</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Pune"
                value={newCompCity}
                onChange={(e) => setNewCompCity(e.target.value)}
              />
            </div>

            <CompanyBrandingFields
              profile={newCompanyProfile}
              onChange={(changes) => setNewCompanyProfile((current) => ({ ...current, ...changes }))}
              includeContact
            />

            <div className="form-group">
              <label className="form-label">Company Admin Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Suresh Kulkarni"
                value={compAdminName}
                onChange={(e) => setCompAdminName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Admin Login ID</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. acme.admin"
                value={compAdminLoginId}
                onChange={(e) => setCompAdminLoginId(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Admin Email (Optional)</label>
              <input
                type="email"
                className="input-field"
                placeholder="e.g. admin@acme.com"
                value={compAdminEmail}
                onChange={(e) => setCompAdminEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Admin Password</label>
              <input
                type="password"
                className="input-field"
                placeholder="Create Admin password"
                value={compAdminPassword}
                onChange={(e) => setCompAdminPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="submit-btn" disabled={isLoading}>
              {isLoading ? 'Registering Company...' : 'Register Company for ERP'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ width: '100%', marginTop: '8px' }}
              onClick={() => switchMode('login')}
            >
              ← Back to Sign In
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
