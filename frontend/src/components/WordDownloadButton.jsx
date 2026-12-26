import { useState } from "react";
import { downloadQuotationWord } from "../utils/quotationWord";

/** getSheet returns the quotation element, ready for printing. */
export default function WordDownloadButton({ getSheet, name }) {
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      await downloadQuotationWord(getSheet(), name);
    } catch (err) {
      window.alert(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" className="btn-secondary" disabled={busy} onClick={download} title="Download an editable Word copy of this quotation">
      {busy ? "Making Word file..." : "📝 Download Word"}
    </button>
  );
}
