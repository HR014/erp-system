import { useState } from 'react';
import CompanyProfileFields from './CompanyProfileFields';

const demoProfile = {
  code: 'DEMO-INDUSTRIAL',
  name: 'Demo Industrial Services',
  city: 'Pune',
  address: 'Sample Industrial Estate, Pune',
  email: 'office@demo-industrial.example',
  website: 'demo-industrial.example',
  introduction: 'Sample introduction for a company that provides industrial equipment and maintenance services.'
};

export default function OwnerCompanyDetails({ record, request, onSaved, onClose }) {
  const [profile, setProfile] = useState(record?.profile || {});
  const [admin, setAdmin] = useState({ adminName: '', adminLoginId: '', adminEmail: '', adminPassword: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const current = record?.company;
  const changed = record && JSON.stringify(profile) !== JSON.stringify(record.profile);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const detail = current
        ? await request('/' + current.id, { method: 'PUT', body: profile })
        : await request('', { method: 'POST', body: { profile, ...admin } });
      setProfile(detail.profile);
      setAdmin({ adminName: '', adminLoginId: '', adminEmail: '', adminPassword: '' });
      onSaved(detail, current ? 'Company details saved.' : 'Company added. Enable ERP access when it is ready.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setError('');
    try {
      const detail = await request('/' + current.id + '/verification', { method: 'PUT', body: profile });
      onSaved(detail, 'Company details marked as verified.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="info-card" aria-labelledby="owner-company-heading">
      <div className="card-head-row">
        <h2 id="owner-company-heading">{current ? current.name : 'Add Company'}</h2>
        <button type="button" className="btn-secondary" disabled={busy} onClick={onClose}>Close</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {current && (
        <p>{current.verifiedAt ? 'Details verified on ' + new Date(current.verifiedAt).toLocaleString() : 'Details awaiting review'}</p>
      )}
      <form onSubmit={save}>
        <fieldset disabled={busy} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
          {!current && (
            <button type="button" className="btn-secondary" style={{ marginBottom: 12 }}
              onClick={() => setProfile((previous) => ({ ...previous, ...demoProfile }))}>
              Use Demo Details
            </button>
          )}
          <CompanyProfileFields profile={profile}
            onChange={(changes) => setProfile((previous) => ({ ...previous, ...changes }))}
            newCompany={!current} />
          {!current && (
            <>
              <h3>Initial Company Administrator</h3>
              <div className="form-row-2">
                <label className="form-group">Admin name
                  <input className="input-field" value={admin.adminName} maxLength={255}
                    onChange={(event) => setAdmin({ ...admin, adminName: event.target.value })} />
                </label>
                <label className="form-group">Admin Login ID
                  <input className="input-field" value={admin.adminLoginId} autoComplete="off" required maxLength={255}
                    onChange={(event) => setAdmin({ ...admin, adminLoginId: event.target.value })} />
                </label>
                <label className="form-group">Admin email
                  <input className="input-field" value={admin.adminEmail} type="email" maxLength={255}
                    onChange={(event) => setAdmin({ ...admin, adminEmail: event.target.value })} />
                </label>
                <label className="form-group">Initial password
                  <input className="input-field" value={admin.adminPassword} type="password"
                    minLength={8} maxLength={256} autoComplete="new-password" required
                    onChange={(event) => setAdmin({ ...admin, adminPassword: event.target.value })} />
                </label>
              </div>
            </>
          )}
          {current && (
            <>
              <h3>Company Administrators</h3>
              {record.admins.length ? (
                <div className="table-scroll">
                  <table className="quotes-table">
                    <thead><tr><th>Name</th><th>Login ID</th><th>Email</th><th>Status</th></tr></thead>
                    <tbody>
                      {record.admins.map((user) => (
                        <tr key={user.loginId || user.email}>
                          <td>{user.name}</td><td>{user.loginId}</td><td>{user.email}</td><td>{user.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p>No administrator found for this company.</p>}
            </>
          )}
          <div className="card-head-row" style={{ marginTop: 12 }}>
            <button type="submit" className="btn-secondary" disabled={Boolean(current && !changed)}>
              {current ? 'Save Company Details' : 'Add Company'}
            </button>
            {current && !current.verifiedAt && (
              <button type="button" className="btn-secondary" onClick={verify} disabled={changed}>
                Mark Details Verified
              </button>
            )}
          </div>
        </fieldset>
      </form>
    </section>
  );
}
