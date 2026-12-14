import { isDirectQuotation } from './quotationReference';
import React, { useState, useEffect, useMemo } from "react";
import DashboardInsights from "./DashboardInsights";
import QuotationBuilder from "./QuotationBuilder";
import { formatDisplayDate, normalizeProductCategory, matchesProductFilter } from "../data/craneTemplates";
import CostingEngine from "./CostingEngine";
import AdminApprovalsPanel from "./AdminApprovalsPanel";
import CompanySettings from "./CompanySettings";
import { getHubOrigin, getHubApiBase, isErpDemoMode } from "../utils/hubConfig";

export default function DashboardView({
  userSession,
  initialLead,
  theme = "dark",
  onToggleTheme,
  onLogout,
  onCompanyProfileChange,
}) {
  const hubUrl = new URL(getHubOrigin());

  const [quoteSearch, setQuoteSearch] = useState("");
  const displayName = userSession.name?.trim() || "User";
  const roleLabel = (userSession.role || "").replace(/^ROLE_/, "").split("_")
    .map(word => word.charAt(0) + word.slice(1).toLowerCase()).join(" ");
  const isAdmin = String(userSession?.role || "").toUpperCase().includes("ADMIN");
  const [liveAllowedModules, setLiveAllowedModules] = useState(userSession?.allowedModules ?? null);

  useEffect(() => {
    setLiveAllowedModules(userSession?.allowedModules ?? null);
  }, [userSession?.allowedModules, userSession?.userId]);

  useEffect(() => {
    if (!userSession?.token) return;
    fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${userSession.token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.success && !isAdmin) {
          setLiveAllowedModules(data.allowedModules ?? "");
        }
      })
      .catch(() => {});
  }, [userSession?.token, isAdmin]);

  const allowedModuleSet = useMemo(() => {
    const standard = ["home", "quotations", "costing", "overview"];
    if (isAdmin) return new Set([...standard, "admin", "company"]);
    const raw = String(liveAllowedModules ?? userSession?.allowedModules ?? "").trim();
    if (!raw) return new Set(standard);
    const list = raw.split(",").map((s) => s.trim()).filter(Boolean);
    return new Set(list.length ? list : standard);
  }, [isAdmin, liveAllowedModules, userSession?.allowedModules]);

  const [activeModule, setActiveModule] = useState(() => {
    if (
      isAdmin &&
      new URLSearchParams(window.location.search).get("view") ===
        "company-settings"
    ) {
      return "company";
    }
    const raw = String(userSession?.allowedModules || "").trim();
    if (!isAdmin && raw) {
      const list = raw.split(",").map((s) => s.trim()).filter(Boolean);
      if (list.length && !list.includes("quotations")) return list[0];
    }
    return "quotations";
  });
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [pendingWorking, setPendingWorking] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => window.matchMedia("(max-width: 680px)").matches,
  );

  useEffect(() => {
    const compact = window.matchMedia("(max-width: 680px)");
    const onResize = () => {
      if (compact.matches) setSidebarCollapsed(true);
    };
    compact.addEventListener("change", onResize);
    return () => compact.removeEventListener("change", onResize);
  }, []);

  const modules = [
    { id: "home", label: "Home & Insights", icon: "🏠" },
    { id: "quotations", label: "Quotation Generator", icon: "📄" },
    { id: "costing", label: "Costing / Working Engine", icon: "🧮" },
    { id: "overview", label: "Session & Architecture", icon: "📊" },
    ...(isAdmin
      ? [
          {
            id: "admin",
            label: "Admin Approvals & Access",
            icon: "🛡️",
            count: pendingApprovalsCount,
          },
          { id: "company", label: "Company Settings", icon: "⚙️" },
        ]
      : []),
  ].filter((m) => allowedModuleSet.has(m.id));

  useEffect(() => {
    if (!allowedModuleSet.has(activeModule) && modules.length > 0) {
      setActiveModule(modules[0].id);
    }
  }, [allowedModuleSet, activeModule, modules.length]);

  const [homeStats, setHomeStats] = useState({
    quotes: [],
    pendingLeadsList: [],
    workingsCount: 0,
  });
  const [showPendingPopup, setShowPendingPopup] = useState(false);
  const [selectedPendingLead, setSelectedPendingLead] = useState(null);
  const [missingQuoteModal, setMissingQuoteModal] = useState(null);
  const [changePassModal, setChangePassModal] = useState(null);
  const [homePeriod, setHomePeriod] = useState("THIS_MONTH");
  const [homeFromDate, setHomeFromDate] = useState("");
  const [homeToDate, setHomeToDate] = useState("");
  const [homeProductFilter, setHomeProductFilter] = useState("ALL");
  const [homeStatusFilter, setHomeStatusFilter] = useState("ALL");

  const MALGUDI_QUOTE_FORMAT_RE =
    /^\d+(?:-R\d+)?-[A-Za-z0-9\s.&/()-]+-[A-Za-z0-9\s.&/()-]+-\d{1,2}-[A-Za-z]{3}-\d{2}$/;

  const parseIndianNumber = (raw) => {
    const clean = String(raw || "").replace(/[^\d.]/g, "");
    const n = Number(clean);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  const inferProductFromCodeOrText = (codeOrText) => {
    const t = String(codeOrText || "").toUpperCase();
    if (/DGEOT|DOUBLE\s*GIRDER/.test(t)) return "Double Girder EOT (DGEOT)";
    if (/SGEOT|SINGLE\s*GIRDER/.test(t)) return "Single Girder EOT (SGEOT)";
    if (/\bJC\b|JIB\s*CRANE/.test(t)) return "Jib Crane";
    if (/\bKBK\b|\bLCS\b/.test(t)) return "LCS Crane";
    if (/\bWRH\b|WIRE\s*ROPE\s*HOIST/.test(t)) return "Electric Wire Rope Hoist";
    if (/\bECH\b|CHAIN\s*HOIST/.test(t)) return "Electric Chain Hoist";
    if (/GANTRY|GOLIATH/.test(t)) return "Gantry / Goliath Crane";
    if (/\bGL\b|GOODS\s*LIFT/.test(t)) return "Goods Lift";
    if (/\b(SVC|AMC|INST|HC|SPARES)\b|SERVICE/.test(t)) return "Service";
    return "";
  };

  const parseDmyTokenToIso = (text) => {
    const m = String(text || "").match(/(\d{1,2})[-/]([A-Za-z]{3})[-/](\d{2,4})/);
    if (!m) return "";
    const months = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };
    const mon = months[m[2].toLowerCase()];
    if (!mon) return "";
    const yr = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${yr}-${mon}-${m[1].padStart(2, "0")}`;
  };

  const handleMissingPdfSelect = async (file) => {
    if (!file) return;
    const base = file.name.replace(/\.pdf$/i, "").trim();
    const parts = base.split("-");
    const fnDate = parseDmyTokenToIso(base);
    const fnProd = inferProductFromCodeOrText(parts[2] || base);
    setMissingQuoteModal((m) => ({
      ...m,
      quoteNumber: base,
      customerName: (parts[1] || "").trim() || m.customerName,
      productType: fnProd || m.productType,
      quoteDate: fnDate || m.quoteDate,
      detectStatus: "⏳ Reading PDF & detecting cost and details...",
      error: "",
    }));
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(new Error("Could not read PDF"));
        r.readAsDataURL(file);
      });
      const hubApi = getHubApiBase();
      const res = await fetch(`${hubApi}/rfq/upload-parse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, dataUrl }),
      });
      if (!res.ok) throw new Error("PDF parser unavailable");
      const { text = "" } = await res.json();
      if (!text.trim()) {
        setMissingQuoteModal((m) => (m ? { ...m, detectStatus: "Filename loaded (scanned PDF — enter total manually)." } : m));
        return;
      }
      const refMatch =
        text.match(/(?:REF|Quotation\s*No\.?|Offer\s*No\.?)[:\s-]*([0-9]+(?:-R\d+)?-[A-Za-z0-9\s.&/()-]+-\d{1,2}-[A-Za-z]{3}-\d{2})/i) ||
        text.match(/(\d{3,4}(?:-R\d+)?-[A-Z0-9\s.&/()-]+-\d{1,2}-[A-Za-z]{3}-\d{2})/);
      const custMatch = text.match(/(?:M\/s\.?|To\s*[:\n])\s*([A-Za-z0-9\s.&(),/-]{3,60})/i);
      const grandMatch =
        text.match(/GRAND\s+TOTAL\s*(?:\([^)]*\))?[:\s₹Rs.]*([\d,]+(?:\.\d{1,2})?)/i) ||
        text.match(/TOTAL\s*\(Incl\.?\s*GST\)[:\s₹Rs.]*([\d,]+(?:\.\d{1,2})?)/i);
      const basicMatch =
        text.match(/(?:COMBINED\s+PROJECT\s+COST|Basic\s+(?:Ex-Works|Project\s+Cost)|Total\s+Basic\s+(?:Cost|Price|Amount)|Sub\s*-?\s*Total)[^\d\r\n]{0,35}(?:₹|Rs\.?|INR)?\s*([\d,]+(?:\.\d{1,2})?)/i);
      let projectCostSum = 0;
      const pcRegex = /PROJECT\s+COST[^\d\r\n]{0,30}(?:₹|Rs\.?|INR)?\s*([\d,]+(?:\.\d{1,2})?)/gi;
      let mPc;
      while ((mPc = pcRegex.exec(text)) !== null) {
        const prefix = text.slice(Math.max(0, mPc.index - 15), mPc.index);
        if (/(?:COMBINED|BASIC)\s+$/i.test(prefix)) continue;
        const val = parseIndianNumber(mPc[1]);
        if (val >= 1000) projectCostSum += val;
      }
      const fallbackTotalMatch = text.match(/(?:TOTAL\s+(?:PRICE|AMOUNT|VALUE)|NET\s+PAYABLE)[^\d\r\n]{0,30}(?:₹|Rs\.?|INR)?\s*([\d,]+(?:\.\d{1,2})?)/i);
      const subjMatch = text.match(/Subject\s*[:\-]\s*([^\n\r]{4,120})/i);
      const dateMatch = parseDmyTokenToIso(text);

      const detectedGrand = grandMatch ? parseIndianNumber(grandMatch[1]) : 0;
      const detectedBasic =
        (basicMatch ? parseIndianNumber(basicMatch[1]) : 0) ||
        (projectCostSum > 0 ? Math.round(projectCostSum * 100) / 100 : 0) ||
        (fallbackTotalMatch ? parseIndianNumber(fallbackTotalMatch[1]) : 0);
      const finalGrand = detectedGrand || (detectedBasic ? Math.round(detectedBasic * 1.18) : 0);
      const detectedProd = inferProductFromCodeOrText(subjMatch?.[1] || text.slice(0, 1200));

      setMissingQuoteModal((m) => {
        if (!m) return m;
        return {
          ...m,
          quoteNumber: (refMatch?.[1] || m.quoteNumber || "").trim(),
          customerName: m.customerName || (custMatch?.[1] || "").split(/\r?\n/)[0].trim(),
          productType: detectedProd || m.productType,
          quoteDate: dateMatch || m.quoteDate,
          grandTotal: finalGrand > 0 ? String(finalGrand) : m.grandTotal,
          basicAmount: detectedBasic > 0 ? detectedBasic : undefined,
          subject: subjMatch?.[1]?.trim() || m.subject,
          detectStatus: finalGrand > 0
            ? `✅ Auto-detected cost (₹${finalGrand.toLocaleString("en-IN")}) & details from PDF.`
            : "✅ Read PDF details (verify/enter Total Value if not printed).",
        };
      });
    } catch {
      setMissingQuoteModal((m) => (m ? { ...m, detectStatus: "Filename loaded. Enter/verify total value below." } : m));
    }
  };

  const handleUploadMissingQuotation = async (e) => {
    e.preventDefault();
    if (!missingQuoteModal) return;
    const qNo = String(missingQuoteModal.quoteNumber || "").trim();
    if (!MALGUDI_QUOTE_FORMAT_RE.test(qNo)) {
      setMissingQuoteModal((m) => ({
        ...m,
        error:
          "Invalid format. Use Malgudi format: <Seq>-<Customer>-<Product>-<Cap>-<DD-MMM-YY> (e.g. 615-ACME-SGEOT-5T-6-Dec-26).",
      }));
      return;
    }
    if (!String(missingQuoteModal.customerName || "").trim()) {
      setMissingQuoteModal((m) => ({
        ...m,
        error: "Customer Name is required.",
      }));
      return;
    }
    try {
      const total = Number(missingQuoteModal.grandTotal || 0);
      const basic = missingQuoteModal.basicAmount > 0 ? Number(missingQuoteModal.basicAmount) : Math.round((total / 1.18) * 100) / 100;
      const authHeaders = userSession?.token
        ? {
            Authorization: `Bearer ${userSession.token}`,
            "Content-Type": "application/json",
          }
        : { "Content-Type": "application/json" };
      const res = await fetch("/api/quotations", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          companyId: userSession.companyId,
          quoteNumber: qNo,
          customerName: missingQuoteModal.customerName.trim(),
          productType:
            missingQuoteModal.productType || "Single Girder EOT (SGEOT)",
          quoteDate:
            missingQuoteModal.quoteDate ||
            new Date().toISOString().slice(0, 10),
          gstType: "IGST",
          gstRate: 18,
          createdBy: userSession.name || "Admin",
          subject: missingQuoteModal.subject || `Offer for supply of ${missingQuoteModal.productType || "Equipment"}`,
          items: [
            {
              itemName: `Supply of ${missingQuoteModal.productType || "Equipment"}`,
              description: qNo,
              quantity: 1,
              unit: "NOS",
              unitPrice: basic,
            },
          ],
        }),
      });
      if (!res.ok) {
        const errTxt = await res.text().catch(() => "");
        throw new Error(errTxt || `Failed to save quotation (${res.status})`);
      }
      let saved = await res.json();
      if (saved?.id && saved.status !== "SENT") {
        const stRes = await fetch(
          `/api/quotations/${encodeURIComponent(saved.id)}/status`,
          {
            method: "PATCH",
            headers: authHeaders,
            body: JSON.stringify({ status: "SENT" }),
          },
        );
        if (stRes.ok) saved = await stRes.json();
      }
      setHomeStats((prev) => ({ ...prev, quotes: [saved, ...prev.quotes] }));
      setMissingQuoteModal(null);
    } catch (err) {
      setMissingQuoteModal((m) => ({ ...m, error: err.message }));
    }
  };

  useEffect(() => {
    if (activeModule !== "home") return;
    let workingsCount = 0;
    try {
      const w = JSON.parse(
        localStorage.getItem("erp_costing_workings") || "[]",
      );
      workingsCount = Array.isArray(w) ? w.length : 0;
    } catch {
      workingsCount = 0;
    }
    const localQuotes = (() => {
      try {
        const q = JSON.parse(
          localStorage.getItem(`erp_quotes_${userSession?.companyId}`) || "[]",
        );
        return Array.isArray(q) ? q : [];
      } catch {
        return [];
      }
    })();

    fetch(
      `/api/quotations?companyId=${encodeURIComponent(userSession?.companyId || "")}`,
      {
        headers: { Authorization: `Bearer ${userSession?.token || ""}` },
      },
    )
      .then((r) => (r.ok ? r.json() : localQuotes))
      .then((quotes) => {
        const serverList = Array.isArray(quotes) ? quotes : [];
        const seen = new Set(
          serverList.map((q) =>
            String(q.quoteNumber || q.id || "")
              .trim()
              .toUpperCase(),
          ),
        );
        const merged = [
          ...serverList,
          ...localQuotes.filter(
            (q) =>
              !seen.has(
                String(q.quoteNumber || q.id || "")
                  .trim()
                  .toUpperCase(),
              ),
          ),
        ];
        setHomeStats((prev) => ({ ...prev, quotes: merged, workingsCount }));
      })
      .catch(() =>
        setHomeStats((prev) => ({
          ...prev,
          quotes: localQuotes,
          workingsCount,
        })),
      );

    fetch(new URL("/api/leads", hubUrl).href, {
      headers: { "x-hub-user": "admin" },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((leadsData) => {
        const arr = Array.isArray(leadsData)
          ? leadsData
          : leadsData?.leads || leadsData?.data || [];
        const pendingList = arr.filter((l) =>
          /QUOTATION\s*REQ/i.test(String(l["Inquiry Status"] || "")),
        );
        setHomeStats((prev) => ({ ...prev, pendingLeadsList: pendingList }));
      })
      .catch(() => {});
  }, [activeModule, userSession?.companyId, userSession?.token]);

  function openModule(id) {
    if (!allowedModuleSet.has(id)) return;
    setActiveModule(id);
    if (window.matchMedia("(max-width: 680px)").matches)
      setSidebarCollapsed(true);
  }

  useEffect(() => {
    if (!isAdmin || !userSession?.companyId || !userSession?.userId) return;
    fetch(
      `/api/admin/overview?companyId=${encodeURIComponent(userSession.companyId)}`,
      { headers: { Authorization: `Bearer ${userSession.token || ""}` } },
    )
      .then((r) => r.json())
      .then((data) => {
        if (data?.success) {
          const pendingU = (data.users || []).filter(
            (u) => u.status === "PENDING",
          ).length;
          const pendingR = (data.passwordResets || []).filter(
            (p) => p.status === "PENDING",
          ).length;
          setPendingApprovalsCount(pendingU + pendingR);
        }
      })
      .catch(() => {});
  }, [
    isAdmin,
    userSession?.companyId,
    userSession?.userId,
    userSession?.token,
  ]);

  return (
    <div
      className={
        "dashboard-container erp-dashboard" +
        (sidebarCollapsed ? " erp-sidebar-collapsed" : "")
      }
    >
      <aside
        className="erp-sidebar no-print"
        aria-label="ERP modules"
        onKeyDown={(event) => {
          if (event.key === "Escape") setSidebarCollapsed(true);
        }}
      >
        <div className="erp-sidebar-header">
          {!sidebarCollapsed && <span>Modules</span>}
          <button
            type="button"
            className="erp-sidebar-toggle"
            aria-controls="erp-module-nav"
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? "Expand modules" : "Collapse modules"}
            aria-label={
              sidebarCollapsed ? "Expand modules" : "Collapse modules"
            }
            onClick={() => setSidebarCollapsed((value) => !value)}
          >
            <span aria-hidden="true">{sidebarCollapsed ? "›" : "‹"}</span>
          </button>
        </div>
        <nav
          id="erp-module-nav"
          className="erp-module-nav"
          aria-label="ERP navigation"
        >
          {modules.map(({ id, label, icon, count }) => (
            <button
              key={id}
              type="button"
              className="erp-module-link"
              aria-current={activeModule === id ? "page" : undefined}
              aria-label={count > 0 ? label + ", " + count + " pending" : label}
              title={sidebarCollapsed ? label : undefined}
              onClick={() => openModule(id)}
            >
              <span className="erp-module-icon" aria-hidden="true">
                {icon}
              </span>
              {!sidebarCollapsed && (
                <span className="erp-module-label">{label}</span>
              )}
              {count > 0 && (
                <span className="erp-module-count" aria-hidden="true">
                  {count}
                </span>
              )}
            </button>
          ))}
          <a
            href={new URL("/leads.html", hubUrl).href}
            target="_blank"
            rel="noreferrer"
            className="erp-module-link erp-module-external"
            aria-label="Open Malgudi BI Hub"
            title={sidebarCollapsed ? "Open Malgudi BI Hub" : undefined}
          >
            <span className="erp-module-icon" aria-hidden="true">
              🔗
            </span>
            {!sidebarCollapsed && (
              <span className="erp-module-label">Open Malgudi BI Hub</span>
            )}
          </a>
          <a
            href={new URL("/index.html?activity=1", hubUrl).href}
            target="_blank"
            rel="noreferrer"
            className="erp-module-link erp-module-external"
            aria-label="Open BI Hub Activity Inbox"
            title={sidebarCollapsed ? "Activity Inbox" : undefined}
          >
            <span className="erp-module-icon" aria-hidden="true">
              🔔
            </span>
            {!sidebarCollapsed && (
              <span className="erp-module-label">Activity Inbox</span>
            )}
          </a>
        </nav>
      </aside>
      <main className="erp-dashboard-content">
        <header className="dash-header no-print">
          <div>
            <span className="brand-badge">ERP Core Platform</span>
            <h1 className="dash-title">
              🏢 {userSession.companyName}{" "}
              <span
                style={{
                  fontSize: "13px",
                  color: "var(--link-ink)",
                  fontWeight: "normal",
                }}
              >
                [{userSession.companyCode}]
              </span>
            </h1>
          </div>

          {isErpDemoMode() ? (
            <span className="badge-pill" style={{ background: "rgba(245,158,11,0.16)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.45)", fontWeight: 700 }} title="Isolated Fictional Demo Mode (Port 4311)">🧪 DEMO MODE</span>
          ) : (
            ['localhost','127.0.0.1'].includes(window.location.hostname) && <a href="/api/demo/open" target="_blank" rel="noopener noreferrer" className="btn btn-secondary">Demo Mode ↗</a>
          )}
          <div className="dash-user-info">
            <div className="erp-profile">
              <span className="erp-initial" aria-hidden="true">{displayName[0].toUpperCase()}</span>
              <div>
                <strong>{displayName}</strong>
                <small>{roleLabel}</small>
              </div>
            </div>
            <button type="button" className="theme-toggle-btn" onClick={onToggleTheme}
              title="Override the automatic theme until 6 AM or 6 PM">
              {theme === "light" ? "☾ Dark" : "☀ Light"}
            </button>
            <button type="button" className="btn-secondary"
              onClick={() => setChangePassModal({ currentPassword: "", newPassword: "", confirmPassword: "", msg: "", error: "", saving: false })}
              title="Change your own ERP login password">
              🔑 Password
            </button>
            <button type="button" className="btn-secondary" onClick={onLogout}
              title="Sign out to choose another company">
              Switch company / Sign out
            </button>
          </div>
        </header>

        {activeModule === "home" && allowedModuleSet.has("home") ? (
          <div className="info-card" style={{ display: "grid", gap: "14px" }}>
            <div
              className="card-head-row"
              style={{ flexWrap: "wrap", gap: "10px" }}
            >
              <h3 style={{ margin: 0 }}>
                🏠 ERP Home &amp; Quotation Insights
              </h3>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                <select
                  className="select-field"
                  style={{ width: "auto", padding: "6px 10px", fontSize: "12.5px" }}
                  value={homePeriod}
                  onChange={(e) => setHomePeriod(e.target.value)}
                  aria-label="Filter insights by period"
                >
                  <option value="THIS_MONTH">📅 This Month</option>
                  <option value="LAST_MONTH">Last Month</option>
                  <option value="THIS_FY">This FY (2026–27)</option>
                  <option value="ALL">All Time</option>
                  <option value="CUSTOM">Custom Range</option>
                </select>
                {homePeriod === "CUSTOM" && (
                  <>
                    <input type="date" className="input-field" style={{ width: "auto", padding: "5px 8px", fontSize: "12px" }} value={homeFromDate} onChange={(e) => setHomeFromDate(e.target.value)} />
                    <input type="date" className="input-field" style={{ width: "auto", padding: "5px 8px", fontSize: "12px" }} value={homeToDate} onChange={(e) => setHomeToDate(e.target.value)} />
                  </>
                )}
                <select
                  className="select-field"
                  style={{ width: "auto", padding: "6px 10px", fontSize: "12.5px" }}
                  value={homeStatusFilter}
                  onChange={(e) => setHomeStatusFilter(e.target.value)}
                  aria-label="Filter by status"
                >
                  <option value="ALL">All Status</option>
                  <option value="SENT">SENT Only</option>
                  <option value="DRAFT">DRAFT Only</option>
                </select>
                <select
                  className="select-field"
                  style={{ width: "auto", padding: "6px 10px", fontSize: "12.5px" }}
                  value={homeProductFilter}
                  onChange={(e) => setHomeProductFilter(e.target.value)}
                  aria-label="Filter by product"
                >
                  <option value="ALL">All Products</option>
                  {[...new Set(homeStats.quotes.map((q) => normalizeProductCategory(q.productType, q.quoteNumber)).filter(Boolean))].sort().map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                {allowedModuleSet.has("quotations") && (
                <button
                  type="button"
                  className="submit-btn"
                  style={{ width: "auto", padding: "8px 16px" }}
                  onClick={() => openModule("quotations")}
                >
                  + Prepare Quotation
                </button>
                )}
                {allowedModuleSet.has("costing") && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => openModule("costing")}
                >
                  🧮 Open Costing Engine
                </button>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    setMissingQuoteModal({
                      quoteNumber: "",
                      customerName: "",
                      productType: "Single Girder EOT (SGEOT)",
                      quoteDate: new Date().toISOString().slice(0, 10),
                      grandTotal: "",
                      error: "",
                    })
                  }
                >
                  📤 Upload Quotation
                </button>
              </div>
            </div>

            {(() => {
              const parseSeqRev = (quoteNumber) => {
                const raw = String(quoteNumber || "").trim();
                const m = raw.match(/^(\d+)/);
                const revM = raw.match(/-R(\d+)/i);
                return {
                  seq: m ? Number(m[1]) : null,
                  rev: revM ? Number(revM[1]) : 0,
                };
              };
              const isSvcRole = userSession?.role === "ROLE_SERVICE";
              const isSvcQuote = (q) =>
                String(q?.quotationCategory || "").toUpperCase() === "SERVICE" ||
                /^services?$/i.test(String(q?.productType || "").trim());
              const allNumberedQuotes = homeStats.quotes.filter(q =>
                !isDirectQuotation(q) && (!isSvcRole || isSvcQuote(q))
              );
              const nowDt = new Date();
              const thisYm = `${nowDt.getFullYear()}-${String(nowDt.getMonth() + 1).padStart(2, "0")}`;
              const prevDt = new Date(nowDt.getFullYear(), nowDt.getMonth() - 1, 1);
              const lastYm = `${prevDt.getFullYear()}-${String(prevDt.getMonth() + 1).padStart(2, "0")}`;
              const fyStartYear = nowDt.getMonth() + 1 >= 4 ? nowDt.getFullYear() : nowDt.getFullYear() - 1;
              const fyStartIso = `${fyStartYear}-04-01`;
              const fyEndIso = `${fyStartYear + 1}-03-31`;

              const numberedQuotes = allNumberedQuotes.filter((q) => {
                const qd = String(q.quoteDate || "").slice(0, 10);
                if (homePeriod === "THIS_MONTH" && !qd.startsWith(thisYm)) return false;
                if (homePeriod === "LAST_MONTH" && !qd.startsWith(lastYm)) return false;
                if (homePeriod === "THIS_FY" && (qd < fyStartIso || qd > fyEndIso)) return false;
                if (homePeriod === "CUSTOM") {
                  if (homeFromDate && qd < homeFromDate) return false;
                  if (homeToDate && qd > homeToDate) return false;
                }
                const st = String(q.status || "DRAFT").toUpperCase();
                if (homeStatusFilter === "SENT" && !["SENT", "SHARED"].includes(st)) return false;
                if (homeStatusFilter === "DRAFT" && ["SENT", "SHARED"].includes(st)) return false;
                if (!matchesProductFilter(q, homeProductFilter)) return false;
                return true;
              });
              const sharedAll = numberedQuotes.filter((q) =>
                ["SENT", "SHARED"].includes(
                  String(q.status || "").toUpperCase(),
                ),
              );
              const latestSharedBySeq = new Map();
              const unnumberedShared = [];
              sharedAll.forEach((q) => {
                const { seq, rev } = parseSeqRev(q.quoteNumber);
                if (seq == null) {
                  unnumberedShared.push(q);
                  return;
                }
                const prev = latestSharedBySeq.get(seq);
                if (!prev) {
                  latestSharedBySeq.set(seq, { q, rev });
                } else if (
                  rev > prev.rev ||
                  (rev === prev.rev &&
                    String(q.quoteDate || "") >= String(prev.q.quoteDate || ""))
                ) {
                  latestSharedBySeq.set(seq, { q, rev });
                }
              });
              const shared = [
                ...Array.from(latestSharedBySeq.values()).map(
                  (entry) => entry.q,
                ),
                ...unnumberedShared,
              ];
              const latestSharedIds = new Set(
                shared.map((q) => q.id || q.quoteNumber),
              );
              const drafts = numberedQuotes.filter(
                (q) =>
                  !["SENT", "SHARED"].includes(
                    String(q.status || "").toUpperCase(),
                  ),
              );
              const sharedValue = shared.reduce(
                (s, q) => s + (Number(q.grandTotal) || 0),
                0,
              );
              const fmt = (n) =>
                new Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: "INR",
                  maximumFractionDigits: 0,
                }).format(n || 0);

              // Detect missing / true duplicate (same seq & same rev) / unnumbered quotation numbers
              const seqRevCounts = new Map();
              const seqNumsSet = new Set();
              const unnumbered = [];
              const minSeriesSeq = isSvcRole ? 302 : 610;
              allNumberedQuotes.forEach((q) => {
                if (!isSvcRole && isSvcQuote(q)) return;
                const { seq, rev } = parseSeqRev(q.quoteNumber);
                if (seq == null) {
                  unnumbered.push(q.customerName || "Unnamed");
                } else {
                  if (seq >= minSeriesSeq) seqNumsSet.add(seq);
                  const key = `${seq}-R${rev}`;
                  seqRevCounts.set(key, (seqRevCounts.get(key) || 0) + 1);
                }
              });
              const seqNums = Array.from(seqNumsSet).sort((a, b) => a - b);
              const missingSeqs = [];
              for (let i = 1; i < seqNums.length; i += 1) {
                for (let n = seqNums[i - 1] + 1; n < seqNums[i]; n += 1) {
                  missingSeqs.push(n);
                }
              }
              const duplicateSeqs = Array.from(seqRevCounts.entries())
                .filter(([, c]) => c > 1)
                .map(([k]) => k);
              const hasSeqIssue =
                missingSeqs.length > 0 ||
                duplicateSeqs.length > 0 ||
                unnumbered.length > 0;

              const searchTerm = quoteSearch.trim().toLowerCase();
              const filteredQuotes = searchTerm
                ? homeStats.quotes.filter((q) =>
                    [
                      q.quoteNumber,
                      q.customerName,
                      q.productType,
                      q.status,
                    ].some((field) =>
                      String(field || "").toLowerCase().includes(searchTerm),
                    ),
                  )
                : homeStats.quotes;

              return (
                <>
                  {hasSeqIssue && (
                    <div
                      role="alert"
                      style={{
                        padding: "10px 14px",
                        borderRadius: "8px",
                        background: "rgba(239, 68, 68, 0.08)",
                        border: "1px solid rgba(239, 68, 68, 0.35)",
                        color: "#b91c1c",
                        fontSize: "12.5px",
                        fontWeight: 600,
                      }}
                    >
                      ⚠️ Quotation Number Consistency Alert:{" "}
                      {missingSeqs.length > 0 && (
                        <span>
                          Missing sequence no(s) in between:{" "}
                          <strong>{missingSeqs.join(", ")}</strong>.{" "}
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{
                              marginLeft: "6px",
                              padding: "2px 8px",
                              fontSize: "11.5px",
                              borderColor: "rgba(239,68,68,0.45)",
                              color: "#b91c1c",
                            }}
                            onClick={() =>
                              setMissingQuoteModal({
                                quoteNumber: `${missingSeqs[0]}-CUSTOMER-SGEOT-5T-${new Date().getDate()}-${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][new Date().getMonth()]}-${String(new Date().getFullYear()).slice(-2)}`,
                                customerName: "",
                                productType: "Single Girder EOT (SGEOT)",
                                quoteDate: new Date()
                                  .toISOString()
                                  .slice(0, 10),
                                grandTotal: "",
                                error: "",
                              })
                            }
                          >
                            📤 Upload Missing Quotation (Malgudi Format)
                          </button>{" "}
                        </span>
                      )}
                      {duplicateSeqs.length > 0 && (
                        <span>
                          Duplicate sequence no(s):{" "}
                          <strong>{duplicateSeqs.join(", ")}</strong>.{" "}
                        </span>
                      )}
                      {unnumbered.length > 0 && (
                        <span>
                          Unnumbered quote(s):{" "}
                          <strong>{unnumbered.join(", ")}</strong>.
                        </span>
                      )}
                    </div>
                  )}

                  {missingQuoteModal && (
                    <div
                      role="dialog"
                      aria-modal="true"
                      style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(15,23,42,0.55)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 1100,
                        padding: "16px",
                      }}
                      onClick={() => setMissingQuoteModal(null)}
                    >
                      <div
                        className="info-card"
                        style={{
                          width: "100%",
                          maxWidth: "520px",
                          margin: 0,
                          padding: "18px",
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          className="card-head-row"
                          style={{ marginBottom: "10px" }}
                        >
                          <h4 style={{ margin: 0 }}>
                            📤 Upload Missing Quotation (Malgudi Format Only)
                          </h4>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => setMissingQuoteModal(null)}
                          >
                            ✕ Close
                          </button>
                        </div>
                        <form
                          onSubmit={handleUploadMissingQuotation}
                          style={{ display: "grid", gap: "10px" }}
                        >
                          <div>
                            <label className="form-label">
                              Select Quotation PDF (optional — auto-reads
                              filename in Malgudi format)
                            </label>
                            <input
                              type="file"
                              accept=".pdf"
                              className="input-field"
                              onChange={(ev) => handleMissingPdfSelect(ev.target.files?.[0])}
                            />
                            {missingQuoteModal.detectStatus && (
                              <div style={{ fontSize: "11.5px", color: "#10b981", marginTop: "4px", fontWeight: 600 }}>
                                {missingQuoteModal.detectStatus}
                              </div>
                            )}
                          </div>
                          <div>
                            <label className="form-label">
                              Quotation No (Format:
                              Seq-Customer-Product-Cap-DD-MMM-YY)
                            </label>
                            <input
                              required
                              className="input-field"
                              value={missingQuoteModal.quoteNumber}
                              onChange={(ev) =>
                                setMissingQuoteModal((m) => ({
                                  ...m,
                                  quoteNumber: ev.target.value,
                                  error: "",
                                }))
                              }
                            />
                          </div>
                          <div className="form-row-2">
                            <div>
                              <label className="form-label">
                                Customer Name
                              </label>
                              <input
                                required
                                className="input-field"
                                value={missingQuoteModal.customerName}
                                onChange={(ev) =>
                                  setMissingQuoteModal((m) => ({
                                    ...m,
                                    customerName: ev.target.value,
                                  }))
                                }
                              />
                            </div>
                            <div>
                              <label className="form-label">Product Type</label>
                              <input
                                className="input-field"
                                value={missingQuoteModal.productType}
                                onChange={(ev) =>
                                  setMissingQuoteModal((m) => ({
                                    ...m,
                                    productType: ev.target.value,
                                  }))
                                }
                              />
                            </div>
                          </div>
                          <div className="form-row-2">
                            <div>
                              <label className="form-label">
                                Quotation Date
                              </label>
                              <input
                                type="date"
                                className="input-field"
                                value={missingQuoteModal.quoteDate}
                                onChange={(ev) =>
                                  setMissingQuoteModal((m) => ({
                                    ...m,
                                    quoteDate: ev.target.value,
                                  }))
                                }
                              />
                            </div>
                            <div>
                              <label className="form-label">
                                Total Value Incl. GST (₹)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                className="input-field"
                                value={missingQuoteModal.grandTotal}
                                onChange={(ev) =>
                                  setMissingQuoteModal((m) => ({
                                    ...m,
                                    grandTotal: ev.target.value,
                                  }))
                                }
                              />
                            </div>
                          </div>
                          {missingQuoteModal.error && (
                            <div
                              style={{
                                color: "#ef4444",
                                fontSize: "12px",
                                fontWeight: 600,
                              }}
                            >
                              {missingQuoteModal.error}
                            </div>
                          )}
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "flex-end",
                              gap: "8px",
                            }}
                          >
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => setMissingQuoteModal(null)}
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="submit-btn"
                              style={{ width: "auto", padding: "8px 16px" }}
                            >
                              Save Missing Quotation
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(170px, 1fr))",
                      gap: "10px",
                    }}
                  >
                    <div
                      className="info-card"
                      role="button"
                      tabIndex={0}
                      onClick={() => setShowPendingPopup(true)}
                      style={{
                        margin: 0,
                        padding: "12px",
                        cursor: "pointer",
                        borderColor: "rgba(217, 119, 6, 0.4)",
                      }}
                      title="Click to view pending quotations"
                    >
                      <div
                        style={{
                          fontSize: "11.5px",
                          color: "var(--muted-ink)",
                          fontWeight: 600,
                        }}
                      >
                        Pending Quotations (BI Hub) ↗
                      </div>
                      <strong style={{ fontSize: "22px", color: "#d97706" }}>
                        {homeStats.pendingLeadsList.length}
                      </strong>
                    </div>
                    <div
                      className="info-card"
                      style={{ margin: 0, padding: "12px" }}
                    >
                      <div
                        style={{
                          fontSize: "11.5px",
                          color: "var(--muted-ink)",
                          fontWeight: 600,
                        }}
                      >
                        Quotations Shared
                      </div>
                      <strong style={{ fontSize: "22px", color: "#16a34a" }}>
                        {shared.length}
                      </strong>
                    </div>
                    <div
                      className="info-card"
                      style={{ margin: 0, padding: "12px" }}
                    >
                      <div
                        style={{
                          fontSize: "11.5px",
                          color: "var(--muted-ink)",
                          fontWeight: 600,
                        }}
                      >
                        Shared Value (Incl. GST)
                      </div>
                      <strong style={{ fontSize: "18px", color: "#1d4ed8" }}>
                        {fmt(sharedValue)}
                      </strong>
                    </div>
                    <div
                      className="info-card"
                      style={{ margin: 0, padding: "12px" }}
                    >
                      <div
                        style={{
                          fontSize: "11.5px",
                          color: "var(--muted-ink)",
                          fontWeight: 600,
                        }}
                      >
                        Drafts / Saved Workings
                      </div>
                      <strong style={{ fontSize: "22px", color: "#0f172a" }}>
                        {drafts.length} / {homeStats.workingsCount}
                      </strong>
                    </div>
                  </div>

                  <DashboardInsights
                    shared={shared}
                    latestSharedBySeq={latestSharedBySeq}
                    sharedValue={sharedValue}
                    pendingLeadsList={homeStats.pendingLeadsList}
                    fmt={fmt}
                  />

                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "8px",
                        margin: "6px 0 8px",
                      }}
                    >
                      <h4 style={{ margin: 0 }}>
                        Recent Quotations ({filteredQuotes.length}
                        {searchTerm ? ` of ${homeStats.quotes.length}` : ""})
                      </h4>
                      <div
                        style={{
                          display: "flex",
                          gap: "6px",
                          alignItems: "center",
                        }}
                      >
                        <input
                          type="text"
                          className="input-field"
                          name="erp_dash_quote_search"
                          autoComplete="new-password"
                          data-lpignore="true"
                          readOnly
                          onFocus={(e) => e.target.removeAttribute("readOnly")}
                          placeholder="Search quote no, customer, product..."
                          value={quoteSearch}
                          onChange={(e) => setQuoteSearch(e.target.value)}
                          style={{
                            width: "240px",
                            padding: "6px 10px",
                            fontSize: "12.5px",
                          }}
                        />
                        {quoteSearch && (
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: "6px 10px", fontSize: "12px" }}
                            onClick={() => setQuoteSearch("")}
                          >
                            ✕ Clear
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="table-scroll">
                      <table className="quotes-table">
                        <thead>
                          <tr>
                            <th>Quote No</th>
                            <th>Customer</th>
                            <th>Product</th>
                            <th style={{ textAlign: "right" }}>Total (₹)</th>
                            <th>Status</th>
                            <th>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredQuotes.slice(0, 12).map((q, idx) => {
                            const isSuperseded =
                              ["SENT", "SHARED"].includes(
                                String(q.status || "").toUpperCase(),
                              ) && !isDirectQuotation(q) && !latestSharedIds.has(q.id || q.quoteNumber);
                            return (
                              <tr
                                key={q.id || idx}
                                style={
                                  isSuperseded ? { opacity: 0.65 } : undefined
                                }
                              >
                                <td>
                                  <strong>{q.quoteNumber}</strong>
                                  {isSuperseded && (
                                    <span
                                      style={{
                                        marginLeft: "6px",
                                        fontSize: "10.5px",
                                        padding: "1px 6px",
                                        borderRadius: "999px",
                                        background: "rgba(148,163,184,0.2)",
                                        color: "var(--muted-ink)",
                                      }}
                                    >
                                      Revised (Excluded)
                                    </span>
                                  )}
                                </td>
                                <td>{q.customerName}</td>
                                <td>{q.productType}</td>
                                <td style={{ textAlign: "right" }}>
                                  {fmt(q.grandTotal)}
                                </td>
                                <td>{q.status || "DRAFT"}</td>
                                <td>{formatDisplayDate(q.quoteDate)}</td>
                              </tr>
                            );
                          })}
                          {filteredQuotes.length === 0 && (
                            <tr>
                              <td
                                colSpan="6"
                                style={{
                                  textAlign: "center",
                                  color: "var(--muted-ink)",
                                }}
                              >
                                {searchTerm
                                  ? "No matching quotations found."
                                  : "No quotations saved yet."}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {showPendingPopup && (
                    <div
                      role="dialog"
                      aria-modal="true"
                      style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(15, 23, 42, 0.55)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 1000,
                        padding: "16px",
                      }}
                      onClick={() => setShowPendingPopup(false)}
                    >
                      <div
                        className="info-card"
                        style={{
                          width: "100%",
                          maxWidth: "680px",
                          maxHeight: "80vh",
                          overflowY: "auto",
                          margin: 0,
                          padding: "16px",
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          className="card-head-row"
                          style={{ marginBottom: "10px" }}
                        >
                          <h4 style={{ margin: 0 }}>
                            📋 Pending Quotations (
                            {homeStats.pendingLeadsList.length})
                          </h4>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => setShowPendingPopup(false)}
                          >
                            ✕ Close
                          </button>
                        </div>
                        {homeStats.pendingLeadsList.length === 0 ? (
                          <p style={{ color: "var(--muted-ink)", fontSize: "13px" }}>
                            No pending QUOTATION REQ. enquiries found.
                          </p>
                        ) : (
                          <div style={{ display: "grid", gap: "8px" }}>
                            {homeStats.pendingLeadsList.map((lead, idx) => (
                              <div
                                key={idx}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  gap: "10px",
                                  padding: "8px 10px",
                                  border: "1px solid #e2e8f0",
                                  borderRadius: "8px",
                                  fontSize: "12.5px",
                                }}
                              >
                                <div>
                                  <strong>
                                    SR #{lead["Sr No"] || lead["SR NO"] || "-"}
                                  </strong>{" "}
                                  —{" "}
                                  {lead["Company Name"] ||
                                    lead["Company"] ||
                                    "Customer"}
                                  <div
                                    style={{
                                      fontSize: "11.5px",
                                      color: "var(--muted-ink)",
                                    }}
                                  >
                                    {lead["Product Type"] || "Crane"}
                                    {lead["Capacity/Specs"]
                                      ? ` · ${lead["Capacity/Specs"]}`
                                      : ""}
                                    {lead.Date
                                      ? ` · ${formatDisplayDate(lead.Date)}`
                                      : ""}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  className="submit-btn"
                                  style={{
                                    width: "auto",
                                    padding: "6px 12px",
                                    fontSize: "12px",
                                    whiteSpace: "nowrap",
                                  }}
                                  onClick={() => {
                                    setSelectedPendingLead({
                                      leadRef: `LEAD-${lead["Sr No"] || lead["SR NO"] || ""}`,
                                      customerName:
                                        lead["Company Name"] ||
                                        lead["Company"] ||
                                        "",
                                      contactPerson:
                                        lead["Contact Person"] || "",
                                      location: lead.Location || "",
                                      state: lead.State || "Maharashtra",
                                      productType:
                                        lead["Product Type"] || "EOT Crane",
                                      remarks:
                                        lead.Remarks ||
                                        lead["Capacity/Specs"] ||
                                        "",
                                      expectedValue:
                                        lead["Expected Order Value"] || 0,
                                    });
                                    setShowPendingPopup(false);
                                    openModule("quotations");
                                  }}
                                >
                                  Prepare →
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        ) : activeModule === "quotations" && allowedModuleSet.has("quotations") ? (
          <QuotationBuilder
            userSession={userSession}
            initialLead={selectedPendingLead || initialLead}
            initialWorking={pendingWorking}
          />
        ) : activeModule === "costing" && allowedModuleSet.has("costing") ? (
          <CostingEngine
            userSession={userSession}
            onPushToQuotation={(working) => {
              setPendingWorking({ ...working, _ts: Date.now() });
              if (allowedModuleSet.has("quotations")) {
                setActiveModule("quotations");
              }
            }}
          />
        ) : activeModule === "company" && isAdmin ? (
          <CompanySettings
            userSession={userSession}
            onCompanyProfileChange={onCompanyProfileChange}
            onSwitchCompany={onLogout}
          />
        ) : activeModule === "admin" && isAdmin ? (
          <AdminApprovalsPanel
            userSession={userSession}
            onPendingCountChange={setPendingApprovalsCount}
          />
        ) : (
          <div className="card-grid">
            <div className="info-card">
              <h3>🔐 Session Context</h3>
              <ul className="info-list">
                <li className="info-item">
                  <span className="info-label">Current Organization</span>
                  <span className="info-val">{userSession.companyName}</span>
                </li>
                <li className="info-item">
                  <span className="info-label">Tenant ID</span>
                  <span className="info-val">#{userSession.companyId}</span>
                </li>
                <li className="info-item">
                  <span className="info-label">Assigned Role</span>
                  <span className="info-val" style={{ color: "var(--link-ink)" }}>
                    {userSession.role}
                  </span>
                </li>
                <li className="info-item">
                  <span className="info-label">Auth Token</span>
                  <span
                    className="info-val"
                    style={{ fontFamily: "monospace", fontSize: "11px" }}
                  >
                    {userSession.token.slice(0, 20)}...
                  </span>
                </li>
              </ul>
            </div>

            <div className="info-card">
              <h3>🔗 Malgudi BI Hub Bridge</h3>
              <ul className="info-list">
                <li className="info-item">
                  <span className="info-label">BI Hub URL</span>
                  <span className="info-val">{hubUrl.origin}</span>
                </li>
                <li className="info-item">
                  <span className="info-label">Leads API</span>
                  <span className="info-val">GET /api/leads</span>
                </li>
                <li className="info-item">
                  <span className="info-label">ERP Quote API</span>
                  <span className="info-val">POST /api/quotations</span>
                </li>
                <li className="info-item">
                  <span className="info-label">Database</span>
                  <span className="info-val">MySQL (erp_db)</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </main>

      {changePassModal && (
        <div className="modal-backdrop" onClick={() => setChangePassModal(null)}>
          <div className="modal-box" style={{ maxWidth: "420px" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <h3 style={{ margin: 0 }}>🔑 Change My Password</h3>
              <button type="button" className="btn-secondary" onClick={() => setChangePassModal(null)}>✕</button>
            </div>
            <p style={{ fontSize: "12.5px", color: "var(--muted-ink)", marginTop: 0 }}>
              Account: <strong>{userSession.name}</strong> ({userSession.loginId || roleLabel})
            </p>
            {changePassModal.error && (
              <div style={{ padding: "8px 10px", borderRadius: "8px", background: "rgba(239,68,68,0.14)", color: "#dc2626", fontSize: "12.5px", marginBottom: "10px" }}>
                {changePassModal.error}
              </div>
            )}
            {changePassModal.msg && (
              <div style={{ padding: "8px 10px", borderRadius: "8px", background: "rgba(16,185,129,0.14)", color: "#059669", fontSize: "12.5px", marginBottom: "10px" }}>
                {changePassModal.msg}
              </div>
            )}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (changePassModal.newPassword !== changePassModal.confirmPassword) {
                  setChangePassModal((m) => ({ ...m, error: "New password and confirmation do not match.", msg: "" }));
                  return;
                }
                setChangePassModal((m) => ({ ...m, saving: true, error: "", msg: "" }));
                try {
                  const res = await fetch("/api/auth/change-password", {
                    method: "POST",
                    headers: { Authorization: `Bearer ${userSession?.token || ""}`, "Content-Type": "application/json" },
                    body: JSON.stringify({
                      currentPassword: changePassModal.currentPassword,
                      newPassword: changePassModal.newPassword,
                    }),
                  });
                  const data = await res.json().catch(() => ({}));
                  if (res.ok && data.success) {
                    setChangePassModal((m) => ({ ...m, saving: false, currentPassword: "", newPassword: "", confirmPassword: "", msg: data.message || "Password updated." }));
                  } else {
                    setChangePassModal((m) => ({ ...m, saving: false, error: data.message || "Could not update password." }));
                  }
                } catch {
                  setChangePassModal((m) => ({ ...m, saving: false, error: "Network error." }));
                }
              }}
              style={{ display: "grid", gap: "10px" }}
            >
              <input
                type="password"
                className="input-field"
                required
                placeholder="Current Password"
                autoComplete="current-password"
                value={changePassModal.currentPassword}
                onChange={(e) => setChangePassModal((m) => ({ ...m, currentPassword: e.target.value }))}
              />
              <input
                type="password"
                className="input-field"
                required
                minLength={4}
                placeholder="New Password (min 4 characters)"
                autoComplete="new-password"
                value={changePassModal.newPassword}
                onChange={(e) => setChangePassModal((m) => ({ ...m, newPassword: e.target.value }))}
              />
              <input
                type="password"
                className="input-field"
                required
                minLength={4}
                placeholder="Confirm New Password"
                autoComplete="new-password"
                value={changePassModal.confirmPassword}
                onChange={(e) => setChangePassModal((m) => ({ ...m, confirmPassword: e.target.value }))}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
                <button type="button" className="btn-secondary" onClick={() => setChangePassModal(null)}>Close</button>
                <button type="submit" className="submit-btn" style={{ width: "auto", padding: "8px 16px" }} disabled={changePassModal.saving}>
                  {changePassModal.saving ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
