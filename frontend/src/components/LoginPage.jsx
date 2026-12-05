import React, { useState, useEffect } from 'react';

const FALLBACK_COMPANIES = [
  { id: 1, code: 'MCE-CRANES', name: 'Malgudi Heavy Cranes Pvt Ltd', city: 'Bengaluru' },
  { id: 2, code: 'MCE-SPARES', name: 'Malgudi Industrial Spares Ltd', city: 'Chennai' },
  { id: 3, code: 'MCE-AUTO', name: 'Malgudi Automation & Systems', city: 'Hyderabad' }
];

export default function LoginPage({ onLoginSuccess, theme = 'dark', onToggleTheme }) {
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [apiConnected, setApiConnected] = useState(false);

  // Fetch active companies on mount
  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/companies/active');
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          setCompanies(data);
          setSelectedCompanyId(String(data[0].id));
          setApiConnected(true);
          return;
        }
      }
      throw new Error('API returned empty or invalid data');
    } catch (err) {
      // Graceful fallback so live interview demos never get stuck
      setCompanies(FALLBACK_COMPANIES);
      setSelectedCompanyId(String(FALLBACK_COMPANIES[0].id));
      setApiConnected(false);
    }
  };

  const handleQuickFill = (compCode, userEmail, userPass) => {
    const comp = companies.find((c) => c.code === compCode) || companies[0];
    if (comp) {
      setSelectedCompanyId(String(comp.id));
    }
    setEmail(userEmail);
    setPassword(userPass);
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedCompanyId) {
      setErrorMessage('Please select a company organization.');
      return;
    }
    if (!email.trim() || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8080/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId: Number(selectedCompanyId),
          email: email.trim(),
          password: password
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        onLoginSuccess(data);
      } else {
        setErrorMessage(data.message || 'Invalid credentials for selected company.');
      }
    } catch (err) {
      // If Spring Boot backend is offline during frontend-only review:
      // Allow fallback simulation with valid test credentials
      const selectedComp = companies.find((c) => String(c.id) === String(selectedCompanyId));
      if (email === 'admin@malgudi.com' && password === 'admin123') {
        onLoginSuccess({
          success: true,
          message: 'Login successful (Offline Simulation)',
          token: 'ERP-TOKEN-DEMO-XYZ789',
          userId: 1,
          name: 'Aditya Sharma',
          email: 'admin@malgudi.com',
          role: 'ROLE_ADMIN',
          companyId: selectedComp?.id || 1,
          companyCode: selectedComp?.code || 'MCE-CRANES',
          companyName: selectedComp?.name || 'Malgudi Heavy Cranes Pvt Ltd'
        });
      } else {
        setErrorMessage('Cannot connect to backend server (http://localhost:8080). Make sure Spring Boot is running or use test credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
          <button type="button" className="theme-toggle-btn" onClick={onToggleTheme}>
            {theme === 'light' ? '🌙 Night Mode' : '☀️ Day Mode'}
          </button>
        </div>
        <div className="brand-header">
          <div className="brand-badge">Enterprise ERP Portal</div>
          <h1 className="brand-title">Malgudi ERP</h1>
          <p className="brand-subtitle">Select organization & sign in to your workspace</p>
        </div>

        {errorMessage && (
          <div className="alert-box alert-danger">
            <span>⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Multi-Company Selection */}
          <div className="form-group">
            <div className="form-label">
              <span>Company / Organization</span>
              <span className="badge-pill">
                {apiConnected ? '🟢 Live API' : '🟡 Standby Mode'}
              </span>
            </div>
            <select
              className="select-field"
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.code}] {c.name} ({c.city})
                </option>
              ))}
            </select>
          </div>

          {/* Email Address */}
          <div className="form-group">
            <label className="form-label">Work Email</label>
            <input
              type="email"
              className="input-field"
              placeholder="e.g. admin@malgudi.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* Password */}
          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="Enter your security password"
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

        {/* Quick Fill for Interviewers */}
        <div className="demo-accounts">
          <div className="demo-title">Interview Demo Accounts (Click to autofill)</div>
          <div className="demo-chips">
            <button
              type="button"
              className="demo-chip"
              onClick={() => handleQuickFill('MCE-CRANES', 'admin@malgudi.com', 'admin123')}
            >
              <span className="chip-user">👤 Admin (Aditya Sharma)</span>
              <span className="chip-company">Malgudi Heavy Cranes</span>
            </button>
            <button
              type="button"
              className="demo-chip"
              onClick={() => handleQuickFill('MCE-CRANES', 'ops@malgudi.com', 'ops123')}
            >
              <span className="chip-user">👤 Ops Manager (Pooja Verma)</span>
              <span className="chip-company">Malgudi Heavy Cranes</span>
            </button>
            <button
              type="button"
              className="demo-chip"
              onClick={() => handleQuickFill('MCE-SPARES', 'spares.admin@malgudi.com', 'spares123')}
            >
              <span className="chip-user">👤 Spares Admin (Karthik Raja)</span>
              <span className="chip-company">Malgudi Spares Ltd</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
