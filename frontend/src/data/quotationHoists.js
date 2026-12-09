import { parseHoistCapacityTonnes } from './quotationRfq.js';
export function getQuotationHoistOptions({capacity,lift}) {
  const tonnes = parseHoistCapacityTonnes(capacity);
  if (!tonnes) return [];
  const model = 'DEMO-H-' + Math.round(tonnes*1000);
  return [{id:model, label:model, title:'Sample electric hoist', rate:500, baseRate:500, baseLift:3, perMtr:100, specs:[{key:'Model', value:model},{key:'Capacity',value:tonnes+' t'},{key:'Lift',value:String(lift || '')}]}];
}
