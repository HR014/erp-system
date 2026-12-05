# Malgudi ERP System

ERP prepares and saves techno-commercial crane quotations from a [Malgudi BI Hub](https://github.com/HR014/BI-Hub) enquiry or a manual entry.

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

The browser currently calls the ERP API on local port 8080 and BI Hub on the frontend host at port 3000. A shared deployment needs browser-reachable API URLs, allowed origins and server-enforced authentication and company access. Keep demo login and automatic schema updates in development.

## Quotation workflow

1. Select a Hub enquiry or enter the customer manually. The product controls which technical fields appear. Unspecified values stay blank. Enter zero to display N/A.
2. Add crane and hoist technical sheets. Choose Jib rotation and hoist cross travel separately. KBK and LCS share a template. Goods Lift has its own. Search the catalog with equivalent capacities such as 1T and 1000 kg, or import a hoist workbook. Upload, paste or drop an image onto a technical sheet.
3. Enter or import the commercial schedule. Review each bay, GST, scope, delivery and terms. The default is 100% against Proforma Invoice prior to dispatch.
4. Save the offer. Saving an existing reference updates that quotation within the company. **Revise Quotation** creates a separate revision. **Saved Quotations** opens offers for editing or printing and supports deletion. New offline saves can go into the current browser profile.
5. Export the A4 quotation with its technical annexures, grouped bays and STC. The Outlook action prepares a draft. Use **Mark as Shared** after sending. BI Hub uses **QUOTATION REQ.** for draft saves and **QUOTATION SHARED** for confirmed sharing.

## Developer references

- [Day-wise developer guide](docs/DAY_WISE_LEARNING_GUIDE.md)
- [Database configuration and schema](database/README.md)
- [BI Hub setup guide](https://github.com/HR014/BI-Hub/blob/main/SETUP_GUIDE.md)

Run `npm run build` from `frontend/` and `mvn test` from `backend/` to check changes. Use a development database and sample RFQs for testing.

## Windows sign-in startup

From the ERP checkout, run `Start_Malgudi_AutoBoot.bat --install "C:\path\to\malgudi-hub"` once to register both applications and start them. The launcher starts BI Hub, the ERP frontend, and the Spring Boot API in the background after Windows sign-in. It uses the existing MySQL and ERP backend configuration. If a service fails to start, check `%LOCALAPPDATA%\Malgudi\Startup` for logs. `Start_Malgudi_ERP.bat` starts both applications manually and opens them in the browser.
