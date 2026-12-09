const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0
});

export default function WorkingCostTable({ title, rows, total, totalLabel = 'Total Basic Cost' }) {
  const price = (value) => priceFormatter.format(Number(value) || 0);
  return (
    <div className="table-scroll">
      <table className="print-table print-multi-area-table working-cost-table" aria-label={title}>
        <thead>
          <tr className="working-cost-heading"><th colSpan={9}>{title}</th></tr>
          <tr className="working-cost-columns">
            <th scope="col">Sr</th>
            <th scope="col">Description</th>
            <th scope="col">Qty</th>
            <th scope="col">UOM</th>
            <th scope="col">Span (m)</th>
            <th scope="col">Lift (m)</th>
            <th scope="col">Bay (m)</th>
            <th scope="col">Unit Price</th>
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              <td>{index + 1}</td>
              <td>{row.description}</td>
              <td>{row.qty}</td>
              <td>{row.uom || 'NOS'}</td>
              <td>{row.span || '—'}</td>
              <td>{row.liftHeight || '—'}</td>
              <td>{row.bayLength || '—'}</td>
              <td>{price(row.unitPrice)}</td>
              <td>{price(row.qty * row.unitPrice)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="working-cost-total">
            <th colSpan={8} scope="row">{totalLabel}</th>
            <td>{price(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function eotWorkingRows(items, { span, hol, bayLength }) {
  return items.map((item, index) => ({
    description: item.itemName,
    detail: item.description,
    qty: item.quantity,
    uom: item.unit,
    span: index === 0 ? Number(span) : undefined,
    liftHeight: index === 0 ? Number(hol) : undefined,
    bayLength: index === 0 || item.unit === 'MTR' ? Number(bayLength) : undefined,
    unitPrice: item.unitPrice
  }));
}
