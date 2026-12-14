/**
 * Cleanly parse pasted HTML tables, TSV, CSV, or space-delimited clipboard text,
 * and convert commercial / multi-bay Excel/CSV tables into structured sections.
 */

export function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseTableTextAndHtml(html, text) {
  if (!text?.includes('\t') && html && html.includes('<table')) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const trs = Array.from(doc.querySelectorAll('tr'));
    const htmlRows = trs
      .map((tr) =>
        Array.from(tr.querySelectorAll('th,td')).map((td) =>
          (td.textContent || '').replace(/\s+/g, ' ').trim(),
        ),
      )
      .filter((r) => r.some(Boolean));
    if (htmlRows.length > 0) return htmlRows;
  }
  if (!text || !text.trim()) return [];

  const lines = text.split(/\r?\n/);
  const hasTabs = lines.some((l) => l.includes('\t'));
  const commaLines = lines.filter((l) => l.includes(',')).length;
  const isCsv = !hasTabs && commaLines >= Math.min(2, lines.filter((l) => l.trim()).length);

  return lines
    .map((line) => {
      if (line.includes('\t')) return line.split('\t').map((c) => c.trim());
      if (isCsv) return parseCsvLine(line);
      return line.split(/\s{2,}/).map((c) => c.trim());
    })
    .filter((r) => r.some(Boolean));
}

const cleanNum = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const s = String(v || '').replace(/\b(?:INR|Rs\.?)\s*/gi, '').replace(/[₹,\s]/g, '');
  const n = parseFloat(s);
  return Number.isNaN(n) ? 0 : n;
};

const isSummaryRowText = (txt) => {
  const s = String(txt || '').trim();
  return (
    /\btotal\s*\([a-z0-9]+\)/i.test(s) ||
    /^(?:total|sub\s*total|subtotal|grand\s*total|project\s*cost|bay\s*sub\s*total|bay\s*subtotal|area\s*sub\s*total|area\s*subtotal|section\s*sub\s*total|section\s*subtotal|bay\s*total|area\s*total)\b/i.test(
      s,
    )
  );
};

const formatBannerTitle = (raw) =>
  String(raw || '')
    .trim()
    .replace(/\s{2,}/g, ' — ');

const pickBannerText = (row, descIdx) => {
  const descVal = descIdx >= 0 ? String(row[descIdx] || '').trim() : '';
  if (descVal && !/^\d+(?:\.\d+)?$/.test(descVal)) return formatBannerTitle(descVal);
  const candidates = row
    .map((c) => String(c || '').trim())
    .filter((c) => c && c.length > 1 && !/^[x✓✔\-•*]+$/i.test(c) && !/^\d+(?:\.\d+)?$/.test(c));
  return candidates.length ? formatBannerTitle(candidates[0]) : '';
};

