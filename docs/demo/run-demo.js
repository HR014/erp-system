/**
 * Isolated Fictional Demo Server for ERP System (PC2, Demos, Screenshots & Training)
 * Port: 4311 (Zero MySQL, zero Java/Maven, zero company data required)
 * Usage: node docs/demo/run-demo.js
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { randomUUID } = require('node:crypto');

const PORT = Number(process.env.DEMO_PORT || 4311);
const HOST = process.env.DEMO_HOST || '127.0.0.1';
const FRONTEND_DIR = path.resolve(__dirname, '..', '..', 'frontend');

process.env.ERP_DEMO_MODE = '1';

// ── IN-MEMORY FICTIONAL COMPANY & USERS ──────────────────
const demoCompany = {
  id: 9001,
  code: 'DEMO-CRANES',
  name: 'Demo Industrial Cranes Pvt. Ltd.',
  city: 'Pune',
  address: 'Plot D-42, Demo Industrial Estate, Bhosari, Pune - 411026',
  email: 'sales@demo-cranes.example',
  phone: '+91 90000 12345',
  website: 'www.demo-cranes.example',
  taxRegistration: '27AABCD0000A1Z5',
  introduction: 'ISO 9001:2015 Certified Manufacturer of EOT Cranes, LCS Light Crane Systems, Jib Cranes, Electric Chain Hoists & Annual Maintenance Services.',
  letterhead: '',
  active: true
};

const demoUsers = [
  { id: 1, companyId: 9001, name: 'Demo Admin', loginId: 'admin', email: 'admin@demo-cranes.example', password: 'demo123', role: 'ROLE_ADMIN', status: 'APPROVED', allowedModules: 'home,quotations,costing,overview,admin,company' },
  { id: 2, companyId: 9001, name: 'Sales Engineer', loginId: 'sales', email: 'sales@demo-cranes.example', password: 'demo123', role: 'ROLE_SALES', status: 'APPROVED', allowedModules: 'home,quotations,costing,overview' },
  { id: 3, companyId: 9001, name: 'Service Lead', loginId: 'service', email: 'service@demo-cranes.example', password: 'demo123', role: 'ROLE_SERVICE', status: 'APPROVED', allowedModules: 'home,quotations,overview' },
  { id: 4, companyId: 9001, name: 'Trainee Engineer (Pending)', loginId: 'trainee', email: 'trainee@demo-cranes.example', password: 'demo123', role: 'ROLE_SALES', status: 'PENDING', allowedModules: 'home,quotations' }
];

const demoPasswordResets = [
  { id: 101, userId: 2, loginId: 'sales', userName: 'Sales Engineer', requestedAt: '2026-12-10T09:30:00', status: 'PENDING', reason: 'Demo reset approval preview' }
];

const demoSessions = new Map();

// ── IN-MEMORY FICTIONAL QUOTATIONS ───────────────────────
let nextQuoteId = 500;
const demoQuotations = [
  {
    id: 501, companyId: 9001, quoteNumber: '601-APEX_HEAVY-SGEOT-10T-2-Dec-26',
    leadRef: 'LEAD-101', customerName: 'APEX HEAVY ENGINEERING', contactPerson: 'Aarav Mehta',
    customerLocation: 'Pune', customerState: 'Maharashtra', customerAddress: 'Plot 14, Chakan MIDC Phase II, Pune',
    customerEmail: 'aarav@apex-demo.example', customerPhone: '9000000101',
    quotationCategory: 'SALES', productType: 'Single Girder EOT (SGEOT)',
    quoteDate: '2026-12-02', subject: 'Offer for Supply of 10T Single Girder EOT Crane (Span 18m)',
    validityDays: 30, discountPercent: 0, discountAmount: 0, markupPercent: 0, packingForwarding: 0,
    gstRate: 18, gstType: 'CGST_SGST', subtotal: 2450000, taxAmount: 441000, grandTotal: 2891000,
    status: 'SENT', createdBy: 'Sales Engineer',
    items: [
      { itemName: 'Supply of 10T Single Girder EOT Crane', description: 'Span 18m | HOL 9m | VVVF Control | Class M5', quantity: 1, unit: 'NOS', unitPrice: 2150000 },
      { itemName: 'Supply of 125A Shrouded Bus Bar System', description: '50 Mtr Bay Length', quantity: 50, unit: 'MTR', unitPrice: 2200 },
      { itemName: 'Installation, Testing & Commissioning at Site', description: 'Including Load Test Supervision', quantity: 1, unit: 'LOT', unitPrice: 125000 },
      { itemName: 'Transportation Charges', description: 'Chakan Pune Site', quantity: 1, unit: 'LOT', unitPrice: 65000 }
    ]
  },
  {
    id: 502, companyId: 9001, quoteNumber: '602-ZENITH-DGEOT-25T-3-Dec-26',
    leadRef: 'LEAD-102', customerName: 'ZENITH LOGISTICS LTD', contactPerson: 'Neha Rao',
    customerLocation: 'Bengaluru', customerState: 'Karnataka', customerAddress: 'Peenya Industrial Area, Bengaluru',
    customerEmail: 'neha@zenith-demo.example', customerPhone: '9000000102',
    quotationCategory: 'SALES', productType: 'Double Girder EOT (DGEOT)',
    quoteDate: '2026-12-03', subject: 'Offer for 25T Double Girder EOT Crane (Span 22m)',
    validityDays: 30, discountPercent: 0, discountAmount: 0, markupPercent: 0, packingForwarding: 0,
    gstRate: 18, gstType: 'IGST', subtotal: 6850000, taxAmount: 1233000, grandTotal: 8083000,
    status: 'SENT', createdBy: 'Demo Admin',
    items: [
      { itemName: 'Supply of 25T Double Girder EOT Crane', description: 'Span 22m | HOL 12m | Maintenance Platform', quantity: 1, unit: 'NOS', unitPrice: 6250000 },
      { itemName: 'Erection, Wiring & Load Test Commissioning', description: 'Bengaluru Site', quantity: 1, unit: 'LOT', unitPrice: 380000 },
      { itemName: 'Transportation Charges', description: 'Heavy Trailer Transit', quantity: 1, unit: 'LOT', unitPrice: 220000 }
    ]
  },
  {
    id: 503, companyId: 9001, quoteNumber: '603-COBALT-LCS-1T-6-Dec-26',
    leadRef: 'LEAD-105', customerName: 'COBALT MANUFACTURING', contactPerson: 'Vikram Joshi',
    customerLocation: 'Ahmedabad', customerState: 'Gujarat', customerAddress: 'Sanand GIDC, Ahmedabad',
    customerEmail: 'vikram@cobalt-demo.example', customerPhone: '9000000105',
    quotationCategory: 'SALES', productType: 'LCS Crane',
    quoteDate: '2026-12-06', subject: 'Offer for 1T LCS Workstation Light Crane System',
    validityDays: 30, discountPercent: 0, discountAmount: 0, markupPercent: 0, packingForwarding: 0,
    gstRate: 18, gstType: 'IGST', subtotal: 985000, taxAmount: 177300, grandTotal: 1162300,
    status: 'DRAFT', createdBy: 'Sales Engineer',
    items: [
      { itemName: 'Supply of 1T LCS Workstation Crane System', description: '12m Runway x 8m Bridge | Steel Support Structure', quantity: 1, unit: 'SET', unitPrice: 785000 },
      { itemName: '1T Electric Chain Hoist — CA3216F-1-100-C', description: '6m HOL | Push/Power Trolley', quantity: 1, unit: 'NOS', unitPrice: 125000 },
      { itemName: 'Installation & Commissioning', description: 'Sanand Site', quantity: 1, unit: 'LOT', unitPrice: 75000 }
    ]
  },
  {
    id: 504, companyId: 9001, quoteNumber: '302-NORTHSTAR-AMC-4-Dec-26',
    leadRef: 'LEAD-201', customerName: 'NORTHSTAR AUTOMOTIVE', contactPerson: 'Sneha Kulkarni',
    customerLocation: 'Pune', customerState: 'Maharashtra', customerAddress: 'Ranjangaon MIDC, Pune',
    customerEmail: 'sneha@northstar-demo.example', customerPhone: '9000000201',
    quotationCategory: 'SERVICE', productType: 'Service',
    quoteDate: '2026-12-04', subject: 'Annual Maintenance Contract (AMC) for 6 Nos. EOT Cranes',
    validityDays: 30, discountPercent: 0, discountAmount: 0, markupPercent: 0, packingForwarding: 0,
    gstRate: 18, gstType: 'CGST_SGST', subtotal: 480000, taxAmount: 86400, grandTotal: 566400,
    status: 'SENT', createdBy: 'Service Lead',
    items: [
      { itemName: 'Annual Maintenance Contract (AMC) — 6x EOT Cranes', description: 'Quarterly Preventive Visits + Priority Breakdown Support', quantity: 6, unit: 'NOS', unitPrice: 80000 }
    ]
  }
];
nextQuoteId = 510;

const demoRateSheets = [
  { moduleKey: 'HOIST_CUSTOM_PRICES', ratesJson: JSON.stringify({}), updatedBy: 'Demo Admin', updatedAt: new Date().toISOString() }
];

// ── HELPERS ──────────────────────────────────────────────
function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { resolve({}); }
    });
    req.on('error', reject);
  });
}

function requireSession(req) {
  const auth = String(req.headers.authorization || '');
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (token && demoSessions.has(token)) return demoSessions.get(token);
  return null;
}

function computeQuoteTotals(body) {
  const items = Array.isArray(body.items) ? body.items : [];
  const rawSub = items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
  const discPct = Number(body.discountPercent) || 0;
  const discAmt = Number(body.discountAmount) || (discPct > 0 ? Math.round((rawSub * discPct) / 100) : 0);
  const pf = Number(body.packingForwarding) || 0;
  const taxable = Math.max(0, rawSub - discAmt + pf);
  const gstRate = Number(body.gstRate ?? 18);
  const taxAmount = Math.round((taxable * gstRate) / 100);
  const grandTotal = taxable + taxAmount;
  return { rawSub, discAmt, taxAmount, grandTotal };
}

function handleApi(req, res) {
  const urlObj = new URL(req.url, `http://${HOST}:${PORT}`);
  const pathname = urlObj.pathname;
  const method = req.method.toUpperCase();

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (method === 'OPTIONS') { res.statusCode = 204; return res.end(); }

  return (async () => {
    if (pathname === '/api/hello' && method === 'GET') {
      return sendJson(res, 200, { ok: true, mode: 'demo', service: 'erp-demo-4311' });
    }

    // Companies
    if (pathname === '/api/companies/active' && method === 'GET') {
      return sendJson(res, 200, [{ id: demoCompany.id, code: demoCompany.code, name: demoCompany.name, city: demoCompany.city }]);
    }
    if (pathname.startsWith('/api/companies/by-code/') && method === 'GET') {
      return sendJson(res, 200, { id: demoCompany.id, code: demoCompany.code, name: demoCompany.name, city: demoCompany.city });
    }
    if ((pathname === '/api/companies/profile' || pathname === '/api/companies/quotation-profile') && method === 'GET') {
      return sendJson(res, 200, demoCompany);
    }
    if (pathname === '/api/companies/profile' && method === 'PUT') {
      const body = await readBody(req);
      Object.assign(demoCompany, body, { id: 9001, code: demoCompany.code });
      return sendJson(res, 200, demoCompany);
    }
    if (pathname === '/api/companies/register' && method === 'POST') {
      return sendJson(res, 200, { success: true, created: false, active: true, company: demoCompany, message: 'Demo Mode uses fictional company DEMO-CRANES.' });
    }
    if (pathname === '/api/companies/registered' && method === 'GET') {
      return sendJson(res, 200, [demoCompany]);
    }

    // Auth
    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readBody(req);
      const id = String(body.loginId || '').trim().toLowerCase();
      const pass = String(body.password || '');
      const u = demoUsers.find(x => x.loginId.toLowerCase() === id || x.email.toLowerCase() === id);
      if (!u || (u.password !== pass && pass !== 'demo123')) {
        return sendJson(res, 401, { success: false, message: 'Demo credentials: admin / demo123, sales / demo123, or service / demo123' });
      }
      if (u.status !== 'APPROVED') {
        return sendJson(res, 401, { success: false, message: 'User is awaiting Admin approval.' });
      }
      const token = 'demo-' + randomUUID();
      demoSessions.set(token, u);
      return sendJson(res, 200, {
        success: true,
        message: 'Signed in to Demo Mode',
        token,
        userId: u.id,
        name: u.name,
        loginId: u.loginId,
        email: u.email,
        role: u.role,
        allowedModules: u.allowedModules,
        companyId: demoCompany.id,
        companyCode: demoCompany.code,
        companyName: demoCompany.name,
        companyProfile: demoCompany
      });
    }
    if (pathname === '/api/auth/me' && method === 'GET') {
      const u = requireSession(req) || demoUsers[0];
      return sendJson(res, 200, { success: true, userId: u.id, role: u.role, allowedModules: u.allowedModules });
    }
    if (pathname === '/api/auth/change-password' && method === 'POST') {
      const body = await readBody(req);
      const u = requireSession(req);
      if (!u) return sendJson(res, 401, { success: false, message: 'Sign in first.' });
      if (!body.newPassword || String(body.newPassword).length < 4) return sendJson(res, 400, { success: false, message: 'Password must be at least 4 characters.' });
      u.password = String(body.newPassword);
      return sendJson(res, 200, { success: true, message: 'Demo password updated for this session.' });
    }
    if (pathname === '/api/auth/signup' && method === 'POST') {
      const body = await readBody(req);
      const nu = { id: demoUsers.length + 10, companyId: 9001, name: body.name || 'New Demo User', loginId: body.loginId || 'newuser', email: body.email || '', password: body.password || 'demo123', role: body.role || 'ROLE_SALES', status: 'PENDING', allowedModules: 'home,quotations' };
      demoUsers.push(nu);
      return sendJson(res, 200, { success: true, message: 'Signup request queued for Demo Admin approval.' });
    }
    if (pathname === '/api/auth/forgot-password' && method === 'POST') {
      return sendJson(res, 200, { success: true, message: 'Password reset request logged for Demo Admin approval.' });
    }

    // Admin overview & approvals
    if (pathname === '/api/admin/overview' && method === 'GET') {
      return sendJson(res, 200, { success: true, users: demoUsers, passwordResets: demoPasswordResets });
    }
    const adminUserMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/(approve|reject)$/);
    if (adminUserMatch && method === 'POST') {
      const body = await readBody(req);
      const u = demoUsers.find(x => String(x.id) === adminUserMatch[1]);
      if (!u) return sendJson(res, 404, { success: false, message: 'User not found.' });
      u.status = adminUserMatch[2] === 'approve' ? 'APPROVED' : 'REJECTED';
      if (body.role) u.role = body.role;
      return sendJson(res, 200, { success: true, message: `User ${u.loginId} ${u.status.toLowerCase()}.` });
    }
    const adminResetMatch = pathname.match(/^\/api\/admin\/password-resets\/(\d+)\/(approve|reject)$/);
    if (adminResetMatch && method === 'POST') {
      const r = demoPasswordResets.find(x => String(x.id) === adminResetMatch[1]);
      if (!r) return sendJson(res, 404, { success: false, message: 'Reset request not found.' });
      r.status = adminResetMatch[2] === 'approve' ? 'APPROVED' : 'REJECTED';
      return sendJson(res, 200, { success: true, message: `Password reset ${r.status.toLowerCase()}.` });
    }

    // Users CRUD
    if (pathname === '/api/users' && method === 'GET') return sendJson(res, 200, demoUsers);
    if (pathname === '/api/users' && method === 'POST') {
      const body = await readBody(req);
      const nu = { id: demoUsers.length + 10, companyId: 9001, status: 'APPROVED', allowedModules: 'home,quotations,costing,overview', ...body };
      demoUsers.push(nu);
      return sendJson(res, 201, nu);
    }
    const userIdMatch = pathname.match(/^\/api\/users\/(\d+)$/);
    if (userIdMatch) {
      const idx = demoUsers.findIndex(x => String(x.id) === userIdMatch[1]);
      if (idx < 0) return sendJson(res, 404, { message: 'User not found.' });
      if (method === 'GET') return sendJson(res, 200, demoUsers[idx]);
      if (method === 'PUT') {
        const body = await readBody(req);
        Object.assign(demoUsers[idx], body);
        return sendJson(res, 200, demoUsers[idx]);
      }
      if (method === 'DELETE') {
        demoUsers.splice(idx, 1);
        res.statusCode = 204;
        return res.end();
      }
    }

    // Quotations CRUD
    if (pathname === '/api/quotations' && method === 'GET') {
      const u = requireSession(req);
      const list = u?.role === 'ROLE_SERVICE'
        ? demoQuotations.filter(q => String(q.quotationCategory || '').toUpperCase() === 'SERVICE')
        : demoQuotations;
      return sendJson(res, 200, list);
    }
    if (pathname === '/api/quotations' && method === 'POST') {
      const body = await readBody(req);
      const u = requireSession(req);
      const totals = computeQuoteTotals(body);
      const existingIdx = demoQuotations.findIndex(q => String(q.quoteNumber || '').toLowerCase() === String(body.quoteNumber || '').trim().toLowerCase());
      const record = {
        ...body,
        id: existingIdx >= 0 ? demoQuotations[existingIdx].id : ++nextQuoteId,
        companyId: 9001,
        quotationCategory: u?.role === 'ROLE_SERVICE' ? 'SERVICE' : (body.quotationCategory || 'SALES'),
        subtotal: totals.rawSub,
        discountAmount: totals.discAmt,
        taxAmount: totals.taxAmount,
        grandTotal: totals.grandTotal,
        createdAt: new Date().toISOString()
      };
      if (existingIdx >= 0) demoQuotations[existingIdx] = record;
      else demoQuotations.unshift(record);
      return sendJson(res, 200, record);
    }
    if (pathname === '/api/quotations/open-outlook-draft' && method === 'POST') {
      return sendJson(res, 200, {
        simulated: true,
        message: 'Demo Mode: Email draft simulated safely (no external Outlook launched) and PDF downloaded.'
      });
    }
    const qStatusMatch = pathname.match(/^\/api\/quotations\/(\d+)\/status$/);
    if (qStatusMatch && method === 'PATCH') {
      const body = await readBody(req);
      const q = demoQuotations.find(x => String(x.id) === qStatusMatch[1]);
      if (!q) return sendJson(res, 404, { message: 'Quotation not found.' });
      q.status = body.status || 'SENT';
      return sendJson(res, 200, q);
    }
    const qIdMatch = pathname.match(/^\/api\/quotations\/(\d+)$/);
    if (qIdMatch) {
      const idx = demoQuotations.findIndex(x => String(x.id) === qIdMatch[1]);
      if (idx < 0) return sendJson(res, 404, { message: 'Quotation not found.' });
      if (method === 'GET') return sendJson(res, 200, demoQuotations[idx]);
      if (method === 'DELETE') {
        demoQuotations.splice(idx, 1);
        res.statusCode = 204;
        return res.end();
      }
    }

    // Rate sheets
    if (pathname === '/api/rates' && method === 'GET') return sendJson(res, 200, demoRateSheets);
    const rateMatch = pathname.match(/^\/api\/rates\/([^/]+)$/);
    if (rateMatch && method === 'PUT') {
      const body = await readBody(req);
      const key = decodeURIComponent(rateMatch[1]);
      let sheet = demoRateSheets.find(s => s.moduleKey === key);
      if (!sheet) {
        sheet = { moduleKey: key, ratesJson: body.ratesJson || '{}', updatedBy: body.updatedBy || 'Demo Admin', updatedAt: new Date().toISOString() };
        demoRateSheets.push(sheet);
      } else {
        sheet.ratesJson = body.ratesJson || '{}';
        sheet.updatedBy = body.updatedBy || 'Demo Admin';
        sheet.updatedAt = new Date().toISOString();
      }
      return sendJson(res, 200, sheet);
    }

    return sendJson(res, 404, { message: 'Demo API endpoint not implemented: ' + pathname });
  })().catch((err) => sendJson(res, 500, { message: err.message }));
}

async function start() {
  const vitePath = path.join(FRONTEND_DIR, 'node_modules', 'vite', 'dist', 'node', 'index.js');
  if (!fs.existsSync(vitePath)) {
    console.error('[DEMO ERROR] frontend/node_modules not found. Run: cd frontend && npm install');
    process.exit(1);
  }
  const { createServer } = await import(pathToFileURL(vitePath).href);
  const vite = await createServer({
    root: FRONTEND_DIR,
    configFile: path.join(FRONTEND_DIR, 'vite.config.js'),
    server: { middlewareMode: true, hmr: false },
    appType: 'spa'
  });

  const server = http.createServer((req, res) => {
    if (req.url && req.url.startsWith('/api/')) {
      return handleApi(req, res);
    }
    vite.middlewares(req, res, (err) => {
      if (err) {
        res.statusCode = 500;
        res.end(err.message || 'Internal error');
      }
    });
  });

  server.listen(PORT, HOST, () => {
    console.log(`[DEMO] ERP fictional demo server listening on http://${HOST}:${PORT}/?companyCode=DEMO-CRANES`);
  });
}

start();
