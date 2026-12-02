import React, { useState, useEffect } from 'react';
import LoginPage from './components/LoginPage';
import DashboardView from './components/DashboardView';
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

export default function App() {
  const [session, setSession] = useState(null);
  const [initialLead, setInitialLead] = useState(() => getLeadFromUrl());

  useEffect(() => {
    const saved = sessionStorage.getItem('erp_session');
    if (saved) {
      try {
        setSession(JSON.parse(saved));
      } catch {
        sessionStorage.removeItem('erp_session');
      }
    }
  }, []);

  const handleLoginSuccess = (userData) => {
    setSession(userData);
    sessionStorage.setItem('erp_session', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setSession(null);
    sessionStorage.removeItem('erp_session');
  };

  return session ? (
    <DashboardView
      userSession={session}
      initialLead={initialLead}
      onClearInitialLead={() => setInitialLead(null)}
      onLogout={handleLogout}
    />
  ) : (
    <LoginPage onLoginSuccess={handleLoginSuccess} />
  );
}
