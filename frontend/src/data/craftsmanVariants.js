export function craftsmanVariants(rows) {
  const header = rows.findIndex(row => row[0] === 'Model' && row[3] === 'SWL (Kg)' && row[39] === 'Doc. No.');
  if (header < 0) return [];
  const labels = rows[header];
  const available = value => value && !/^(not offered|n\/a|-)$/i.test(value);
  const variants = [];
  for (const row of rows.slice(header + 1)) {
    const kg = Number(String(row[3]).replaceAll(',', ''));
    if (!kg || !row[0]) continue;
    for (const control of [0, 1]) {
      const model = row[5 + control];
      if (!available(model)) continue;
      for (const travel of [0, 1]) {
        if (!available(row[30 + travel])) continue;
        const configuration = (control ? 'VFD' : 'Contactor') + ' / Cross travel V' + (travel + 1);
        const fields = [...Array.from({length:14}, (_,i)=>9+i), 23+control, 25+control,
          27,28,29,30+travel,32+travel,34+travel,36+travel,38,39];
        const specs = Object.fromEntries(fields.filter(i => available(row[i])).map(i => [labels[i],row[i]]));
        variants.push({kg, model, configuration, lift:Number(row[8]), specs});
      }
    }
  }
  return variants;
}
