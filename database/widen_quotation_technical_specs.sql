-- Existing installations may still have the original 64 KiB TEXT column.
ALTER TABLE quotations MODIFY technical_specs_json LONGTEXT NULL;
