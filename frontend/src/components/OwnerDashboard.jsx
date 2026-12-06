import { useEffect, useState } from 'react';
import OwnerCompanyDetails from './OwnerCompanyDetails';

const COMPANIES_API = '/api/companies/registered';

async function companyRequest(token, path = '', { body, method = 'GET', signal } = {}) {
  const response = await fetch(COMPANIES_API + path, {
    method,
    headers: { Authorization: 'Bearer ' + token, ...(body && { 'Content-Type': 'application/json' }) },
    body: body ? JSON.stringify(body) : undefined,
    signal
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Could not complete the company request.');
  return data;
}

export default function OwnerDashboard({ userSession, onLogout }) {
  const [companies, setCompanies] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [editing, setEditing] = useState(null);
  const token = userSession.token;

  useEffect(() => {
    const request = new AbortController();
    async function loadCompanies() {
      try {
        const data = await companyRequest(token, '', { signal: request.signal });
        if (!request.signal.aborted) setCompanies(data);
      } catch (failure) {
        if (!request.signal.aborted) setError(failure.message);
      }
    }
    loadCompanies();
    return () => request.abort();
  }, [token]);

  async function changeAccess(company) {
    if (savingId !== null) return;
    if (company.active && !window.confirm('Suspend ERP access for ' + company.name + '? Their users will lose ERP access.')) return;
    setNotice('');
    setError('');
    setSavingId(company.id);
    try {
      const data = await companyRequest(token, '/' + company.id + '/access', {
        method: 'PUT',
        body: { active: !company.active }
      });
      updateCompany(data);
      setNotice('ERP access ' + (data.active ? 'enabled' : 'suspended') + ' for ' + data.name + '.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSavingId(null);
    }
  }

  function updateCompany(company) {
    setCompanies((current) => [...(current || []).filter((row) => row.id !== company.id), company]
      .sort((first, second) => first.name.localeCompare(second.name)));
  }

  async function openDetails(company) {
    setNotice('');
    setError('');
    setSavingId(company.id);
    try {
      setEditing({ record: await companyRequest(token, '/' + company.id) });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="dashboard-container">
      <header className="dash-header">
        <div>
          <div className="brand-badge">HR GROUPS</div>
          <h1 className="dash-title">ERP Owner Console</h1>
        </div>
        <button type="button" className="btn-secondary" onClick={onLogout}>Sign Out</button>
      </header>
      <section className="info-card">
        <div className="card-head-row">
          <h2>Registered Companies</h2>
          {!editing && (
            <button type="button" className="btn-secondary" disabled={savingId !== null}
              onClick={() => { setEditing({ record: null }); setNotice(''); setError(''); }}>
              Add Company
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {!companies && !error && <p role="status">Loading registered companies…</p>}
        {companies?.length === 0 && <p>No companies registered yet.</p>}
        {companies?.length > 0 && (
          <div className="table-scroll">
            <table className="quotes-table">
              <thead>
                <tr><th>Company</th><th>Code</th><th>City</th><th>ERP access</th><th>Details</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {companies.map((company) => (
                  <tr key={company.id}>
                    <td>{company.name}</td>
                    <td>{company.code}</td>
                    <td>{company.city}</td>
                    <td>{company.active ? 'Enabled' : 'Disabled'}</td>
                    <td>{company.verifiedAt ? 'Verified' : 'Awaiting review'}</td>
                    <td style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button type="button" className="btn-secondary" disabled={savingId !== null || Boolean(editing)}
                        aria-label={'View details for ' + company.name} onClick={() => openDetails(company)}>
                        View / Edit
                      </button>
                      <button type="button" className="btn-secondary" disabled={savingId !== null || Boolean(editing)}
                        aria-label={(company.active ? 'Suspend access for ' : 'Enable access for ') + company.name}
                        onClick={() => changeAccess(company)}>
                        {savingId === company.id ? 'Saving…' : company.active ? 'Suspend Access' : 'Enable Access'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {editing && (
        <OwnerCompanyDetails key={editing.record?.company.id || 'new'} record={editing.record}
          request={(path, options) => companyRequest(token, path, options)}
          onSaved={(detail, message) => {
            updateCompany(detail.company);
            setEditing({ record: detail });
            setNotice(message);
          }}
          onClose={() => setEditing(null)} />
      )}
    </main>
  );
}
