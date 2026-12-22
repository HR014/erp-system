# HR Groups ERP System

## Service quotations · December 2026

[Service RFQ walkthrough](docs/SERVICE.md) covers upload, attachment retry, manual entry, pricing, draft recovery and sharing checks. Use **Services → Upload RFQ** in BI Hub and select **Prepare quotation** on the saved row. In ERP choose **Service** for manual work. The customer sheet leads directly to Commercials and the final offer. Review service-specific payment, delivery, warranty and scope wording before issue. Equipment quotations retain their technical sheets.

ERP prepares and saves techno-commercial crane quotations from a [Malgudi BI Hub](https://github.com/HR014/BI-Hub) enquiry or a manual entry.

[Operator guidebook](GUIDEBOOK.md) · [Developer walkthrough](docs/DAY_WISE_LEARNING_GUIDE.md) · [Database setup](database/README.md) · [Backup and recovery](#local-backup-and-handover)

## Daily use

Open [ERP](http://localhost:5173/) on the host or launch **Sales → ERP System** from [BI Hub](http://localhost:3000/). Check the company before selecting a lead. The quotation wizard covers customer details, technical sheets and costing, commercial terms, then PDF review. Reopen a saved offer to continue work on it.

- **Display** — Light mode runs from 6 AM until 6 PM by the local device clock. Dark mode runs overnight. The header switch overrides the schedule until the next change.
- **Account** — The header groups the user name and role. **Switch company / Sign out** returns to sign-in. Save work first.
- **Small screens** — The sidebar collapses on narrow screens. Use the arrow to expand it. Review the final A4 document in print preview.
- **Products** — BI Hub groups SGEOT and DGEOT under EOT Crane for reports. Choose the actual girder type in ERP for its technical and costing inputs.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, JavaScript/JSX, CSS, Vite 7 |
| Excel | SheetJS (xlsx) for hoist specifications and commercial schedules |
| PDF | A4 browser print styles and html2pdf.js |
| Backend | Java 17, Spring Boot 3.5.5, Spring Web, Maven |
| Data | MySQL, Connector/J, Spring Data JPA and Hibernate |
| Integrations | BI Hub REST API, PowerShell and classic Outlook on Windows |

## Run locally

Install Java 17 or later, Maven, MySQL and a Node.js version supported by Vite 7, such as Node 22.12+. Create a development database named `erp_db`. Supply `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD` through the backend process environment. For development, `SPRING_JPA_HIBERNATE_DDL_AUTO=update` lets Hibernate initialize and update its schema.

Run `mvn spring-boot:run` from `backend/` and `npm ci` followed by `npm run dev` from `frontend/`. Open [ERP on port 5173](http://localhost:5173/) and check the [backend on port 8080](http://localhost:8080/api/hello). Start BI Hub separately on port 3000 for live leads. Use these terminal commands if the Windows launchers expect a different checkout layout.

### PC2 / Personal Laptop Setup (MySQL + One-Click Demo Mode)

On PC2 or any clean clone of `malgudi-hub` and `erp-system`:
- **One-Time Full Software Setup (`Setup_PC2.bat`)**: Double-click **`Setup_PC2.bat`** once to check/install Java 17, Maven, Node.js, and MySQL, create `erp_db`, generate local `application.properties` (or import an `erp.sql` backup), and install packages.
- **Run Full Software (without Demo Mode)**: Double-click **`Start_Malgudi.bat`** in the `malgudi-hub` folder to start BI Hub, the ERP screens and the ERP backend together, or **`Start_Full_Software.bat`** / `Start_Malgudi_ERP.bat` here, to open BI Hub (`localhost:3000`) and ERP (`localhost:5173`). Inside either live app, clicking **Demo Mode ↗** automatically launches both Demo Mode servers (`4310` & `4311`).
- **Standalone Demo Mode (Zero MySQL / Java Required)**: Double-click **`Start_Demo_Mode.bat`** (or run `node docs/demo/run-demo.js` / `npm --prefix frontend run demo`) to launch **ERP Demo** (`http://127.0.0.1:4311/?companyCode=DEMO-CRANES`) paired with **BI Hub Demo** (`http://127.0.0.1:4310/login.html`). Use the demo sign-in buttons on the login page.

Vite proxies ERP requests from /api to the backend on port 8080. The browser connects to BI Hub on the ERP host at port 3000. If serving the built frontend separately, route /api to the ERP backend and configure the allowed origins for BI Hub. Keep demo login and automatic schema updates in development.

## Phone app

On the office Wi-Fi, open `http://<office PC address>:5173` on a phone and choose **Add to Home Screen** (Safari) or **Add to Home screen / Install app** (Chrome). ERP gets its own Malgudi icon. Quotations are never stored on the phone. Full steps are in the BI Hub [SETUP_GUIDE](https://github.com/HR014/BI-Hub/blob/main/SETUP_GUIDE.md#-part-7--phone-app-office-wi-fi).

## ERP sign-in and company setup

Use the standard **HR GROUPS** sign-in with your Login ID and password. Choose your company on the sign-in page, or leave it blank for a unique Login ID. Opening ERP from BI Hub preselects the company configured in BI Hub. ERP applies the role assigned to your account after sign-in.

Use **Register Company** to create a company and its initial admin account. New registrations wait for HR Groups to enable access. Existing registrations keep their current access. The admin can add or replace the company's letterhead (PNG or JPEG), introduction, address, contact details, website and registration number under **Company Settings**. These details populate that company's quotation preview, PDF and draft email where relevant. A new company can start with a text letterhead and a sample introduction.

## HR Groups owner console

An HR Groups owner signs in through the standard ERP login and opens **Registered Companies** to see all registered organizations and enable or suspend access. Select **Add Company** to enter a new profile and set up its initial administrator. **Use Demo Details** fills a sample profile for review. Open **View / Edit** to inspect the profile and see administrator names, Login IDs, emails and status. Mark the saved profile as verified after review. Editing company details returns it to **Awaiting review**. Company administrators manage their own company users and quotation branding. Suspension revokes the company's server sessions and preserves its records. After access is restored, company users sign in again.

To provision an owner on a fresh installation, provide `ERP_OWNER_LOGIN` and `ERP_OWNER_PASSWORD` to the backend for one startup. Use a unique login and a password of at least 16 characters. Remove the two environment variables after provisioning. The password is hashed in the database, and a later startup with the same owner login leaves the password intact.

## Quotation & Costing workflow

1. **Costing & Working Engine** (`Costing & Working` tab): Calculate SGEOT, DGEOT, or LCS working sheets from an RFQ or manual inputs, configure LCS and support-structure markup (`%` or `Fixed ₹`) and discount (`%`), review the green LCS Final Costing Sheet & Structure Working (`Total CT = Span + 1m`, floored column count), and push directly into the Quotation Builder.
2. **Step 1 — RFQ & Customer Sheet**: Select a BI Hub enquiry (or fetch by SR No.), choose the equipment type (including Electric Chain Hoist, Electric Wire Rope Hoist, Goods Lift, SGEOT, DGEOT, LCS Crane), and keep capacity synced between `Capacity / SWL (Tons)` and `Quotation Subject Line`. Click **💾 Save Draft** at any point to save in-between progress.
3. **Step 2 — Technical Specifications**: Edit technical parameters (with updated Malgudi Make `UMH-H-ND / ICB` & `UMH-T-ND / ICB` specs for SGEOT/DGEOT, single consolidated hoist sheet, and LCS mandatory fields), upload a technical Excel (`.xlsx`/`.csv`), or click **📋 Paste Excel** to extract copied Excel rows directly.
4. **Step 3 — Commercial Schedule, Scope & STC**: Import or **📋 Paste Commercial Excel** (auto-detecting Single Offer vs. Multi-Area/Bay-wise, supporting `Quotation | Qty | Unit | Rate each | Rate Total` and `Sr. No. | Description | Amount (₹)` column modes), paste **Scope of Supply** directly from Excel (`Our Scope | Customer Scope`), and review GST & terms.
5. **Step 4 — Final Quotation & PDF**. Check the subject, company branding, technical annexures, totals and footer. Review the PDF before sending. Use **Mark as Shared** after sending to update the linked BI Hub lead.

> **Network Access:** Configured for **Office WiFi / Local LAN** (`localhost` and private RFC-1918 LAN IPs) without public internet/tunnel exposure.

## Developer references

- [Day-wise developer guide](docs/DAY_WISE_LEARNING_GUIDE.md)
- [Database configuration and schema](database/README.md)
- [BI Hub setup guide](https://github.com/HR014/BI-Hub/blob/main/SETUP_GUIDE.md)

Run `npm run build` from `frontend/` and `mvn test` from `backend/` to check changes. Use a development database and sample RFQs for testing.

## Windows sign-in startup

From the ERP checkout, run `Start_Malgudi_AutoBoot.bat --install "C:\path\to\malgudi-hub"` once only if you want both applications to start at every Windows sign-in; it adds a "Malgudi Hub and ERP" shortcut to the Startup folder (`shell:startup`), and deleting that shortcut turns it off. Without it, nothing starts until you run a launcher. The launcher starts BI Hub, the ERP frontend, and the Spring Boot API in the background after Windows sign-in. It uses the existing MySQL and ERP backend configuration. If a service fails to start, check `%LOCALAPPDATA%\Malgudi\Startup` for logs. `Start_Malgudi_ERP.bat` starts both applications manually and opens them in the browser.

> **Note:** The Spring Boot backend needs ~45–60 seconds to initialize (Maven compile + Tomcat startup). The launcher waits up to 120 seconds for ports 3000, 5173, and 8080 to become ready before reporting success. Check `%LOCALAPPDATA%\Malgudi\Startup\startup.log` for service output if a port isn't listening.

## Local backup and handover

Run `Backup_Malgudi.bat` on the office host to create a dated folder under `%LOCALAPPDATA%\Malgudi\Backups`. Use `-HubPath` for a different BI Hub checkout or `-BackupRoot` for a restricted drive or folder. The launcher uses the same datasource environment variables as ERP when they are present. Run it when staff are out of the applications to keep linked ERP and BI Hub records aligned.

Each completed folder contains the ERP MySQL dump, BI Hub data and attachments, any site uploads, and a SHA-256 manifest. A folder ending in `.partial` is an incomplete run. The backup excludes previous Lead Tracker backup copies, external drives, browser-only ERP working sheets and preferences, and installation secrets such as the BI Hub `.env`. Record the installed application versions and keep deployment configuration in a separate protected location. Keep a second copy on a separate encrypted drive so the office host can be replaced after drive failure.

For a restore rehearsal, verify every file against `manifest.json` with `Get-FileHash -Algorithm SHA256`. Restore `erp.sql` into a new empty MySQL schema using the MySQL client, then copy `hub-data` into a separate BI Hub checkout's `backend/data` and `hub-uploads` into its `frontend/shared/uploads` if included. Start the test copies with the restored schema, distinct ports, and outbound notifications disabled. Check companies, quotations, RFQs, leads, projects and attachments. Keep the recovery files and live data intact until the test copies pass.

Before handover, have the office team verify startup after a Windows sign-in, access from another office PC, company and role permissions, navigation between ERP and BI Hub, and the RFQ-to-quotation workflow through PDF export and shared value before GST. Test core workflows with internet disconnected and test internal RFQ email separately. Assign a backup owner and agree a schedule and retention period.

---

## 🧩 Architecture & GitHub Code vs. Company Data

- **Separate Repo from BI Hub**: ERP runs as an independent **Spring Boot + MySQL + React** service (`erp-system/`) paired with **BI Hub** (`malgudi-hub/`) over REST APIs. Separating them keeps BI Hub lightweight for any company while allowing organizations to opt into ERP for engineering costing, rate sheets, and multi-page A4 quotation generation.
- **GitHub Feature Development**: `.gitignore` excludes `application.properties`, `frontend/dist/`, `.env`, `**/backups/`, `**/uploads/`, and SQL dumps. Code and feature updates can be pushed/pulled via GitHub (`origin/main`) from any machine, while live MySQL `erp_db` data, credentials, and company uploads remain strictly on the office host.

---

## ⚙️ Service Quotations (302+), Standard Formats, Discount/Markup & Remote Outlook (Dec 2026)

- **Separate Service Quotation Sequence (`302+`) & `ROLE_SERVICE` Isolation**:
  - Service quotations use an independent sequence starting at **302** (`302-<CUSTOMER>-<AMC|INST|HC|SPARES|SVC>-<DD-MMM-YY>`), completely separate from Sales quotations (`610+`).
  - Users with `ROLE_SERVICE` (**Service Team**) only see Service quotations across the backend (`QuotationController` / `QuotationService`), Dashboard, and Quotation Builder.
- **Standard Service Quotation Formats (`SERVICE_QUOTATION_FORMATS`)**:
  - Pre-configured templates for **AMC**, **Installation & Commissioning**, **Health Checkup & Safety Audit**, **Genuine Spares Supply**, and **General Service / Repair** (auto-populating Subject, Scope of Service, Customer Scope, Payment/Delivery Terms, and Line Items).
- **Commercial Discount (%) & Markup (%)**:
  - **Discount (%)** defaults to `0` and deducts from subtotal before GST (`subtotal - discountAmount + packingForwarding`).
  - **Markup (%)** includes an **Apply** button supporting both **Single Offer** and **Multi-Area / Bay-wise** line items.
- **Client-PC Outlook Drafts & Scope Fixes**:
  - Local Outlook COM auto-attach (`POST /api/quotations/open-outlook-draft`) runs only on the host PC (`localhost` / `127.0.0.1`); remote office PCs download the PDF locally and open `mailto:` on their own PC.
  - The `Runway supply (Included)` line only prints when Runway rail, DSL bus bar, or Gantry girder is actually included in the quoted items.

---

## 🛡️ Working Engine Admin Lock, Folder Sync & User Guides (Dec 2026)

- **Detailed ERP Guide**: See [ERP User & Admin Guide](docs/ERP_USER_GUIDE.md) for complete Sales, Service, Costing Engine, and Admin instructions.
- **Working Engine Admin Lock (`CostingEngine.jsx`)**: Base Master Rates & Hoist Escalation (**🔧 Rates — Blue Cells — Admin Only**) are strictly locked to `ROLE_ADMIN`.
- **Saved Quotations Enhancements (`QuotationBuilder.jsx`)**:
  - **Software-Only Filter & Cleanup**: Filter by **ERP Software Only** or click **`🧹 Keep Software Only`**.
  - **Duplicate Prevention & Cleanup**: Checks sequence + revision (`622-R0`) on sync and provides **`🧹 Remove Duplicates`**.
  - **Direct Folder PDF (`📄 PDF`) & Auto-Migration**: Streams exact original PDFs from the configured folder and migrates any older `Saved on this browser` records to the ERP database automatically.
  - **Multi-Product Normalization (`craneTemplates.js`)**: Combined quotations like `DG EOT-10T AND SG EOT 5T` normalize cleanly into **`SGEOT / DGEOT`** across filters and Product Mix.

---

## 🚀 v2.2 Updates (14 Dec 2026 — Passwords, Module Access, Hoist Costing & Outlook Sync)

- **Detailed Guides & Versioned PDFs**:
  - [ERP User & Admin Guide](docs/ERP_USER_GUIDE.md) ([PDF v2.2](docs/Malgudi_ERP_User_Guide_v2.2.pdf))
  - [ERP Operator & Developer Guidebook](GUIDEBOOK.md) ([PDF v2.2](docs/Malgudi_ERP_Guidebook_v2.2.pdf))
- **Self-Service Change Password (`POST /api/auth/change-password`)**: Any signed-in user can update their password directly using the **🔑 Password** button in the ERP header.
- **Per-User Module Access Control (`AdminApprovalsPanel.jsx`, `DashboardView.jsx`, `GET /api/auth/me`)**:
  - Admins can toggle inline **Module Access** checkboxes per user (`home` = **Home & Insights**, `quotations` = **Quotation Generator**, `costing` = **Costing / Working Engine**, `overview` = **Session & Architecture**) persisted in `allowedModules` and refreshed live via `/api/auth/me`.
- **Technical-Sheet-Locked Hoist Models & Persistent Custom Unit Prices**:
  - Corrected D-Series `CA2010F-1-050-C` SWL to **500 kg (`0.5T`)** and added **1T** model `CA3216F-1-100-C` (`craftsmanChainSpecs.json`).
  - Hoist costing & Standard Working Sheet match technical-sheet models directly, preserve selected model lines when switching **Mounting / Trolley**, and persist custom hoist unit prices across reloads (`erp_saved_hoist_rates` + `/api/rates/HOIST_CUSTOM_PRICES`).
- **Unified SGEOT / DGEOT Costing, Multi-Hoist Sync & ISMB Alignment**:
  - Integrated `eotCostingMaster.js` + `craneTemplates.js` unified costing sheets, multi-hoist sidebar sync in `RateSheetPanel.jsx`, and live **ISMB** profile syncing from Costing Engine into `QuotationBuilder.jsx` Gantry Girder descriptions.
- **Hardened Windows Outlook Draft & PDF Attachment (`POST /api/quotations/open-outlook-draft`)**:
  - Improved local Windows Outlook COM foreground launch and downloadable `.eml` fallback with quotation PDF attachment handling for host and office PCs.
