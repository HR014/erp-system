# ERP quotation guidebook

[Setup](SETUP_GUIDE.md) · [Repository overview](README.md) · [BI Hub guide](https://github.com/HR014/BI-Hub/blob/main/GUIDEBOOK.md)

## 1. Choose the company and the enquiry

Select the company at login. Confirm its name and letterhead before creating an offer. Company administrators can maintain the introduction, logo and contact information in Company Settings. Use fictional details when demonstrating the application.

Open **Quotation Generator → RFQ & Customer Sheet**. Fetch an RFQ by serial number, select a lead, or enter the customer manually. Confirm the enquiry date, address, contact, product and subject. A blank specification is awaiting input. Enter zero only where the field indicates N/A.

## 2. Prepare the technical sheets

| Product | Check before proceeding |
| --- | --- |
| EOT crane | Choose SGEOT or DGEOT. Check capacity, span, lift, runway and girder dimensions. Rail and bus bar are independent selections. |
| KBK / LCS | Check the bay lengths, support structure, number of hoists and scope for each bay. Goods Lift is a separate product. |
| Jib crane | Confirm the rotation angle, manual or motorized rotation, and trolley travel. |
| Hoist | Match the make, capacity, lift and model. One metric tonne equals 1,000 kg. |

Add an extra technical sheet for another equipment item. Upload or paste Excel cells, then compare the imported values with the source. Check every bay when a workbook contains merged cells. Add an image beneath the relevant sheet and inspect its proportions in preview.

## 3. Calculate costs and review the price schedule

In **Costing / Working Engine**, review the component rates and margin. Transfer the working to the wizard. In **Commercials & STC**, compare quantities, unit rates, supply and installation lines, basic value, tax and final total. Check supplier scope, customer scope, payment conditions, delivery and validity.

## 4. Save, issue and revise

| Action | Result to check |
| --- | --- |
| Save Draft | Reopen the saved reference and confirm the latest edits. A linked enquiry remains pending until shared. |
| Final Quotation | Check that the subject matches Step 1, the letterhead is correct and each annexure fits its page. Export a new PDF after edits. |
| Mark as Shared | After sending the offer, confirm the linked lead shows QUOTATION SHARED and the pre-tax value in BI Hub. |
| Direct sharing | A separate DIRECT reference keeps the offer outside standard numbering. Use this for independent sharing without lead synchronisation. |
| Revise | Select the prior offer, review the revision number and check the updated PDF before issue. |

## 5. Demonstration exercise

Create a fictional 1-tonne KBK enquiry. Add two bays and a hoist sheet. Save, reopen, change the subject, print to PDF and verify the customer name, scope and total. Create a separate Direct offer and check that the next numbered quotation is unchanged.

## 6. Developer walkthrough

## Day 2 — Follow the React wizard

Read `frontend/src/App.jsx`, `DashboardView.jsx` and `QuotationBuilder.jsx`. Follow an imported lead through `quotationRfq.js` into the customer fields. Start a manual quotation to verify it begins with blank inputs.

## Day 3 — Work with technical and commercial data

Read `craneTemplates.js`, `quotationHoists.js`, `craftsmanVariants.js` and `HoistExcelImport.jsx`. Compare Jib rotation templates, then create a KBK / LCS quotation with two technical sheets and an image. Search the hoist catalog by equivalent capacities. In Step 3, compare a single price schedule with a bay-wise schedule.


### Trace a save

Follow the quotation request from the wizard through the Spring controller to the quotation service. Inspect the response ID and reopen that ID from the saved list. Test a revision and confirm the original remains identifiable. For integrated testing, check the linked lead in the companion demo after marking the offer shared.
