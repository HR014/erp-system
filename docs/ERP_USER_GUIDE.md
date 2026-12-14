# Malgudi ERP Core Platform — Complete User & Admin Guide

This guide covers every module inside the **Malgudi ERP System** (`http://<SERVER-IP>:5173`), including Quotation Generation (`610+` Sales & `302+` Service), Costing / Working Engine, Home Insights, Saved Quotations, and Admin Controls.

---

## 1. Access Links, Login & Role Separation

- **Office LAN URL**: `http://<SERVER-IP>:5173` (or click **Sales / Service → Open ERP** inside BI Hub `http://<SERVER-IP>:3000`).
- **Sign In**: Enter your **Login ID** and **Password**.
  - `ROLE_ADMIN`: Full access to **Home & Insights**, **Quotation Generator**, **Costing / Working Engine (incl. Master Rates)**, **Rate Sheets & Settings**, **Admin Approvals**, and **Company Settings**.
  - `ROLE_SALES`: Full access to **Sales Quotations (`610+` series)** and **Costing Calculator** (Master Rates locked).
  - `ROLE_SERVICE`: Isolated access to **Service Quotations (`302+` series)** and **Standard Service Formats**.
- **Change Password**: Click **🔑 Password** in the top header anytime to update your own account password.
- **Forgot Password**: Click **Forgot Password** on the login screen; submit a reset request for **Admin Approval**.

---

## 2. Home & Insights Dashboard

- **Default Filter (`This Month`)**: Shows quotations shared in the current month, with quick switches for **Last Month**, **This FY**, **All Time**, and **Custom Date Range**, plus **Status** (`SENT` / `DRAFT`) and **Product** filters.
- **Accurate Revision Counting (`R1+`)**: When a quotation is revised (`618-R1`, `616-R2`), **Insights only counts the latest revision** so total quoted value is never inflated.
- **Combined Products Normalization**: Offers spanning two products (e.g. `DG EOT-10T AND SG EOT 5T`) group automatically as **`SGEOT / DGEOT`**, matching filters for both Single Girder and Double Girder EOT as well as `SGEOT / DGEOT`.
- **Missing Sequence Alert & Upload**: Highlights any skipped quotation sequence numbers and lets you upload/sync missing PDFs directly.

---

## 3. Quotation Generator Wizard (Steps 1 to 4)

Top navigation bar includes **`➕ New Quotation`**, **`🔄 Revise Quotation`**, **`Quotation Wizard`**, and **`Saved Quotations`**.

### Step 1: RFQ & Customer Sheet
- **Quick Fetch by SR No.**: Enter BI Hub `Sr #` (or Company Name) and press Enter, or pick from **Pending Quotations (BI Hub)**.
- **Combine Multiple Inquiries**: Select 2+ inquiries for the same customer to generate a single consolidated quotation.
- **Sales (`610+`) vs Service (`302+`)**:
  - Sales quotations auto-number from `610-...`.
  - Service quotations auto-number from `302-...` with templates for **AMC**, **Installation & Commissioning**, **Health Checkup**, **Spares**, and **Custom**.

### Step 2: Technical Specifications
- Pre-populated technical tables by crane/hoist/service type (including multi-hoist sheets and multi-bay structures without overwriting prior hoist sheets).
- Supports Excel upload (`.xlsx`/`.csv`) or **`📋 Paste Excel`** directly into the spec grid.

### Step 3: Commercial Price Schedule & Scope
- Supports **Single Offer** and **Multi-Area / Bay-wise** tables.
- **`Apply` Markup (%) & Discount (%)**: Default discount is `0%`. Adjusting Markup or Discount recalculates line items and GST (`18%` CGST+SGST or IGST).
- **`Runway supply (Included)`** appears automatically only when Rail, DSL Bus Bar, or Gantry Girder items are present.

### Step 4: Preview, PDF Export, Outlook Draft & Share
- Inspect A4 pages with `Page X of Y` footer, letterhead, scope notes, and Annexure STC.
- Click **Email / Share**:
  1. **Save PDF**: Downloads the standardized PDF filename and archives to the configured company folder (`Y:\PC2\...`).
  2. **Auto-Attach PDF & Open Outlook Draft**: Opens Outlook on your own client PC (or attaches automatically on host).
  3. **`Mark as Shared`**: Marks status as `SENT` and syncs `QUOTATION SHARED` back to BI Hub with shared value (pre-GST) and date.

---

## 4. Costing / Working Engine (EOT & LCS)

- Work in **Direct Costing** or **RFQ Working (From BI Hub)** mode; save calculations under a **Working Reference No.** (`WRK-...`).
- Compare **Offer A (Complete Crane)** & **Offer B (No Hoist)** and click **`🚀 Push Option A to Quotation`** to transfer specs and prices straight into the Quotation Wizard.
- **🔒 Admin-Only Master Rates (`🔧 Rates — Blue Cells`)**: Only **`ROLE_ADMIN`** accounts can view or modify base structural rates, hoist escalation %, and VFD panel master rates.

---

## 5. Saved Quotations Management

- **Source Filter & Cleanup**: Filter by **All Sources**, **ERP Software Only**, or **Manual / Synced**, or click **`🧹 Keep Software Only`** to remove non-ERP synced copies.
- **Duplicate Prevention & Cleanup**: Sync checks sequence + revision (`622-R0`), preventing duplicates; **`🧹 Remove Duplicates`** cleans any overlapping rows in one click.
- **Direct Folder PDF (`📄 PDF`)**: Opens the exact original PDF directly from the configured Sales (`Y:\PC2\2026-27 Malgudi Pvt Ltd`) or Service (`Y:\PC2\Service Quotations`) folder.
- **Multi-Area & Software PDF Parsing**: Uploading or re-syncing (`🔄 Re-sync ₹0 Amounts`) extracts customer details, multi-table `PROJECT COST` sums, `ANNEXURE 1.x` specs, and `SCOPE & COMMERCIAL PRICE SCHEDULE` line items accurately.
- **Automatic Local-to-Server Migration**: Any older `Saved on this browser` records automatically migrate to the central MySQL database on load.

---

## 6. Admin-Only Modules (`ROLE_ADMIN`)

- **Admin Approvals**: Approve new user registrations and Forgot-Password reset requests, or add/edit company users and roles.
- **Company Settings**: Update company letterhead PNG, introduction, address, GST/PAN/Udyam, and bank details.
- **Module Access Control (Per User)**: Inside **Admin Approvals**, toggle **Home & Insights**, **Quotation Generator**, **Costing / Working Engine**, and **Session & Architecture** checkboxes per staff user to control exactly which tabs they can open.
- **Custom Hoist Unit Prices**: Adjusted hoist unit rates save automatically (`HOIST_CUSTOM_PRICES`) and remain available across sessions while Master Rates stay restricted to `ROLE_ADMIN`.
- **ISMB & Multi-Hoist Costing Sync**: Changing the **ISMB** beam size or switching hoist trolley options updates matching Gantry Girder line descriptions while keeping your selected technical sheet model intact.
- **Quotation Folder Paths**: Configure separate Sales and Service folder paths on the server.
