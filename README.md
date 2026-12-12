# HR Groups ERP System

Prepare a techno-commercial quotation from a [BI Hub](https://github.com/HR014/BI-Hub) enquiry or a manual entry. The wizard keeps technical specifications, working costs, the customer price schedule and the final offer together.

[Quotation guidebook](GUIDEBOOK.md) · [Installation and troubleshooting](SETUP_GUIDE.md) · [BI Hub handover](https://github.com/HR014/BI-Hub/blob/main/GUIDEBOOK.md)

## Run the sample

Install **JDK 17**, **Maven** and **Node.js 22.12+**. On Windows, run **Start_Demo.bat**. For a manual launch, use two terminals from the repository root.

**Terminal 1 — Spring Boot API**

```sh
cd backend
mvn spring-boot:run
```

**Terminal 2 — React application**

```sh
cd frontend
npm ci
npm run dev
```

Open [ERP](http://127.0.0.1:4311), select the demo crane company and sign in with **admin** and **demo-local-only**. Start the BI Hub demo on port 4310 to import leads. The ERP API uses port 4312.

## Quotation and costing workflow

| Workspace | Purpose |
| --- | --- |
| Home & Insights | Search recent offers and review shared value, product mix and revisions. |
| Costing / Working Engine | Compare single-girder, double-girder and KBK/LCS workings, then transfer the selected calculation to the wizard. |
| Quotation Generator | Complete customer details, technical annexures, pricing and terms. Preview the A4 offer. |
| Saved Quotations | Reopen a draft, issue a revision or reprint an offer. |
| Company Settings and Admin Approvals | Manage the selected company profile, branding and approved users. |

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, JavaScript/JSX, CSS, Vite 7 |
| Excel | SheetJS (xlsx) for hoist specifications and commercial schedules |
| PDF | A4 browser print styles and html2pdf.js |
| Backend | Java 17, Spring Boot 3.5.5, Spring Web, Maven |
| Data | H2 file database for the demo, Spring Data JPA and Hibernate |
| Integrations | BI Hub REST API and the Vite API proxy |


## Repository map

- `frontend/src/components/QuotationBuilder.jsx` handles the wizard, saved quotations and print preview.
- `frontend/src/components/quotationReference.js` identifies direct shares and generates their references.
- `frontend/src/data/` contains product templates, workbook readers and illustrative costing data.
- `backend/src/main/java/com/erp/` contains the Spring controllers, services and persistence model.

## Public demo scope

The demo stores records in its own local H2 database. All sample commercial figures and specifications are illustrative. Use fictional records in screenshots and walkthroughs. Keep office databases, real price lists, customer files and credentials outside Git.
