import React from 'react';
import { normalizeProductCategory } from '../data/craneTemplates';

export default function DashboardInsights({
  shared = [],
  latestSharedBySeq = new Map(),
  sharedValue = 0,
  pendingLeadsList = [],
  fmt
}) {
  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const thisMonthShared = shared.filter((q) => String(q.quoteDate || '').startsWith(currentMonthKey));
  const thisMonthValue = thisMonthShared.reduce((s, q) => s + (Number(q.grandTotal) || 0), 0);
  const avgQuoteValue = shared.length > 0 ? sharedValue / shared.length : 0;

  const revisedCount = Array.from(latestSharedBySeq.values()).filter((e) => e.rev > 0).length;
  const revisionRate = latestSharedBySeq.size > 0
    ? Math.round((revisedCount / latestSharedBySeq.size) * 100)
    : 0;

  const pendingPipelineValue = pendingLeadsList.reduce(
    (s, l) => s + (Number(l['Expected Order Value']) || 0),
    0
  );
  const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
  const overdueLeadsCount = pendingLeadsList.filter((l) => {
    const d = Date.parse(l.Date);
    return !Number.isNaN(d) && d < threeDaysAgo;
  }).length;

  const groupTop5 = (list, getKey) => {
    const map = new Map();
    list.forEach((q) => {
      const key = getKey(q);
      const prev = map.get(key) || { name: key, count: 0, value: 0 };
      prev.count += 1;
      prev.value += Number(q.grandTotal) || 0;
      map.set(key, prev);
    });
    return Array.from(map.values()).sort((a, b) => b.value - a.value).slice(0, 5);
  };

  const productMix = groupTop5(shared, (q) => normalizeProductCategory(q.productType, q.quoteNumber));
  const topCustomers = groupTop5(shared, (q) => (q.customerName || 'Unnamed').trim());

  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-IN', { month: 'short' });
    const matching = shared.filter((q) => String(q.quoteDate || '').startsWith(key));
    return {
      key,
      label,
      count: matching.length,
      value: matching.reduce((s, q) => s + (Number(q.grandTotal) || 0), 0)
    };
  });
  const maxMonthVal = Math.max(...last6Months.map((m) => m.value), 1);

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
        <div className="info-card" style={{ margin: 0, padding: '12px' }}>
          <div style={{ fontSize: '11.5px', color: 'var(--muted-ink)', fontWeight: 600 }}>
            This Month Shared ({thisMonthShared.length})
          </div>
          <strong style={{ fontSize: '18px', color: '#0284c7' }}>{fmt(thisMonthValue)}</strong>
        </div>
        <div className="info-card" style={{ margin: 0, padding: '12px' }}>
          <div style={{ fontSize: '11.5px', color: 'var(--muted-ink)', fontWeight: 600 }}>Avg. Quotation Value</div>
          <strong style={{ fontSize: '18px', color: '#7c3aed' }}>{fmt(avgQuoteValue)}</strong>
        </div>
        <div className="info-card" style={{ margin: 0, padding: '12px' }}>
          <div style={{ fontSize: '11.5px', color: 'var(--muted-ink)', fontWeight: 600 }}>Pending Pipeline (BI Hub)</div>
          <strong style={{ fontSize: '18px', color: '#ea580c' }}>{fmt(pendingPipelineValue)}</strong>
          {overdueLeadsCount > 0 && (
            <div style={{ fontSize: '11px', color: '#dc2626', marginTop: '2px' }}>
              {overdueLeadsCount} waiting &gt; 3 days
            </div>
          )}
        </div>
        <div className="info-card" style={{ margin: 0, padding: '12px' }}>
          <div style={{ fontSize: '11.5px', color: 'var(--muted-ink)', fontWeight: 600 }}>Revision Rate (R1+)</div>
          <strong style={{ fontSize: '22px', color: '#475569' }}>{revisionRate}%</strong>
          <div style={{ fontSize: '11px', color: 'var(--muted-ink)' }}>
            {revisedCount} of {latestSharedBySeq.size} quotes revised
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
        <div className="info-card" style={{ margin: 0, padding: '14px' }}>
          <h4 style={{ margin: '0 0 12px', fontSize: '13.5px' }}>📈 6-Month Quoted Value</h4>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '130px', paddingTop: '10px' }}>
            {last6Months.map((m) => {
              const pct = Math.max(Math.round((m.value / maxMonthVal) * 100), m.value > 0 ? 8 : 2);
              return (
                <div key={m.key} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                  <div style={{ fontSize: '10px', color: 'var(--muted-ink)', marginBottom: '4px' }}>{m.count || ''}</div>
                  <div
                    title={`${m.label}: ${fmt(m.value)} (${m.count} quotes)`}
                    style={{
                      width: '100%',
                      maxWidth: '32px',
                      height: `${pct}%`,
                      background: m.key === currentMonthKey ? '#2563eb' : '#93c5fd',
                      borderRadius: '4px 4px 0 0'
                    }}
                  />
                  <div style={{ fontSize: '11px', color: 'var(--muted-ink)', marginTop: '6px' }}>{m.label}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="info-card" style={{ margin: 0, padding: '14px' }}>
          <h4 style={{ margin: '0 0 10px', fontSize: '13.5px' }}>🏗️ Product Mix (Shared Value)</h4>
          {productMix.length === 0 ? (
            <div style={{ fontSize: '12.5px', color: 'var(--muted-ink)' }}>No shared quotations yet.</div>
          ) : (
            <div style={{ display: 'grid', gap: '8px' }}>
              {productMix.map((p) => {
                const sharePct = sharedValue > 0 ? Math.round((p.value / sharedValue) * 100) : 0;
                return (
                  <div key={p.name} style={{ fontSize: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                      <span style={{ fontWeight: 600 }}>{p.name} ({p.count})</span>
                      <span style={{ color: 'var(--muted-ink)' }}>{fmt(p.value)} · {sharePct}%</span>
                    </div>
                    <div style={{ height: '6px', background: 'rgba(148,163,184,0.2)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${sharePct}%`, height: '100%', background: '#16a34a', borderRadius: '999px' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="info-card" style={{ margin: 0, padding: '14px' }}>
          <h4 style={{ margin: '0 0 10px', fontSize: '13.5px' }}>🏆 Top Customers (Quoted)</h4>
          {topCustomers.length === 0 ? (
            <div style={{ fontSize: '12.5px', color: 'var(--muted-ink)' }}>No customer data yet.</div>
          ) : (
            <div style={{ display: 'grid', gap: '7px', fontSize: '12px' }}>
              {topCustomers.map((c, idx) => (
                <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(148,163,184,0.15)', paddingBottom: '5px' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '60%' }}>
                    <strong>{idx + 1}.</strong> {c.name} <span style={{ color: 'var(--muted-ink)' }}>({c.count})</span>
                  </span>
                  <strong style={{ color: '#1d4ed8' }}>{fmt(c.value)}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}