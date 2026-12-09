import { useEffect, useState } from 'react';
import CompanyProfileFields from './CompanyProfileFields';

const PROFILE_API = '/api/companies/profile';

export default function CompanySettings({ userSession, onCompanyProfileChange, onSwitchCompany }) {
  const [profile, setProfile] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const authorization = `Bearer ${userSession.token || ''}`;

  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    setProfile(null);
    setMessage('');
    async function loadProfile() {
      try {
        const response = await fetch(PROFILE_API, {
          headers: { Authorization: authorization }, signal: request.signal
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not load company details.');
        setProfile(data);
      } catch (error) {
        if (!request.signal.aborted) setMessage(error.message || 'Could not load company details.');
      } finally {
        if (!request.signal.aborted) setLoading(false);
      }
    }
    loadProfile();
    return () => request.abort();
  }, [authorization]);

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch(PROFILE_API, {
        method: 'PUT',
        headers: { Authorization: authorization, 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not save company details.');
      setProfile(data);
      onCompanyProfileChange(data);
      setMessage('Company details saved.');
    } catch (error) {
      setMessage(error.message || 'Could not save company details.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="info-card">
      <div className="card-head-row">
        <h2>Company Settings</h2>
        <button type="button" className="btn-secondary" onClick={onSwitchCompany} disabled={saving}>
          Switch Company
        </button>
      </div>
      {loading && <p role="status">Loading company details...</p>}
      {message && <p role="status">{message}</p>}
      {profile && (
        <form onSubmit={save}>
          <fieldset disabled={saving} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
            <CompanyProfileFields profile={profile} onChange={(changes) => setProfile((current) => ({ ...current, ...changes }))} />
            <button type="submit" className="btn-secondary">{saving ? 'Saving...' : 'Save Company Details'}</button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
