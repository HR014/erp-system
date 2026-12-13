# ERP database

## Service quotations · December 2026

[Service RFQ walkthrough](../docs/SERVICE.md) covers upload, attachment retry, manual entry, pricing, draft recovery and sharing checks. Use **Services → Upload RFQ** in BI Hub and select **Prepare quotation** on the saved row. In ERP choose **Service** for manual work. The customer sheet leads directly to Commercials and the final offer. Review service-specific payment, delivery, warranty and scope wording before issue. Equipment quotations retain their technical sheets.

Keep the linked service lead ID and scope metadata with each quotation when backing up or migrating. Verify the original attachment separately in BI Hub. The GitHub sample uses H2 and must remain separate from the office MySQL database.

ERP uses MySQL through Spring Data JPA and Hibernate. Configure the backend with `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD`. See the [local setup instructions](../readme.md#run-locally).

The JPA entities under `backend/src/main/java/com/erp/entity/` describe the active schema. Companies own users and quotations. Quotation items hold the commercial lines, the technical payload holds specifications and attachments, and rate sheets hold costing inputs. The SQL file in this folder is a placeholder.

Use Hibernate's `update` mode for development. Back up live data and apply reviewed schema migrations before starting an updated backend against it. BI Hub lead, RFQ and sales records are stored separately in JSON.
