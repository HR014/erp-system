import React, { useState, useEffect } from 'react';
import LoginPage from './components/LoginPage';
import DashboardView from './components/DashboardView';
import OwnerDashboard from './components/OwnerDashboard';
import './styles.css';

function getLeadFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const customer = params.get('customer');
  if (!customer) return null;
  return {
    leadRef: params.get('leadRef') || 'HUB',
    customerName: customer,
    contactPerson: params.get('contact') || '',
    location: params.get('location') || '',
    state: params.get('state') || '',
    productType: params.get('product') || 'EOT Crane',
    remarks: params.get('remarks') || '',
    expectedValue: params.get('value') || 0
  };
}

const normalizeCompanyName = (name, companyCode) => {
  const raw = String(name || '').trim();
  if (companyCode === 'DEMO-CRANES' || /\bmag(?:l?udi|udi)\b/i.test(raw)) {
    return raw ? raw.replace(/\bmag(?:l?udi|udi)\b/gi, 'DemoWorks') : 'DemoWorks Cranes and Equipments Pvt. Ltd.';
  }
  return raw;
};

export default function App() {
  const [session, setSession] = useState(null);
  const [initialLead, setInitialLead] = useState(() => getLeadFromUrl());
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme);
  useEffect(() => {
    const syncTheme = () => setTheme(document.documentElement.dataset.theme);
    window.addEventListener('clockthemechange', syncTheme);
    syncTheme();
    return () => window.removeEventListener('clockthemechange', syncTheme);
  }, []);

  const toggleTheme = window.toggleClockTheme;

  useEffect(() => {
    const saved = sessionStorage.getItem('erp_session');
    if (saved) {
      try {
        const storedSession = JSON.parse(saved);
        const linkedCompany = new URLSearchParams(window.location.search).get('companyCode');
        if (!linkedCompany || storedSession?.companyCode?.toUpperCase() === linkedCompany.trim().toUpperCase()) {
          setSession(storedSession);
        }
      } catch {
        sessionStorage.removeItem('erp_session');
      }
    }
  }, []);

  const sessionToken = session?.token;
  useEffect(() => {
    if (!sessionToken) return;
    const request = new AbortController();

    async function refreshCompanyProfile() {
      try {
        const response = await fetch('/api/companies/quotation-profile', {
          headers: { Authorization: `Bearer ${sessionToken}` },
          signal: request.signal
        });
        if (response.status === 401 || response.status === 403) {
          if (!request.signal.aborted) {
            sessionStorage.removeItem('erp_session');
            setSession(null);
          }
          return;
        }
        if (!response.ok) return;
        const profile = await response.json();
        if (request.signal.aborted) return;
        setSession((current) => {
          if (current?.token !== sessionToken) return current;
          const normalizedName = normalizeCompanyName(profile.name, current?.companyCode);
          return { ...current, companyName: normalizedName, companyProfile: { ...profile, name: normalizedName } };
        });
      } catch {
        // The signed-in session retains its last known profile when the API is unavailable.
      }
    }

    refreshCompanyProfile();
    return () => request.abort();
  }, [sessionToken]);

  const handleLoginSuccess = (userData) => {
    const url = new URL(window.location.href);
    const linkedCompany = url.searchParams.get('companyCode');
    if (linkedCompany) {
      if (linkedCompany.trim().toUpperCase() !== userData.companyCode?.toUpperCase()) {
        setInitialLead(null);
      }
      url.searchParams.delete('companyCode');
      window.history.replaceState(window.history.state, '', url);
    }
    const normalizedUser = {
      ...userData,
      companyName: normalizeCompanyName(userData.companyName, userData.companyCode),
      ...(userData.companyProfile
        ? { companyProfile: { ...userData.companyProfile, name: normalizeCompanyName(userData.companyProfile.name, userData.companyCode) } }
        : {})
    };
    setSession(normalizedUser);
    sessionStorage.setItem('erp_session', JSON.stringify(normalizedUser));
  };

  const handleLogout = () => {
    setSession(null);
    sessionStorage.removeItem('erp_session');
  };

  if (session?.role === 'ROLE_PLATFORM_OWNER') {
    return <OwnerDashboard userSession={session} onLogout={handleLogout} />;
  }

  return session ? (
    <DashboardView
      userSession={session}
      initialLead={initialLead}
      theme={theme}
      onToggleTheme={toggleTheme}
      onClearInitialLead={() => setInitialLead(null)}
      onLogout={handleLogout}
      onCompanyProfileChange={(profile) => handleLoginSuccess({ ...session, companyName: profile.name, companyProfile: profile })}
    />
  ) : (
    <LoginPage onLoginSuccess={handleLoginSuccess} theme={theme} onToggleTheme={toggleTheme} />
  );
}
