import { craftsmanVariants } from '../data/craftsmanVariants';
import { useState } from 'react';
import * as XLSX from 'xlsx';

function readSheet(book, name) {
  const rows = XLSX.utils.sheet_to_json(book.Sheets[name], {
    header: 1, range: 0, raw: false, defval: '', blankrows: true
  }).map(row => row.map(cell => String(cell).trim()));
  const variants = craftsmanVariants(rows);
  if (variants.length) {
    return {book, name, variants, index:0, title:'Electric Chain Hoist - ' + variants[0].model};
  }
  const columns = [...new Set(rows.flatMap(row => row.flatMap((value, i) => value ? [i] : [])))].sort((a,b) => a-b);
  const header = rows.findIndex(row => row.some(value =>
    /^(parameter|description|particulars|characteristic|item description)s?$/i.test(value)));
  const sample = rows[header] || rows.find(row => row.filter(Boolean).length >= 2) || [];
  const used = columns.filter(i => sample[i]);
  const serial = /^(\d+\.?|#|(?:s|sr|sl)\.?\s*no\.?)$/i.test(sample[used[0]]);
  const key = used[serial && used.length >= 3 ? 1 : 0] ?? columns[0];
  const unit = used.find(i => /^(units?|uom)$/i.test(sample[i])) ?? '';
  const value = used.find(i => i > key && i !== unit) ?? columns.find(i => i !== key);
  return {book, name, rows, columns, header, key, value, unit, start: header + 2,
    end: rows.length, title: 'Hoist - ' + name,
    offset: XLSX.utils.decode_range(book.Sheets[name]['!ref'] || 'A1').s.c};
}

function extract({rows, key, value, unit, start, end}) {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > rows.length ||
      key === value || unit === key || unit === value) return [];
  return rows.slice(start - 1, end).filter(row => row[key] && row[value]).map(row => ({
    key: row[key],
    value: /^0+(\.0+)?$/.test(row[value]) ? 'N/A' : [row[value], row[unit]].filter(Boolean).join(' ')
  }));
}

export default function HoistExcelImport({ onImport }) {
  const [sheet, setSheet] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function selectSheet(book, name) {
    try {
      setSheet(readSheet(book, name));
      setError('');
    } catch {
      setSheet(null);
      setError('Could not read this worksheet.');
    }
  }

  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setSheet(null);
    setError('');
    try {
      const book = XLSX.read(await file.arrayBuffer(), {type:'array'});
      selectSheet(book, book.SheetNames.includes('Chain Hoist Specs') ? 'Chain Hoist Specs' : book.SheetNames[0]);
    } catch {
      setError('Could not open this workbook. Try an unprotected Excel file.');
    } finally {
      setBusy(false);
    }
  }

  const variant = sheet?.variants?.[sheet.index];
  const specs = variant ? Object.entries({
    Make:'Carl Stahl Craftsman', 'Model No.':variant.model, Configuration:variant.configuration,
    'Load Capacity (SWL)':variant.kg + ' kg', 'Standard Catalog Lift':variant.lift + ' m', ...variant.specs
  }).map(([key,value]) => ({key,value})) : sheet ? extract(sheet) : [];
  const change = (field, value) => setSheet({...sheet, [field]: value});
  return (
    <section style={{margin: '16px 0'}}>
      <label className="form-label">Upload hoist technical sheet from Excel
        <input className="input-field" type="file" accept=".xlsx,.xls" disabled={busy} onChange={upload}/>
      </label>
      {busy && <p>Reading workbook...</p>}
      {error && <p role="alert">{error}</p>}
      {sheet && <div className="info-card">
        <div className="form-row-2">
          <label>Worksheet
            <select className="select-field" value={sheet.name} onChange={e => selectSheet(sheet.book, e.target.value)}>
              {sheet.book.SheetNames.map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>Technical sheet title
            <input className="input-field" value={sheet.title} onChange={e => change('title', e.target.value)}/>
          </label>
        </div>
        {variant ? <label>Model, hoist control and cross travel
          <select className="select-field" value={sheet.index} onChange={e => {
            const index = Number(e.target.value);
            setSheet({...sheet,index,title:'Electric Chain Hoist - ' + sheet.variants[index].model});
          }}>
            {sheet.variants.map((item,i) => <option key={i} value={i}>
              {item.kg} kg | {item.model} | {item.configuration}
            </option>)}
          </select>
        </label> : <>
        <div className="form-row-3">
          {[['key','Parameter'], ['value','Model / value'], ['unit','Unit']].map(([field,label]) =>
            <label key={field}>{label}
              <select className="select-field" value={sheet[field] ?? ''} onChange={e => change(field, e.target.value === '' ? '' : Number(e.target.value))}>
                {field === 'unit' && <option value="">None</option>}
                {sheet.columns.map(i => <option key={i} value={i}>
                  {XLSX.utils.encode_col(i + sheet.offset)} {sheet.rows[sheet.header]?.[i] || sheet.rows.find(row => row[i])?.[i]}
                </option>)}
              </select>
            </label>)}
        </div>
        <div className="form-row-2">
          {['start','end'].map(field => <label key={field}>{field === 'start' ? 'First' : 'Last'} data row
            <input className="input-field" type="number" min="1" max={sheet.rows.length} value={sheet[field]}
              onChange={e => change(field, e.target.value === '' ? '' : Number(e.target.value))}/>
          </label>)}
        </div>
        </>}
        <p>{specs.length ? specs.length + ' parameters ready. Review the values before adding.' : 'Choose a worksheet, distinct columns and rows containing parameter and value pairs.'}</p>
        <div style={{maxHeight: 220, overflow: 'auto'}}>
          <table className="quotes-table"><tbody>{specs.map((spec,i) =>
            <tr key={i}><td>{spec.key}</td><td>{spec.value}</td></tr>)}</tbody></table>
        </div>
        <button type="button" className="btn-secondary" disabled={!specs.length} onClick={() => {
          onImport({kind:'hoist', title:sheet.title.trim() || 'Hoist', specs});
          setSheet(null);
        }}>Add Imported Hoist Sheet</button>{' '}
        <button type="button" className="btn-secondary" onClick={() => setSheet(null)}>Cancel</button>
      </div>}
    </section>
  );
}
