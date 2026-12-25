import React, { useState, useEffect, useCallback } from 'react';
import { getHubApiBase, hubFetch } from '../utils/hubConfig';

const API_BASE = '/api';

const MODULE_OPTIONS = [
  { id: 'home', label: 'Home & Insights' },
  { id: 'quotations', label: 'Quotation Generator' },
  { id: 'costing', label: 'Costing / Working Engine' },
  { id: 'overview', label: 'Session & Architecture' }
];
const ALL_MODULE_IDS = MODULE_OPTIONS.map((m) => m.id);

const EMPTY_USER = {
  name: '',
  loginId: '',
  email: '',
  password: '',
  role: 'ROLE_SALES',
  allowedModules: ALL_MODULE_IDS.join(',')
};

const ROLE_OPTIONS = [
  { value: 'ROLE_SALES', label: 'Sales Executive' },
  { value: 'ROLE_SERVICE', label: 'Service Team' },
  { value: 'ROLE_OPERATIONS_MANAGER', label: 'Operations Manager' },
  { value: 'ROLE_DESIGN', label: 'Design / Engineering' },
  { value: 'ROLE_ACCOUNTS', label: 'Accounts' },
  { value: 'ROLE_ADMIN', label: 'Company Admin' }
];

export default function AdminApprovalsPanel({ userSession, onPendingCountChange }) {
  const [users, setUsers] = useState([]);
  const [editor, setEditor] = useState(null);
  const [savingUser, setSavingUser] = useState(false);
  const authorization = `Bearer ${userSession.token || ''}`;
  const [passwordResets, setPasswordResets] = useState([]);
  const [roleOverrides, setRoleOverrides] = useState({});
  const [tempPasswords, setTempPasswords] = useState({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [salesQuotDir, setSalesQuotDir] = useState('');
  const [serviceQuotDir, setServiceQuotDir] = useState('');
  const [quotCounts, setQuotCounts] = useState({ sales: 0, service: 0 });
  const [quotFolderMsg, setQuotFolderMsg] = useState('');
  const hubApiBase = getHubApiBase();

  const loadQuotationFolders = useCallback(async () => {
    try {
      const res = await hubFetch(`${hubApiBase}/admin/quotation-folders`);
      const data = await res.json();
      if (res.ok && data.success) {
        setSalesQuotDir(data.salesQuotationDir || '');
        setServiceQuotDir(data.serviceQuotationDir || '');
        setQuotCounts({ sales: data.salesCount || 0, service: data.serviceCount || 0 });
      }
    } catch {}
  }, [hubApiBase]);

  const saveQuotationFolders = async (e) => {
    e.preventDefault();
    setQuotFolderMsg('Saving folder paths...');
    try {
      const res = await hubFetch(`${hubApiBase}/admin/quotation-folders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ salesQuotationDir: salesQuotDir.trim(), serviceQuotationDir: serviceQuotDir.trim() })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to save folder paths');
      setQuotCounts({ sales: data.salesCount || 0, service: data.serviceCount || 0 });
      setQuotFolderMsg('✅ Saved Sales & Service quotation folder paths.');
    } catch (err) {
      setQuotFolderMsg('❌ ' + (err.message || 'Could not save folders'));
    }
  };

  const syncOfflineQuotationFolders = async () => {
    setQuotFolderMsg('⏳ Syncing offline PDFs from Sales & Service folders...');
    try {
      const res = await hubFetch(`${hubApiBase}/admin/quotation-folders/sync`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Sync failed');
      setQuotFolderMsg(`✅ Scanned ${data.scanned} PDFs and linked ${data.linked} lead(s) in BI Hub.`);
    } catch (err) {
      setQuotFolderMsg('❌ ' + (err.message || 'Sync failed'));
    }
  };

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/admin/overview?companyId=${encodeURIComponent(userSession.companyId)}`,
        { headers: { Authorization: authorization } }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        loadQuotationFolders();
        const uList = data.users || [];
        const rList = data.passwordResets || [];
        setUsers(uList);
        setPasswordResets(rList);
        if (onPendingCountChange) {
          const pendingU = uList.filter((u) => u.status === 'PENDING').length;
          const pendingR = rList.filter((r) => r.status === 'PENDING').length;
          onPendingCountChange(pendingU + pendingR);
        }
      } else {
        setFeedback({ type: 'error', text: res.status === 401 ? 'Sign out and sign in again to manage users.' : data.message || 'Failed to load admin approvals.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Cannot reach the ERP backend.' });
    } finally {
      setLoading(false);
    }
  }, [userSession.companyId, authorization, onPendingCountChange]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleUserAction = async (targetUserId, action) => {
    setFeedback({ type: '', text: '' });
    try {
      const res = await fetch(`${API_BASE}/admin/users/${targetUserId}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authorization },
        body: JSON.stringify({
          role: roleOverrides[targetUserId] || undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        loadQuotationFolders();
        setFeedback({ type: 'success', text: data.message });
        loadOverview();
      } else {
        setFeedback({ type: 'error', text: data.message || 'Action failed.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while updating user.' });
    }
  };

  const handleResetAction = async (requestId, action) => {
    setFeedback({ type: '', text: '' });
    try {
      const res = await fetch(`${API_BASE}/admin/password-resets/${requestId}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authorization },
        body: JSON.stringify({
          newPassword: tempPasswords[requestId] || undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        loadQuotationFolders();
        setFeedback({ type: 'success', text: data.message });
        loadOverview();
      } else {
        setFeedback({ type: 'error', text: data.message || 'Action failed.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while updating password reset.' });
    }
  };

  const saveCompanyUser = async (event) => {
    event.preventDefault();
    if (!editor || savingUser) return;
    const { id, ...profile } = editor;
    setSavingUser(true);
    setFeedback({ type: '', text: '' });
    try {
      const response = await fetch(`${API_BASE}/users${id ? '/' + id : ''}`, {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authorization },
        body: JSON.stringify(profile)
      });
      if (!response.ok) throw new Error((await response.json()).message || 'Could not save user.');
      setEditor(null);
      setFeedback({ type: 'success', text: id ? 'User details updated.' : 'User added and approved.' });
      await loadOverview();
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not save user.' });
    } finally {
      setSavingUser(false);
    }
  };

  const toggleUserModule = async (u, moduleId) => {
    if (savingUser || u.role === 'ROLE_ADMIN') return;
    const raw = String(u.allowedModules || '').trim();
    const current = raw
      ? raw.split(',').map((s) => s.trim()).filter(Boolean)
      : [...ALL_MODULE_IDS];
    const next = current.includes(moduleId)
      ? current.filter((id) => id !== moduleId)
      : [...new Set([...current, moduleId])];
    if (next.length === 0) {
      setFeedback({ type: 'error', text: `Keep at least 1 module enabled for ${u.name}.` });
      return;
    }
    const nextStr = next.join(',');
    setSavingUser(true);
    setFeedback({ type: '', text: '' });
    try {
      const response = await fetch(`${API_BASE}/users/${u.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: authorization },
        body: JSON.stringify({
          name: u.name || '',
          loginId: u.loginId || '',
          email: u.email || '',
          role: ROLE_OPTIONS.some((r) => r.value === u.role) ? u.role : 'ROLE_SALES',
          allowedModules: nextStr
        })
      });
      if (!response.ok) throw new Error((await response.json()).message || 'Could not update module access.');
      setUsers((prev) => prev.map((row) => (row.id === u.id ? { ...row, allowedModules: nextStr } : row)));
      setFeedback({ type: 'success', text: `Updated module access for ${u.name}.` });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not update module access.' });
    } finally {
      setSavingUser(false);
    }
  };

  const deleteCompanyUser = async (user) => {
    if (savingUser || user.id === userSession.userId) return;
    if (!window.confirm(`Delete the ERP account for ${user.name} (${user.loginId})?`)) return;
    setSavingUser(true);
    setFeedback({ type: '', text: '' });
    try {
      const response = await fetch(`${API_BASE}/users/${user.id}`, {
        method: 'DELETE',
        headers: { Authorization: authorization }
      });
      if (!response.ok) throw new Error((await response.json()).message || 'Could not delete user.');
      if (editor?.id === user.id) setEditor(null);
      setFeedback({ type: 'success', text: 'User deleted.' });
      await loadOverview();
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not delete user.' });
    } finally {
      setSavingUser(false);
    }
  };

  const pendingUsers = users.filter((u) => u.status === 'PENDING');
  const pendingResets = passwordResets.filter((r) => r.status === 'PENDING');

  const statusBadgeStyle = (status) => ({
    padding: '3px 9px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: 700,
    background:
      status === 'APPROVED'
        ? 'rgba(16,185,129,0.18)'
        : status === 'REJECTED'
        ? 'rgba(239,68,68,0.18)'
        : 'rgba(245,158,11,0.2)',
    color:
      status === 'APPROVED' ? '#34d399' : status === 'REJECTED' ? '#f87171' : '#fbbf24'
  });

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '20px' }}>🛡️ Admin Approvals & Access Control</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', opacity: 0.75 }}>
            Approve new ERP Login ID sign-ups and Forgot Password requests for {userSession.companyName}
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadOverview} disabled={loading}>
          {loading ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      {feedback.text && (
        <div
          className="alert-box"
          style={{
            background: feedback.type === 'success' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
            border: `1px solid ${feedback.type === 'success' ? '#10b981' : '#ef4444'}`,
            color: feedback.type === 'success' ? '#34d399' : '#fca5a5',
            padding: '10px 14px',
            borderRadius: '8px'
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Pending Account Sign-Ups */}
      <div className="info-card" style={{ padding: '18px' }}>
        <h3 style={{ marginTop: 0 }}>👤 Pending New Account Requests ({pendingUsers.length})</h3>
        {pendingUsers.length === 0 ? (
          <p style={{ opacity: 0.7, fontSize: '13px', margin: 0 }}>No pending account sign-up requests.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid rgba(148,163,184,0.25)' }}>
                  <th style={{ padding: '8px' }}>Name</th>
                  <th style={{ padding: '8px' }}>Login ID</th>
                  <th style={{ padding: '8px' }}>Email</th>
                  <th style={{ padding: '8px' }}>Assign Role</th>
                  <th style={{ padding: '8px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingUsers.map((u) => (
                  <tr key={u.id} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                    <td style={{ padding: '8px', fontWeight: 600 }}>{u.name}</td>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{u.loginId}</td>
                    <td style={{ padding: '8px' }}>{u.email || '—'}</td>
                    <td style={{ padding: '8px' }}>
                      <select
                        className="select-field"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                        value={roleOverrides[u.id] || u.role || 'ROLE_SALES'}
                        onChange={(e) => setRoleOverrides((prev) => ({ ...prev, [u.id]: e.target.value }))}
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: '8px', display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="tab-btn active"
                        style={{ padding: '5px 12px', fontSize: '12px', background: '#10b981', borderColor: '#10b981' }}
                        onClick={() => handleUserAction(u.id, 'approve')}
                      >
                        ✓ Approve
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '5px 12px', fontSize: '12px', color: 'var(--negative-ink)', borderColor: '#ef4444' }}
                        onClick={() => handleUserAction(u.id, 'reject')}
                      >
                        ✕ Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pending Password Reset Requests */}
      <div className="info-card" style={{ padding: '18px' }}>
        <h3 style={{ marginTop: 0 }}>🔑 Pending Forgot-Password Requests ({pendingResets.length})</h3>
        {pendingResets.length === 0 ? (
          <p style={{ opacity: 0.7, fontSize: '13px', margin: 0 }}>No pending password reset requests.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid rgba(148,163,184,0.25)' }}>
                  <th style={{ padding: '8px' }}>User</th>
                  <th style={{ padding: '8px' }}>Login ID</th>
                  <th style={{ padding: '8px' }}>Reason</th>
                  <th style={{ padding: '8px' }}>Override Password (Optional)</th>
                  <th style={{ padding: '8px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingResets.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                    <td style={{ padding: '8px', fontWeight: 600 }}>{r.userName}</td>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{r.loginId}</td>
                    <td style={{ padding: '8px' }}>{r.reason || '—'}</td>
                    <td style={{ padding: '8px' }}>
                      <input
                        type="text"
                        className="input-field"
                        style={{ padding: '4px 8px', fontSize: '12px', minWidth: '160px' }}
                        placeholder="Leave blank to use user's new password"
                        value={tempPasswords[r.id] || ''}
                        onChange={(e) => setTempPasswords((prev) => ({ ...prev, [r.id]: e.target.value }))}
                      />
                    </td>
                    <td style={{ padding: '8px', display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        className="tab-btn active"
                        style={{ padding: '5px 12px', fontSize: '12px', background: '#10b981', borderColor: '#10b981' }}
                        onClick={() => handleResetAction(r.id, 'approve')}
                      >
                        ✓ Approve Reset
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '5px 12px', fontSize: '12px', color: 'var(--negative-ink)', borderColor: '#ef4444' }}
                        onClick={() => handleResetAction(r.id, 'reject')}
                      >
                        ✕ Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Company Users Directory */}
      <div className="info-card" style={{ padding: '18px' }}>
        <div className="card-head-row">
          <h3>Company ERP Users ({users.length})</h3>
          <button type="button" className="btn-secondary" disabled={loading || savingUser}
            onClick={() => setEditor({ ...EMPTY_USER })}>Add User</button>
        </div>
        {editor && (
          <form onSubmit={saveCompanyUser}>
            <h4>{editor.id ? 'Edit User' : 'Add User'}</h4>
            <div className="form-row-3">
              <label className="form-group">Name
                <input className="input-field" required maxLength={255} value={editor.name}
                  onChange={(event) => setEditor({ ...editor, name: event.target.value })} />
              </label>
              <label className="form-group">Login ID
                <input className="input-field" required maxLength={255} value={editor.loginId}
                  onChange={(event) => setEditor({ ...editor, loginId: event.target.value })} />
              </label>
              <label className="form-group">Email (optional)
                <input type="email" className="input-field" maxLength={255} value={editor.email}
                  onChange={(event) => setEditor({ ...editor, email: event.target.value })} />
              </label>
            </div>
            <div className="form-row-2">
              <label className="form-group">User role
                <select className="select-field" value={editor.role} disabled={editor.id === userSession.userId}
                  onChange={(event) => setEditor({ ...editor, role: event.target.value })}>
                  {ROLE_OPTIONS.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
                </select>
              </label>
              {!editor.id && (
                <label className="form-group">Initial password
                  <input type="password" className="input-field" autoComplete="new-password"
                    required minLength={8} maxLength={128} value={editor.password}
                    onChange={(event) => setEditor({ ...editor, password: event.target.value })} />
                </label>
              )}
            </div>
            <div className="form-group" style={{ marginBottom: '12px' }}>
              <span className="form-label" style={{ display: 'block', marginBottom: '6px' }}>
                Module Access {editor.role === 'ROLE_ADMIN' ? '(Admins always have full access)' : '(Select allowed modules)'}
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {MODULE_OPTIONS.map((mod) => {
                  const currentList = String(editor.allowedModules || ALL_MODULE_IDS.join(','))
                    .split(',').map((s) => s.trim()).filter(Boolean);
                  const checked = editor.role === 'ROLE_ADMIN' || currentList.includes(mod.id);
                  return (
                    <label key={mod.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: editor.role === 'ROLE_ADMIN' ? 'not-allowed' : 'pointer', fontSize: '13px' }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={editor.role === 'ROLE_ADMIN'}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...new Set([...currentList, mod.id])]
                            : currentList.filter((id) => id !== mod.id);
                          if (next.length === 0) return;
                          setEditor({ ...editor, allowedModules: next.join(',') });
                        }}
                      />
                      {mod.label}
                    </label>
                  );
                })}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <button type="submit" className="btn-secondary" disabled={savingUser}>Save User</button>
              <button type="button" className="btn-secondary" disabled={savingUser} onClick={() => setEditor(null)}>Cancel</button>
            </div>
          </form>
        )}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid rgba(148,163,184,0.25)' }}>
                <th style={{ padding: '8px' }}>Name</th>
                <th style={{ padding: '8px' }}>Login ID</th>
                <th style={{ padding: '8px' }}>Email</th>
                <th style={{ padding: '8px' }}>Role</th>
                <th style={{ padding: '8px' }}>Module Access</th>
                <th style={{ padding: '8px' }}>Status</th>
                <th style={{ padding: '8px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const modRaw = String(u.allowedModules || '').trim();
                const activeMods = modRaw
                  ? modRaw.split(',').map((s) => s.trim()).filter(Boolean)
                  : [...ALL_MODULE_IDS];
                return (
                <tr key={u.id} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                  <td style={{ padding: '8px', fontWeight: 600 }}>{u.name}</td>
                  <td style={{ padding: '8px', fontFamily: 'monospace' }}>{u.loginId}</td>
                  <td style={{ padding: '8px' }}>{u.email || '—'}</td>
                  <td style={{ padding: '8px' }}>{u.role}</td>
                  <td style={{ padding: '8px', fontSize: '12px' }}>
                    {u.role === 'ROLE_ADMIN' ? (
                      <span style={{ color: 'var(--link-ink)', fontWeight: 600 }}>All Modules + Admin</span>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {MODULE_OPTIONS.map((mod) => {
                          const checked = activeMods.includes(mod.id);
                          return (
                            <label key={mod.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={savingUser}
                                onChange={() => toggleUserModule(u, mod.id)}
                              />
                              <span>{mod.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '8px' }}>
                    <span style={statusBadgeStyle(u.status)}>{u.status}</span>
                  </td>
                  <td style={{ padding: '8px' }}>
                    <button type="button" className="btn-secondary" disabled={savingUser}
                      onClick={() => setEditor({
                        id: u.id, name: u.name || '', loginId: u.loginId || '', email: u.email || '',
                        role: ROLE_OPTIONS.some((role) => role.value === u.role) ? u.role : 'ROLE_SALES',
                        allowedModules: modRaw || ALL_MODULE_IDS.join(',')
                      })}>Edit</button>{' '}
                    {u.id !== userSession.userId && (
                      <button type="button" className="btn-secondary" disabled={savingUser}
                        onClick={() => deleteCompanyUser(u)}>Delete</button>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="info-card" style={{ marginTop: '14px' }}>
        <div className="card-head-row" style={{ marginBottom: '10px' }}>
          <h3 style={{ margin: 0 }}>📁 Saved Quotation Folders (Sales vs. Service)</h3>
          {quotFolderMsg && (
            <span style={{ fontSize: '12px', fontWeight: 600, color: quotFolderMsg.startsWith('❌') ? '#ef4444' : '#10b981' }}>
              {quotFolderMsg}
            </span>
          )}
        </div>
        <p style={{ fontSize: '12.5px', color: 'var(--muted-ink)', marginTop: 0 }}>
          Configure separate folders for <strong>Sales</strong> (610+) and <strong>Service</strong> (302+) quotations. ERP saves PDFs directly here on Mark as Shared, and BI Hub syncs them offline.
        </p>
        <form onSubmit={saveQuotationFolders} style={{ display: 'grid', gap: '10px' }}>
          <div className="form-group">
            <label className="form-label">Sales Quotations Folder Path ({quotCounts.sales} PDFs)</label>
            <input
              className="input-field"
              value={salesQuotDir}
              onChange={(e) => setSalesQuotDir(e.target.value)}
              placeholder="e.g. Y:\PC2\2026-27 Malgudi Pvt Ltd"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Service Quotations Folder Path ({quotCounts.service} PDFs)</label>
            <input
              className="input-field"
              value={serviceQuotDir}
              onChange={(e) => setServiceQuotDir(e.target.value)}
              placeholder="e.g. Y:\PC2\Service Quotations"
            />
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={syncOfflineQuotationFolders}>
              🔄 Sync Offline Quotations
            </button>
            <button type="submit" className="submit-btn" style={{ width: 'auto', padding: '8px 16px' }}>
              💾 Save Folder Locations
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
