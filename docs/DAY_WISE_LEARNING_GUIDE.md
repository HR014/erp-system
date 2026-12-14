# Malgudi ERP developer learning guide

## Service quotations · December 2026

[Service RFQ walkthrough](SERVICE.md) covers upload, attachment retry, manual entry, pricing, draft recovery and sharing checks. Use **Services → Upload RFQ** in BI Hub and select **Prepare quotation** on the saved row. In ERP choose **Service** for manual work. The customer sheet leads directly to Commercials and the final offer. Review service-specific payment, delivery, warranty and scope wording before issue. Equipment quotations retain their technical sheets.

Trace the serviceLead query parameter, the service template and saved metadata in QuotationBuilder.jsx. Test both a linked service draft and an ordinary equipment draft with fictional data in the isolated demo.

Use the [README](../readme.md) for prerequisites, the full tech stack and setup.

For the user workflow, see the [operator guidebook](../GUIDEBOOK.md). Check the display schedule in `frontend/public/clock-theme.js`, its React listener in `frontend/src/App.jsx` and the account controls in `frontend/src/components/DashboardView.jsx`. Test the 06:00 and 18:00 boundaries with a simulated browser clock.

## Day 1 — Run the integrated system

Start BI Hub on port 3000, ERP on 5173 and Spring Boot on 8080 with a development MySQL database. In the browser Network panel, trace the company lookup and lead fetch. Check the URL, origin and response status.

## Day 2 — Follow the React wizard

Read `frontend/src/App.jsx`, `DashboardView.jsx` and `QuotationBuilder.jsx`. Follow an imported lead through `quotationRfq.js` into the customer fields. Start a manual quotation to verify it begins with blank inputs.

## Day 3 — Work with technical and commercial data

Read `craneTemplates.js`, `quotationHoists.js`, `craftsmanVariants.js` and `HoistExcelImport.jsx`. Compare Jib rotation templates, then create an LCS Crane quotation with two technical sheets and an image. Search the hoist catalog by equivalent capacities. In Step 3, compare a single price schedule with a bay-wise schedule.

## Day 4 — Follow a MySQL save

Trace `QuotationController`, `QuotationRequest`, `QuotationService` and the repositories. Follow record matching by company and offer reference, replacement of line items and the GST calculation. See the [database notes](../database/README.md).

| API | Purpose |
| --- | --- |
| `GET /api/companies/active`, `POST /api/auth/login` | Company selection and sign-in |
| `GET /api/quotations`, `GET /api/quotations/{id}` | Saved offers |
| `POST /api/quotations` | Save or update an offer |
| `PATCH /api/quotations/{id}/status` | Update the quotation status |
| `DELETE /api/quotations/{id}` | Delete a saved offer |
| `GET /api/rates`, `PUT /api/rates/{moduleKey}` | Load or update costing rates |

## Day 5 — Sync with BI Hub

Open ERP through the Hub sidebar or load an RFQ in Step 1. Check the Hub status after a draft save and after marking the offer shared. Inspect `CorsConfig.java` and the frontend request URLs when the host and office PCs behave differently.

## Day 6 — Verify print and email PDFs

Export a sample with a tall technical sheet, photo and two bays. Verify that the image is below the table, each bay heading appears once, the terms show the customer enquiry date and the contact emails fit in the footer. The email export uses html2pdf.js. The Outlook draft integration requires classic Outlook on Windows.

## Day 7 — Prepare a deployment

Run `npm run build` and `mvn package`. Configure API URLs and HTTPS on the target host. Implement server-side authentication and company authorization before hosting live data. Store credentials privately, use reviewed schema migrations and test database restore, quotation revision, lead status sync and PDF export in staging.

## Day 8 — Costing Engine, Excel Paste & Office LAN Mode

1. Inspect `CostingEngine.jsx` and `eotCostingMaster.js` to trace SGEOT/DGEOT working sheets, Malgudi Make (`UMH-H-ND / ICB` & `UMH-T-ND / ICB`) hoist parameters in `craneTemplates.js`, and LCS / Support Structure working (`Total CT = Span + 1m`, floored column count, and `%` / `Fixed ₹` markup + discount).
2. In `QuotationBuilder.jsx`, follow how **Upload Technical Excel**, **Paste Excel** (`navigator.clipboard` + LAN fallback), **Paste Scope Excel**, and **Simple vs. Full** commercial column modes feed live `previewData` and A4 PDF output, and how **Save Draft** persists `wizardStep` for resuming in-between quotes.
3. Verify office-LAN-only CORS and Vite server bindings (`localhost` + private LAN IPs, no public tunnel routing).


## Save, issue and revise

| Action | Result to check |
| --- | --- |
| Save Draft | Reopen the saved reference and confirm the latest edits. A linked enquiry remains pending until shared. |
| Final Quotation | Check that the subject matches Step 1, the letterhead is correct and each annexure fits its page. Export a new PDF after edits. |
| Mark as Shared | After sending the offer, confirm the linked lead shows QUOTATION SHARED and the pre-tax value in BI Hub. |
| Direct sharing | A separate DIRECT reference keeps the offer outside standard numbering. Use this for independent sharing without lead synchronisation. |
| Revise | Select the prior offer, review the revision number and check the updated PDF before issue. |
