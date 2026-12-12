# ERP setup and verification

[Launch commands](README.md#run-the-sample) · [Quotation guide](GUIDEBOOK.md)

## First launch

1. Check `java -version`, `mvn -version`, `node --version` and `npm --version`. Maven should report Java 17.
2. Start the backend from the backend directory. Wait for Spring Boot to finish starting. The first Maven and npm installs require internet access.
3. Start the frontend from its own directory. Open [ERP](http://127.0.0.1:4311) and select the sample company.
4. Start [BI Hub](https://github.com/HR014/BI-Hub) for lead lookup. Manual quotations can be prepared independently.

## Connection checks

| Symptom | Check |
| --- | --- |
| Login screen unavailable | Confirm the Vite terminal shows port 4311. |
| Company selector empty | Check [active companies](http://127.0.0.1:4311/api/companies/active) and the backend log. |
| Sign-in fails | Check the selected company, account approval and the login response in the browser network panel. |
| Lead search unavailable | Confirm that BI Hub is running on 127.0.0.1 port 4310. |
| Saved quote missing | Check the company, quote reference and backend working directory. The demo database path is relative to that directory. |

## Build and restore checks

From `frontend`, run `npm run build`. Review the generated preview with a fictional quotation. To test a restore, stop Spring Boot, copy the local H2 database files and any separately stored attachments to a private backup, and restore to a separate test folder. Verify company selection, saved offers and image rendering before relying on the backup.
