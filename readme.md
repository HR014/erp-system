# ⚙️ ERP System — Engineering Costing & Quotation Platform

**Techno-Commercial Crane Quotation Builder · Costing Engine · Role-Based Multi-Company ERP**

A full-stack ERP web application for configuring industrial crane specifications, computing engineering costing sheets, managing approval workflows, and generating print-ready A4 quotations — designed to pair seamlessly with **[BI Hub (`HR014/BI-Hub`)](https://github.com/HR014/BI-Hub)**.

> **🔒 Public Demo Repository — Zero Real Company Data**  
> This repository ships with **100% fictional demo companies, contacts, quotations, and estimate catalogs only** (no real customer records, phone numbers, POs, quotations, or database dumps). Run **Demo Mode** right away with **zero MySQL or Java setup required**.

---

## ⚡ Quick Start (Demo Mode — Recommended)

Anyone cloning this repository can explore the entire ERP (including full multi-month dashboard charts, costing engine, quotation wizard, and A4 PDF preview) in under 30 seconds:

### 1. Clone the repository (optionally side-by-side with `BI-Hub`)

```bash
git clone https://github.com/HR014/erp-system.git erp-system
# Optional — for paired BI Hub Demo Mode (port 4310):
git clone https://github.com/HR014/BI-Hub.git malgudi-hub
```

### 2. Install frontend dependencies (once)

```bash
cd erp-system/frontend
npm install
cd ..
```

### 3. Launch Demo Mode

| Option | Command / Action | URLs |
|---|---|---|
| **Windows one-click (ERP + Hub Demo)** | Double-click `Start_Demo_Mode.bat` | ERP: `http://127.0.0.1:4311/?companyCode=DEMO-CRANES`<br>Hub: `http://127.0.0.1:4310/login.html` |
| **CLI (ERP Demo only)** | `npm --prefix frontend run demo` | `http://127.0.0.1:4311/?companyCode=DEMO-CRANES` |

### 4. Sign in with Demo Credentials

Company code: **`DEMO-CRANES`** (pre-filled automatically via the URL above). All demo accounts use password **`demo123`**:

| Login ID | Role | Access |
|---|---|---|
| `admin` | `ROLE_ADMIN` | Full access (Dashboard, Quotations, Costing Engine, Master Rates, User Approvals, Company Settings) |
| `sales` | `ROLE_SALES` | Dashboard, Sales Quotations (`601+` series), Costing Engine |
| `service` | `ROLE_SERVICE` | Dashboard & Service Quotations only (`302+` AMC/Installation/Spares/Audit series) |

*(An isolated `trainee` pending account is also included so you can preview the Admin Approval workflow.)*

---

## 📊 Demo Dashboard & Features

Demo Mode (`docs/demo/run-demo.js`) boots an in-memory API + Vite dev server with **14 fictional quotations spanning Jul–Dec 2026** across `SGEOT`, `DGEOT`, `Gantry`, `Jib`, `LCS`, `Electric Wire Rope Hoist`, and `Service` (`302+` series) in `DRAFT`, `SENT`, and `WON` statuses — so every dashboard graph works immediately:

- **Home & Insights Dashboard**: Monthly trend, product mix, status breakdown, Sales vs. Service KPIs, and saved quotation lookup.
- **Costing & Working Engine**: SGEOT, DGEOT, and LCS working sheets with markup (`%` or fixed ₹), discount (`%`), bay/structure calculations, `No. of CT` / `Hoists per Bridge` / `Travel` scaling (editable in sidebar and Standard Working Sheet modal), girder plate sizing (`350` / `450 mm` flange widths), component & VFD rate editing for all users (`RateSheetPanel`), and one-click push-to-quotation integration.
- **4-Step Quotation Wizard**:
  1. **Customer & RFQ Sheet** — Pull from BI Hub or enter manually; opt-in selector to merge additional RFQs for the same customer into one offer (generating a 2nd technical sheet); supports **Service** (`302+`) and equipment (`601+`/`610+`) categories.
  2. **Technical Specifications** — Automatic **Technical Sheet Reference Engine** (`technicalSheetRef.js`) for **SGEOT**, **DGEOT**, and **LCS** synced with Carl Stahl datasheets, design checks & **Refresh Technical Sheet** button. **Jib Crane** intentionally stays on the compact `buildJibCraneSpecs` template (no extra calculated rows), and Hoist sheets remain customizable with Excel upload/paste (`.xlsx` / `.csv`). Includes combinable technical sheet images (**SGEOT** + **CLH 01 / 05 / 10** hoist photos, **LCS** Single/Double/3D/aluminum & steel support structure photos, **Jib** Manual/Motorized photos).
  3. **Commercial Schedule, Scope & Terms** — Single Offer & Multi-Area/Bay-wise pricing, one-click **Standard Scope** button, synced Hoist Make / EOT scope / safety features / Bay length, **INR** or **International / Export USD (`$`)** currency (editable FX rate, `0%` GST, live USD equivalent on Packing & Forwarding), `Packing & Forwarding` shown above Project Cost (zero-value rows hidden), discount/markup controls.
  4. **Final A4 Quotation & PDF Preview** — Print-ready multi-page A4 export (`256mm` print min-height, `break-inside: avoid`, automatic font/image fit steps so dense technical sheets fit cleanly without border bleed), click-to-insert authorized signature, per-page **Sales Department Signoff** toggle, and exact quotation filename preserved for Outlook PDF attachments.
- **Installable Phone App (PWA)**: Responsive mobile layout with fixed **Quick Fetch**, `manifest.webmanifest`, `sw.js`, `offline.html`, and home-screen icons (`Add to Home Screen` over office Wi-Fi).
- **Multi-Company & RBAC**: Register companies, configure custom letterheads & intros, approve/reject user signups, control per-user module access (`home`, `quotations`, `costing`, `overview`), and isolate Service vs. Sales quotations.
- **Demo Safety**: Email/Outlook draft triggers are safely simulated in Demo Mode — no external Outlook client or outbound mail is invoked.

---

## 🧩 Architecture

```mermaid
flowchart LR
    UI["React 19 + Vite 7 Frontend<br/>Live: :5173 · Demo: :4311"] -->|"/api proxy"| API["Spring Boot 3.5.5 API (Java 17)<br/>Live: :8080"]
    API --> DB[("MySQL 8.x (erp_db)")]
    UI <-->|"REST API (/api/erp/leads)"| Hub["BI Hub (Node.js / Express)<br/>Live: :3000 · Demo: :4310"]
```

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 7, JavaScript/JSX, CSS, SheetJS (`xlsx`), `html2pdf.js` |
| **Backend** | Java 17, Spring Boot 3.5.5, Spring Web, Spring Data JPA / Hibernate, Maven |
| **Database** | MySQL 8.x (`mysql-connector-j`) |
| **Demo Mode** | Standalone Node.js server (`docs/demo/run-demo.js`) wrapping Vite middleware with in-memory fixtures |

---

## 📁 Folder Structure

```text
erp-system/
├── readme.md                  # This guide
├── GUIDEBOOK.md               # Operator & architecture guide
├── Setup_PC2.bat / .ps1       # Automated local MySQL + prerequisites setup
├── Start_Demo_Mode.bat        # One-click Demo Mode (ERP 4311 + Hub 4310)
├── Start_Full_Software.bat    # Full live launcher (MySQL + Hub + ERP)
├── Start_Malgudi_AutoBoot.*   # Coordinated startup script (ports 3000/5173/8080)
├── Backup_Malgudi.*           # Local backup utility with SHA-256 manifest
│
├── backend/
│   ├── pom.xml                # Maven build (Spring Boot 3.5.5, Java 17)
│   └── src/main/
│       ├── java/com/erp/      # Controllers, services, entities, repositories, config
│       └── resources/
│           └── application.properties.example   # Copy to application.properties locally
│
├── database/
│   ├── README.md              # Database setup notes
│   └── schema.sql             # SQL schema reference
│
├── docs/
│   ├── demo/
│   │   └── run-demo.js        # 🎭 Isolated fictional demo server (port 4311)
│   ├── ERP_USER_GUIDE.md      # Sales, Service, Costing & Admin manual
│   ├── SERVICE.md             # Service quotations walkthrough
│   └── DAY_WISE_LEARNING_GUIDE.md
│
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── public/                # Crane/hoist technical images (SGEOT, DGEOT, CLH 01/05/10, LCS, Jib), PWA manifest & sw.js
    └── src/
        ├── components/        # DashboardView, QuotationBuilder, CostingEngine, KbkCostingPanel, RateSheetPanel, Admin panels, LoginPage
        └── data/              # Fictional fallback catalog, technicalSheetRef.js, eotCostingMaster.js, craneTemplates.js
```

---

## 🏠 Full Live Setup (Private Office / Local PC Only)

To run with persistent MySQL storage (never commit `application.properties` or DB dumps to GitHub):

### Prerequisites
- **Java JDK 17+**
- **Apache Maven**
- **Node.js 22.12+**
- **MySQL Server 8.x**

### Option A — Automated Windows Setup
Run **`Setup_PC2.bat`** once to verify tools, create `erp_db`, write gitignored `backend/src/main/resources/application.properties`, install npm packages, and compile the Maven backend. Then launch with **`Start_Full_Software.bat`**.

### Option B — Manual Terminal Commands

```bash
# 1. Start Spring Boot API (port 8080)
cd erp-system/backend
mvn spring-boot:run

# 2. Start Vite Frontend (port 5173) in a second terminal
cd erp-system/frontend
npm install
npm run dev
```

Open:
- **ERP UI**: `http://localhost:5173`
- **Backend Health**: `http://localhost:8080/api/hello`

> **Production build & test check:**  
> `npm --prefix frontend run build` and `mvn -f backend/pom.xml test`

> **Environment variables (optional alternative to `application.properties`):**  
> `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `SPRING_JPA_HIBERNATE_DDL_AUTO=update`

---

## 🔒 Data Privacy & Security

- **Gitignored secrets & live data:** `application.properties`, `.env`, `**/backups/`, `**/uploads/`, `*.sql.gz`, and `*.dump` are excluded from Git.
- **No real customer data in code:** Fallback leads and reference catalogs in `frontend/src/data/craneTemplates.js` contain **fictional demo entries only**.
- **Owner console provisioning (fresh install):** Pass `ERP_OWNER_LOGIN` and `ERP_OWNER_PASSWORD` (16+ characters) for one startup to create an HR Groups owner account, then unset those variables.
- **Backups:** Run `Backup_Malgudi.bat` locally to dump `erp_db` and Hub files with SHA-256 verification. Store backups on encrypted private storage outside GitHub.

---

## ✨ Recent Updates (Dec 21–23, 2026)

- **Technical Sheet Reference Engine (`technicalSheetRef.js`)**: Auto-populates SGEOT, DGEOT, and LCS specifications with Carl Stahl datasheet specs, design checks, and a **Refresh Technical Sheet** button. **Jib Crane** stays on the compact `buildJibCraneSpecs` template (`dfc0a26`) so no extra calculated rows are added.
- **Merged RFQ 2nd Technical Sheet (`4126728`, `cd4afba`)**: Opt-in selector in Step 1 & Step 2 to merge another inquiry for the same customer and generate a 2nd technical sheet; `Yes` labels standardized to `Included`.
- **Expanded Technical Sheet Images (`403fa07`–`119271f`)**: Added **CLH 01 (1T)**, **CLH 05 (5T)**, and **CLH 10 (10T)** hoist photos (combinable with SGEOT images), plus Carl Stahl LCS Single/Double/3D and aluminum/steel support structure photos.
- **EOT & LCS Costing Sync (`aea909e`–`a333d62`)**: Updated girder plate widths (`315→350`, `415→450 mm`), removed `Rail (recommended)` row and redundant Class/VFD text in EOT commercial descriptions (Bay length included), added editable `No. of CT` / `Hoists per Bridge` / `Travel` scaling in sidebar & LCS Standard Working Sheet modal, and unlocked `RateSheetPanel` editing for all users.
- **Export USD Currency (`533fce6`, `fc49680`)**: Added `USD ($)` quotation mode with editable FX rate, `0%` GST, and live USD equivalent on Packing & Forwarding.
- **A4 PDF Auto-Fit & Signatures (`7f9e4a7`–`856459c`)**: Click-to-insert authorized signature, per-page Sales Department signoff toggle, `256mm` print auto-fit without border bleed, one-click **Standard Scope** button, and exact quotation numbers/spaces preserved on Outlook PDF attachments.
- **Installable Phone App (`42690b0`)**: Added PWA manifest/service worker/offline fallback and fixed Quick Fetch on phones.

---

## 🤝 Companion Repository

- **[BI Hub (`HR014/BI-Hub`)](https://github.com/HR014/BI-Hub)** — Public website, RFQ portal, Lead Tracker, Sales, Projects, Services, Design & Accounts dashboards (Node.js / Express + Chart.js).