export function parseCommercialTableRows(rawRows) {
  const parsedSections = [];
  let currentSection = null;
  let colMap = null;
  let lastTitleCandidate = '';

  for (let i = 0; i < rawRows.length; i += 1) {
    const row = rawRows[i].map((c) => String(c ?? '').trim());
    const nonEmpty = row.filter(Boolean);
    if (nonEmpty.length === 0) continue;

    const joined = nonEmpty.join(' ').toLowerCase();

    // Detect table header row
    const hasDescCol = row.some((c) =>
      /option|description|item|particular|quotation/i.test(c),
    );
    const hasPriceCol = row.some((c) =>
      /unit\s*price|rate|total\s*price|amount|price/i.test(c),
    );
    if (hasDescCol && hasPriceCol) {
      colMap = {
        sl: row.findIndex((c) => /^sl|^sr/i.test(c)),
        desc: row.findIndex((c) =>
          /option|description|item|particular|quotation/i.test(c),
        ),
        qty: row.findIndex((c) => /qty|quantity/i.test(c)),
        unit: row.findIndex((c) => /^unit$|^uom$/i.test(c)),
        span: row.findIndex((c) => /span/i.test(c)),
        lift: row.findIndex((c) => /lift|hol|height/i.test(c)),
        bay: row.findIndex((c) => /bay/i.test(c)),
        rate: row.findIndex((c) =>
          /unit\s*price|rate\s*each|\brate\b(?!\s*total)|\bprice\b/i.test(c),
        ),
        total: row.findIndex((c) => /rate\s*total|\btotal\b|\bamount\b/i.test(c)),
      };
      if (currentSection && currentSection.rows.length === 0 && !lastTitleCandidate) {
        // Keep the banner title detected immediately above a repeated header
      } else {
        const areaTitle =
          lastTitleCandidate || `Bay / Area ${parsedSections.length + 1}`;
        currentSection = { areaName: areaTitle, rows: [] };
        parsedSections.push(currentSection);
        lastTitleCandidate = '';
      }
      continue;
    }

    const descColVal = colMap && colMap.desc >= 0 ? row[colMap.desc] : '';

    // Skip section subtotal / bay subtotal / grand total / project cost rows
    if (
      isSummaryRowText(descColVal) ||
      isSummaryRowText(nonEmpty[0]) ||
      /grand\s*total|bay\s*sub\s*total|bay\s*subtotal|project\s*cost/i.test(joined)
    ) {
      if (!currentSection) {
        lastTitleCandidate = '';
      }
      continue;
    }

    // Banner row before any table header = Area Name candidate
    if (
      !currentSection &&
      nonEmpty.length <= 2 &&
      !/^\d+$/.test(nonEmpty[0])
    ) {
      lastTitleCandidate = formatBannerTitle(nonEmpty.join(' '));
      continue;
    }

    if (currentSection && colMap) {
      const desc = colMap.desc >= 0 ? row[colMap.desc] : '';
      const rawQty = colMap.qty >= 0 ? row[colMap.qty] : '';
      const uom = colMap.unit >= 0 && row[colMap.unit] ? row[colMap.unit] : 'NOS';
      const rawRate = colMap.rate >= 0 ? row[colMap.rate] : '';
      const rawTotal = colMap.total >= 0 ? row[colMap.total] : '';
      const spanVal = colMap.span >= 0 ? row[colMap.span] : '';
      const liftVal = colMap.lift >= 0 ? row[colMap.lift] : '';
      const bayVal = colMap.bay >= 0 ? row[colMap.bay] : '';

      const unitPrice = cleanNum(rawRate);
      const totalVal = cleanNum(rawTotal);
      const parsedQty = rawQty !== '' ? cleanNum(rawQty) : 0;
      const hasExplicitQty = rawQty !== '' && parsedQty > 0;
      const hasAnyNumeric = unitPrice > 0 || totalVal > 0 || hasExplicitQty;

      // Detect inline bay/area banner rows inside a single-header stacked bay table
      // e.g. `x,Bay 01   Hino Block,,,,,,`
      if (!hasAnyNumeric && !spanVal && !liftVal && !bayVal) {
        const banner = pickBannerText(row, colMap.desc);
        if (banner && !/^(?:bay\s*details|quotation\s*by\s*bay)$/i.test(banner)) {
          if (currentSection.rows.length === 0) {
            currentSection.areaName = banner;
          } else {
            currentSection = { areaName: banner, rows: [] };
            parsedSections.push(currentSection);
          }
        }
        continue;
      }

      const qty = hasExplicitQty ? parsedQty : 1;
      if (desc && hasAnyNumeric) {
        const finalRate =
          unitPrice > 0
            ? unitPrice
            : qty > 0
              ? Math.round(totalVal / qty)
              : totalVal;
        currentSection.rows.push({
          description: desc,
          qty,
          uom,
          span: spanVal,
          liftHeight: liftVal,
          bayLength: bayVal,
          unitPrice: finalRate,
        });
      }
    }
  }

  return {
    sections: parsedSections.filter((s) => s.rows.length > 0),
    colMap,
  };
}
