# ERP database

ERP uses MySQL through Spring Data JPA and Hibernate. Configure the backend with `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD`. See the [local setup instructions](../readme.md#run-locally).

The JPA entities under `backend/src/main/java/com/erp/entity/` describe the active schema. Companies own users and quotations. Quotation items hold the commercial lines, the technical payload holds specifications and attachments, and rate sheets hold costing inputs. The SQL file in this folder is a placeholder.

Use Hibernate's `update` mode for development. Back up live data and apply reviewed schema migrations before starting an updated backend against it. BI Hub lead, RFQ and sales records are stored separately in JSON.
