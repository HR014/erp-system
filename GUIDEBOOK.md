# ERP quotation guidebook

## Service quotations · December 2026

[Service RFQ walkthrough](docs/SERVICE.md) covers upload, attachment retry, manual entry, pricing, draft recovery and sharing checks. Use **Services → Upload RFQ** in BI Hub and select **Prepare quotation** on the saved row. In ERP choose **Service** for manual work. The customer sheet leads directly to Commercials and the final offer. Review service-specific payment, delivery, warranty and scope wording before issue. Equipment quotations retain their technical sheets.

### Review before marking as shared

1. Verify customer, date, reference, site and owner against the original RFQ.
2. Review the service price lines and the GST calculation. Confirm the saved draft reopens with the right amount.
3. Check that the PDF has no technical annexure or drawing reference. Verify actual delivery before marking as shared.
4. Refresh the service register and confirm the quotation number, status and pre-tax amount in the linked lead.

[Installation and stack](readme.md) · [Data privacy and backups](readme.md#-data-privacy--security) · [Developer walkthrough](docs/DAY_WISE_LEARNING_GUIDE.md)

## 1. Sign in to the correct company

Open **Sales → ERP System** in BI Hub or go to [ERP on the host PC](http://localhost:5173/). On another office device use the host's LAN address in place of `localhost`. If ERP does not open, ask for `Start_Malgudi.bat` (in the `malgudi-hub` folder) to be run on the host PC; it starts everything. Sign in with your own Login ID; passwords are not listed in these guides. Select the company, sign in and check the company name and code above the workspace.

The header shows your name and role. Save your draft before choosing **Switch company / Sign out**. Company administrators maintain branding and staff access. HR Groups manages registered companies. If the wrong letterhead appears, verify the selected company before editing any company settings.

## 2. Start or resume an offer

| Situation | Action |
| --- | --- |
| Customer has a Hub enquiry | Select the lead or enter its serial number. Verify the customer, enquiry date and contact details. |
| Customer has no Hub enquiry | Enter the details manually. Use Direct only for work outside the numbered sequence. |
| Offer already exists | Open Saved Quotations and check the reference, customer and status. Continue from that record. |
| Customer wants a formal revision | Use Revise Quotation and select the original offer. Verify the revision reference before saving. |

## 3. Complete the wizard

1. **RFQ & Customer Sheet** — Review the subject and address. Confirm capacity, lift, span, quantity and make against the enquiry. Leave missing requirements blank. In technical fields marked for N/A, zero means not applicable.
2. **Technical & Costing** — Choose SGEOT for a single girder or DGEOT for a double girder. Check rail and busbar requirements separately. For light crane systems use LCS Crane. Add technical sheets for additional equipment and the hoist. Check the model and capacity before accepting imported values. One metric tonne equals 1,000 kg.
3. **Commercials & STC** — Review imported lines bay by bay. Compare quantities, unit rates and totals with the source. Check the scope of supply, customer responsibilities, taxes, payment terms and delivery. Keep internal working costs out of the customer document.
4. **Final Quotation** — Check the subject, offer reference, enquiry date, letterhead, images, annexures and footer in the PDF. Compare the basic value and grand total with the commercial schedule. Save the draft and reopen it before sending.

For **Other / Custom Requirement**, enter the subject and customer details, add or import technical specifications in Step 2 and set the commercial prices manually in Step 3.

### Choose the EOT supply scope

In Step 2, open **Costing Data Sheet** for the current girder type. Tick a component to include its cost. Use the VFD selector to choose one panel per crane. Auto uses the heavy rate for DGEOT and for SGEOT from 7.5 T. The working table shows the selected panel rate before margin. This cost is already part of the crane price.

The pendant, festoon cable, collector, load cell, radio remote and anti-collision device feed the crane cost before margin. Installation is per crane and site transport is per lot. Verify the estimate with and without margin. **Save Draft** keeps the selections with the quotation. **Save Sheet** manages standard rates.

Review **Our Scope** and the final PDF. Confirm customer responsibilities separately and check custom notes for conflicting terms. For manual or imported prices, review the schedule before recalculating. **Calculate Price** replaces single-offer lines. Check multi-bay prices individually.

## 4. Record sharing

A linked draft stays under **QUOTATION REQ.**. Creating a PDF or an Outlook draft does not prove delivery. After sending the offer, use **Mark as Shared** and verify **QUOTATION SHARED** against the correct lead in BI Hub. Compare the shared amount with the basic value before GST. Direct references stay outside the numbered quotation count.

## 5. Work on smaller screens

Use the sidebar arrow to show the modules. Select a module to return to the workspace. The wizard steps wrap on smaller displays. Use print preview to check A4 page breaks before sending.

The device clock controls both applications. Light mode starts at 06:00 and dark mode at 18:00. The theme button shows the mode you can switch to. A manual selection lasts until the next scheduled change in that application. Check the local time zone if two computers show different modes.

## 6. Resolve common problems

| Symptom | Check |
| --- | --- |
| Login opens but the API is unavailable | Check MySQL and the ERP backend on the host. Vite forwards `/api` to port 8080. Review the Windows startup logs listed in the README. |
| BI Hub leads are missing | Check that the same device can open the host on port 3000. Confirm the company and lead serial number. |
| A quotation appears missing | Check the company code, Saved Quotations filters and reference before creating another draft. |
| An image or sheet fails to save | Keep the editor open. Retain the original file, record the error and check the API. Verify the attachment by reopening the saved quotation. |
| An old layout remains | Save work and use Ctrl + F5. On a phone, reload the page. |

Use fictional data for testing. Keep backups, account details, attachments, customer documents and pricing on protected storage. Follow the README restore rehearsal before relying on a backup.

---

## Service Quotations, Discount/Markup & Remote Outlook Behavior

1. **Service Sequence (`302+`) vs. Sales Sequence (`610+`)**:
   - `Quotation.quotationCategory` (`SERVICE` or `SALES`) separates numbering in `QuotationService.java` and `QuotationBuilder.jsx`.
   - `ROLE_SERVICE` accounts are filtered server-side in `QuotationController.java` so Service Team members only view and create Service quotations.
2. **Service Templates (`craneTemplates.js`)**:
   - `SERVICE_QUOTATION_FORMATS` provides ready-to-print commercial and scope templates for **AMC**, **Installation**, **Health Checkup**, and **Spares**.
3. **Discount & Markup (`QuotationBuilder.jsx` + `QuotationService.java`)**:
   - `discountPercent` defaults to `0`; `markupPercent` can be applied across Single Offer or Multi-Area line items via **Apply**.
4. **Remote PC Outlook & .eml Handling**:
   - Host loopback sessions invoke Outlook COM via `/api/quotations/open-outlook-draft` with PDF attachment and foreground window focus, plus `.eml` draft fallback when needed; remote PCs download the PDF in their browser and open `mailto:` on their own machine.

---

## v2.2 Passwords, Module Access Control & Technical-Sheet Hoist Costing (14 Dec 2026)

1. **Change Password & Admin Module Permissions**:
   - Every role can change its password via the header **🔑 Password** button (`/api/auth/change-password`).
   - Admins manage per-user **Module Access** (`Home & Insights`, `Quotation Generator`, `Costing / Working Engine`, `Session & Architecture`) directly inside **Admin Approvals** (`allowedModules`, live-synced via `GET /api/auth/me`).
2. **Hoist Model Locking, Saved Custom Unit Prices & ISMB Sync**:
   - Technical specs (`craftsmanChainSpecs.json`) lock hoist working sheets to exact selected models (including `CA2010F-1-050-C` 500 kg and `CA3216F-1-100-C` 1T), preserve selections across Mounting/Trolley switches, and save edited custom unit prices to server rates (`/api/rates/HOIST_CUSTOM_PRICES` + `erp_saved_hoist_rates`).
   - Unified SGEOT / DGEOT master costing sheets sync multi-hoist costs and selected **ISMB** beam profiles automatically into Step 3 Commercial Schedules.

---

## v2.3 Technical Reference Engine, LCS Scaling, USD Export, PDF Auto-Fit & Phone PWA (21–23 Dec 2026)

1. **Automatic Technical Sheet Reference Engine (`frontend/src/data/technicalSheetRef.js`)**:
   - Auto-fills **SGEOT**, **DGEOT**, and **LCS** (`KBK / LCS Crane`) technical specifications from Carl Stahl datasheet references (`HOIST_DB`), displays design checks, and provides **Refresh Technical Sheet** in Step 2B to recalculate after table edits.
   - **Jib Crane** intentionally stays on the compact `buildJibCraneSpecs` template (`craneTemplates.js`) — it is excluded from `isTechRefSupportedProduct` so no extra calculated structure/foundation/hoist rows are added. **Hoist** sheets also remain untouched.
   - **Merged RFQ 2nd Technical Sheet**: Step 1 & Step 2 include an opt-in selector to merge another enquiry for the same customer and generate a 2nd technical sheet.
2. **Technical Sheet Images (`frontend/public/`)**:
   - **SGEOT**: Select `SGEOT Image (Single Girder)` or `SGEOT Malgudi Installed` together with **CLH 01 (1T)**, **CLH 05 (5T)**, or **CLH 10 (10T)** wire rope hoist images.
   - **LCS**: Carl Stahl LCS Single Girder, Double Girder, 3D system model, and HD Support Structure (both brushed-silver aluminum rail and red steel rail photos), plus Steel Rail, Profile & Craftsman Hoist options.
   - **Jib Crane**: Manual and Motorized Jib Crane images (printed in the technical sheet only).
3. **EOT & LCS Costing / Working Sheet Refinements**:
   - **EOT (`eotCostingMaster.js`)**: Girder plate reference widths updated (`315 → 350 mm`, `415 → 450 mm`); `Rail (recommended)` row removed; `Rail` & `Busbar` deduplicated; `Yes` labels standardized to `Included`; Hoist Make, scope, safety features, and merged pricing stay synced between Technical Sheet and Working Cost. EOT commercial descriptions include Bay length when available and omit redundant Class / VFD brand labels.
   - **LCS (`KbkCostingPanel.jsx` + `QuotationBuilder.jsx`)**: `No. of CT` bridges, `Hoists / Bridge`, and `Travel` (`Manual` / `Motorised`) are editable in the sidebar and initialized directly from Step 2 `techRefOptions` inside the **LCS Standard Working Sheet** modal, scaling working cost live.
   - **Rate Sheets (`RateSheetPanel.jsx`)**: Component and VFD panel rates are editable for all users.
   - **Step 3 Scope & Charges**: One-click **Standard Scope** button; `Packing & Forwarding` displays above Project Cost; zero-value tax/charge rows are hidden on the offer.
4. **International / Export USD (`$`) Quotations**:
   - Switch quotation currency to **USD (`$`)** with an editable FX rate and `0%` GST export mode; `Packing & Forwarding` shows a live USD equivalent.
5. **Step 4 A4 PDF Auto-Fit, Signatures & Outlook Attachment Filenames**:
   - Click **+ Insert Signature** for authorized signatures and toggle **Sales Dept Signoff** per page (or across all pages), aligned cleanly with offer/terms pages.
   - Print/PDF layout uses `256mm` min-height, `break-inside: avoid`, and tighter image/font fit steps so dense technical sheets fit cleanly on a single A4 page without border bleed.
   - Outlook PDF attachments preserve exact spaces and quotation numbers.
6. **Installable Phone App (PWA) & Quick Fetch**:
   - Added `manifest.webmanifest`, `sw.js`, `offline.html`, and app icons so ERP can be added to the phone home screen over office Wi-Fi (`Add to Home Screen`), and fixed **Quick Fetch** usability on mobile screens.
7. **Demo Mode & Launchers**:
   - Replaced real sample company names with fictional fixtures (`DEMO-CRANES`), removed passwords from docs/launchers, and pointed staff startup to `Start_Malgudi.bat` (or `Start_Demo_Mode.bat` for isolated demo mode on ports `4310`/`4311`).
