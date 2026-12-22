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
- **Costing & Working Engine**: SGEOT, DGEOT, and LCS working sheets with markup (`%` or fixed ₹), discount (`%`), bay/structure calculations, and push-to-quotation integration.
- **4-Step Quotation Wizard**:
  1. **Customer & RFQ Sheet** — Pull from BI Hub or enter manually; supports **Service** and equipment categories.
  2. **Technical Specifications** — Editable spec sheets with Excel upload/paste support (`.xlsx` / `.csv`).
  3. **Commercial Schedule, Scope & Terms** — Single Offer & Multi-Area/Bay-wise pricing, Scope of Supply paste, GST calculation (`CGST/SGST` or `IGST`), discount/markup controls.
  4. **Final A4 Quotation & PDF Preview** — Print-ready multi-page A4 export via browser print or `html2pdf.js`.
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
    └── src/
        ├── components/        # DashboardView, QuotationBuilder, CostingEngine, Admin panels, LoginPage
        └── data/              # Fictional fallback catalog, costing helpers, technical templates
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

## 🤝 Companion Repository

- **[BI Hub (`HR014/BI-Hub`)](https://github.com/HR014/BI-Hub)** — Public website, RFQ portal, Lead Tracker, Sales, Projects, Services, Design & Accounts dashboards (Node.js / Express + Chart.js).
