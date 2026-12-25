// MALGUDI EOT CRANE COSTING MASTER – SG / DG EOT
// Synchronized with updated 2026-27 SGEOT / DGEOT Costing Dashboard, Crane Reference, Price Reference & Workings

export const DEFAULT_MASTER_RATES = {
  profitMarginPct: 35,
  steelDensity: 7.86,
  scrapPct: 5,
  machiningCostPerCrane: 2000,
  roundBarMaterialRate: 0,
  heatTreatmentRate: 0,
  turningPct: 35,
  gearCuttingPct: 30,
  endCarriageTransportBasis: 'as_template',
  sgGirder: { material: 70, labour: 25, shot: 8, transport: 2 },
  sgPlatform: { material: 70, labour: 25, shot: 8, transport: 2 },
  sgEndCarriage: { material: 56, labour: 25, shot: 3, transport: 5 },
  dgGirder: { material: 65, labour: 25, shot: 5, transport: 5 },
  dgPlatform: { material: 65, labour: 25, shot: 5, transport: 5 },
  dgEndCarriage: { material: 65, labour: 25, shot: 5, transport: 5 },
  panelCost: 165000, // Malgudi (B32)
  panelCostCarlstahl: 65000, // Carlstahl (C32)
  limitSwitchesPendant: 12000,
  loadCellRate: 75000,
  rrcRate: 45000,
  cablePerM: 3500,
  cableTrackPerM: 1500,
  currentCollector: 6000,
  antiCollisionRate: 15000,
  sgIcGantryPerM: 900,
  sgIcBusbarPerM: 500,
  sgIcRailPerM: 500,
  sgIcCrane: 75000,
  sgTransport: 5000,
  dgIcGantryPerM: 1000,
  dgIcBusbarPerM: 500,
  dgIcRailPerM: 500,
  dgIcCrane: 80000,
  dgTransport: 25000,
  malgudiHoistEscalationPct: 0,
  carlstahlHoistEscalationPct: 0
};

// GIRDER SIZING fallback table (Type, Capacity MT, Span up to m, Flange, TopThk, BotThk, WebH, WebThk)
export const GIRDER_SIZING_TABLE = [
  { type: 'SG EOT', cap: 1, spanUpTo: 7, flangeW: 350, topThk: 8, botThk: 12, webH: 450, webThk: 6 },
  { type: 'SG EOT', cap: 1, spanUpTo: 10, flangeW: 350, topThk: 8, botThk: 12, webH: 550, webThk: 6 },
  { type: 'SG EOT', cap: 1, spanUpTo: 15, flangeW: 350, topThk: 8, botThk: 12, webH: 750, webThk: 6 },
  { type: 'SG EOT', cap: 1, spanUpTo: 20, flangeW: 350, topThk: 8, botThk: 12, webH: 900, webThk: 6 },
  { type: 'SG EOT', cap: 1, spanUpTo: 30, flangeW: 350, topThk: 8, botThk: 12, webH: 1250, webThk: 6 },
  { type: 'SG EOT', cap: 2, spanUpTo: 7, flangeW: 350, topThk: 8, botThk: 12, webH: 450, webThk: 6 },
  { type: 'SG EOT', cap: 2, spanUpTo: 10, flangeW: 350, topThk: 8, botThk: 12, webH: 550, webThk: 6 },
  { type: 'SG EOT', cap: 2, spanUpTo: 15, flangeW: 350, topThk: 8, botThk: 12, webH: 750, webThk: 6 },
  { type: 'SG EOT', cap: 2, spanUpTo: 20, flangeW: 350, topThk: 8, botThk: 12, webH: 900, webThk: 6 },
  { type: 'SG EOT', cap: 2, spanUpTo: 30, flangeW: 350, topThk: 8, botThk: 12, webH: 1250, webThk: 6 },
  { type: 'SG EOT', cap: 3, spanUpTo: 7, flangeW: 350, topThk: 8, botThk: 12, webH: 450, webThk: 6 },
  { type: 'SG EOT', cap: 3, spanUpTo: 10, flangeW: 350, topThk: 8, botThk: 12, webH: 550, webThk: 6 },
  { type: 'SG EOT', cap: 3, spanUpTo: 15, flangeW: 350, topThk: 8, botThk: 12, webH: 750, webThk: 6 },
  { type: 'SG EOT', cap: 3, spanUpTo: 20, flangeW: 350, topThk: 8, botThk: 12, webH: 900, webThk: 6 },
  { type: 'SG EOT', cap: 3, spanUpTo: 30, flangeW: 350, topThk: 8, botThk: 12, webH: 1250, webThk: 6 },
  { type: 'SG EOT', cap: 5, spanUpTo: 7, flangeW: 350, topThk: 10, botThk: 16, webH: 450, webThk: 6 },
  { type: 'SG EOT', cap: 5, spanUpTo: 10, flangeW: 350, topThk: 10, botThk: 16, webH: 550, webThk: 6 },
  { type: 'SG EOT', cap: 5, spanUpTo: 15, flangeW: 350, topThk: 10, botThk: 16, webH: 750, webThk: 6 },
  { type: 'SG EOT', cap: 5, spanUpTo: 20, flangeW: 350, topThk: 10, botThk: 16, webH: 1000, webThk: 6 },
  { type: 'SG EOT', cap: 5, spanUpTo: 30, flangeW: 450, topThk: 10, botThk: 14, webH: 1250, webThk: 6 },
  { type: 'SG EOT', cap: 7.5, spanUpTo: 7, flangeW: 350, topThk: 10, botThk: 16, webH: 450, webThk: 6 },
  { type: 'SG EOT', cap: 7.5, spanUpTo: 10, flangeW: 350, topThk: 10, botThk: 16, webH: 550, webThk: 6 },
  { type: 'SG EOT', cap: 7.5, spanUpTo: 15, flangeW: 350, topThk: 10, botThk: 16, webH: 750, webThk: 6 },
  { type: 'SG EOT', cap: 7.5, spanUpTo: 20, flangeW: 350, topThk: 10, botThk: 16, webH: 1000, webThk: 6 },
  { type: 'SG EOT', cap: 7.5, spanUpTo: 30, flangeW: 450, topThk: 10, botThk: 14, webH: 1250, webThk: 6 },
  { type: 'SG EOT', cap: 10, spanUpTo: 7, flangeW: 350, topThk: 12, botThk: 20, webH: 550, webThk: 6 },
  { type: 'SG EOT', cap: 10, spanUpTo: 12, flangeW: 350, topThk: 12, botThk: 20, webH: 750, webThk: 6 },
  { type: 'SG EOT', cap: 10, spanUpTo: 16, flangeW: 350, topThk: 10, botThk: 16, webH: 1000, webThk: 6 },
  { type: 'SG EOT', cap: 10, spanUpTo: 20, flangeW: 450, topThk: 12, botThk: 20, webH: 1000, webThk: 6 },
  { type: 'SG EOT', cap: 10, spanUpTo: 30, flangeW: 450, topThk: 12, botThk: 22, webH: 1250, webThk: 6 },
  { type: 'DG EOT', cap: 15, spanUpTo: 13, flangeW: 250, topThk: 10, botThk: 6, webH: 750, webThk: 6 },
  { type: 'DG EOT', cap: 15, spanUpTo: 15, flangeW: 350, topThk: 14, botThk: 10, webH: 1000, webThk: 6 },
  { type: 'DG EOT', cap: 10, spanUpTo: 30, flangeW: 625, topThk: 18, botThk: 10, webH: 2000, webThk: 8 }
];

// CRANE REFERENCE exact lookup rows: [type, cap, span, webH, webThk, flangeW, topThk, botThk, wheelBase]
export const CRANE_REFERENCE_ROWS = [
  ['SG EOT', 3, 5, 450, 4, 350, 8, 12, '130 1.8 M'],
  ['SG EOT', 3, 6, 450, 4, 350, 8, 12, '130 1.8 M'],
  ['SG EOT', 3, 7, 450, 4, 350, 8, 12, '130 1.8 M'],
  ['SG EOT', 3, 8, 550, 0, 350, 8, 12, '130 1.8 M'],
  ['SG EOT', 3, 9, 550, 0, 350, 8, 12, '130 2.4 M'],
  ['SG EOT', 3, 10, 550, 0, 350, 8, 12, '130 2.4 M'],
  ['SG EOT', 3, 11, 550, 0, 350, 8, 12, '130 2.4 M'],
  ['SG EOT', 3, 12, 625, 0, 350, 8, 12, '130 2.4 M'],
  ['SG EOT', 3, 13, 625, 0, 350, 8, 12, '130 2.4 M'],
  ['SG EOT', 3, 14, 750, 4, 350, 8, 12, '130 2.4 M'],
  ['SG EOT', 3, 15, 750, 4, 350, 8, 12, '160 3.5 M'],
  ['SG EOT', 3, 16, 750, 4, 350, 8, 12, '160 3.5 M'],
  ['SG EOT', 3, 17, 750, 0, 350, 8, 12, '160 3.5 M'],
  ['SG EOT', 3, 18, 750, 0, 350, 8, 12, '160 3.5 M'],
  ['SG EOT', 3, 19, 900, 0, 350, 8, 12, '160 3.5 M'],
  ['SG EOT', 3, 20, 900, 0, 350, 8, 12, '160 3.5 M'],
  ['SG EOT', 3, 21, 1000, 0, 450, 8, 12, '160 4.2 M'],
  ['SG EOT', 3, 22, 1000, 4, 412, 5, 10, '160 4.2 M'],
  ['SG EOT', 3, 25, 1000, 0, 450, 8, 12, '160 4.2 M'],
  ['SG EOT', 3, 28, 1250, 0, 450, 8, 12, '200 4.0 M'],
  ['SG EOT', 3, 30, 1250, 0, 575, 8, 12, '200 4.0 M'],
  ['SG EOT', 5, 4, 450, 0, 350, 10, 16, '130 1.8 M'],
  ['SG EOT', 5, 8, 450, 0, 350, 10, 16, '130 1.8 M'],
  ['SG EOT', 5, 10, 550, 0, 350, 8, 8, '130 1.8 M'],
  ['SG EOT', 5, 11, 550, 0, 350, 12, 12, '130 2.5 M'],
  ['SG EOT', 5, 13, 750, 0, 350, 14, 14, '160 2.5M'],
  ['SG EOT', 5, 15, 720, 0, 350, 16, 16, '160 3.5M'],
  ['SG EOT', 5, 18, 1000, 0, 350, 14, 14, '160 3.5M'],
  ['SG EOT', 5, 20, 1000, 0, 350, 14, 14, '160 3.5M'],
  ['SG EOT', 5, 24, 1250, 0, 450, 12, 12, '200 4.2 M'],
  ['SG EOT', 5, 28, 1250, 0, 450, 16, 16, '200 4.2 M'],
  ['SG EOT', 5, 30, 1250, 0, 550, 12, 12, '200 4.2 M'],
  ['SG EOT', 7.5, 8, 550, 0, 350, 10, 10, '160 1.8 M'],
  ['SG EOT', 7.5, 9, 625, 0, 350, 10, 10, '160 1.8 M'],
  ['SG EOT', 7.5, 10, 750, 0, 350, 10, 10, '160 1.8 M'],
  ['SG EOT', 7.5, 11, 750, 0, 350, 12, 12, '160 2.5 M'],
  ['SG EOT', 7.5, 13, 900, 0, 350, 12, 12, '200 2.5 M'],
  ['SG EOT', 7.5, 15, 1000, 0, 350, 14, 14, '200 3.5 M'],
  ['SG EOT', 7.5, 17, 1000, 0, 450, 14, 14, '200 3.5 M'],
  ['SG EOT', 7.5, 20, 1000, 0, 450, 18, 18, '200 3.5 M'],
  ['SG EOT', 7.5, 24, 1250, 0, 450, 20, 20, '250 4.2 M'],
  ['SG EOT', 7.5, 27, 1250, 0, 450, 22, 22, '250 4.2 M'],
  ['SG EOT', 7.5, 30, 1250, 0, 525, 20, 20, '250 4.2 M'],
  ['SG EOT', 10, 8, 550, 0, 350, 10, 10, '200 1.8 M'],
  ['SG EOT', 10, 9, 750, 0, 350, 10, 10, '200 1.8 M'],
  ['SG EOT', 10, 10, 750, 0, 350, 10, 10, '200 1.8 M'],
  ['SG EOT', 10, 11, 750, 0, 350, 12, 12, '250 2.5 M'],
  ['SG EOT', 10, 13, 900, 0, 350, 14, 14, '250 2.5 M'],
  ['SG EOT', 10, 15, 1000, 0, 360, 16, 16, '250 3.5 M'],
  ['SG EOT', 10, 19, 1000, 0, 450, 18, 18, '250 3.5 M'],
  ['SG EOT', 10, 22, 1250, 0, 450, 20, 20, '250 4.2 M'],
  ['SG EOT', 10, 25, 1250, 0, 450, 22, 22, '250 4.2 M'],
  ['SG EOT', 10, 28, 1250, 0, 525, 20, 20, '320 4.2 M'],
  ['SG EOT', 10, 30, 1325, 0, 575, 20, 20, '320 4.2 M'],
  ['DG EOT', 5, 10, 625, 6, 250, 6, 6, '160 3.0 M'],
  ['DG EOT', 5, 11, 625, 4, 250, 4, 4, '160 3.0 M'],
  ['DG EOT', 5, 12, 625, 6, 250, 6, 6, '160 3.0 M'],
  ['DG EOT', 5, 13, 625, 6, 300, 5, 6, '160 3.0 M'],
  ['DG EOT', 5, 15, 750, 4, 300, 5, 6, '160 3.0 M'],
  ['DG EOT', 5, 18, 750, 4, 330, 5, 8, '160 3.0 M'],
  ['DG EOT', 5, 19, 750, 4, 375, 6, 8, '160 3.0 M'],
  ['DG EOT', 5, 22, 1000, 4, 412, 5, 6, '160 3.5 M'],
  ['DG EOT', 5, 25, 1000, 4, 412, 5, 8, '200 4.0 M'],
  ['DG EOT', 7.5, 10, 625, 6, 250, 5, 6, '160 3.0 M'],
  ['DG EOT', 7.5, 11, 625, 6, 250, 5, 8, '160 3.0 M'],
  ['DG EOT', 7.5, 12, 750, 6, 250, 5, 8, '160 3.0 M'],
  ['DG EOT', 7.5, 14, 750, 6, 300, 5, 8, '160 3.0 M'],
  ['DG EOT', 7.5, 15, 750, 6, 300, 5, 10, '160 3.0 M'],
  ['DG EOT', 7.5, 17, 750, 6, 375, 6, 10, '200 3.0 M'],
  ['DG EOT', 7.5, 19, 1000, 6, 375, 5, 6, '200 3.0 M'],
  ['DG EOT', 7.5, 21, 1000, 6, 375, 5, 8, '200 3.5 M'],
  ['DG EOT', 7.5, 22, 1000, 6, 412, 6, 8, '200 3.5 M'],
  ['DG EOT', 7.5, 25, 1000, 4, 412, 6, 12, '200 4.0 M'],
  ['DG EOT', 10, 10, 625, 5, 250, 5, 8, '200X4 3.0 M'],
  ['DG EOT', 10, 11, 625, 5, 250, 6, 10, '200X4 3.0 M'],
  ['DG EOT', 10, 12, 750, 5, 250, 6, 8, '200X4 3.0 M'],
  ['DG EOT', 10, 13, 750, 5, 250, 6, 10, '200X4 3.0 M'],
  ['DG EOT', 10, 14, 750, 5, 312, 5, 10, '200X4 3.0 M'],
  ['DG EOT', 10, 15, 1000, 5, 312, 5, 6, '200X4 3.0 M'],
  ['DG EOT', 10, 16, 1000, 5, 312, 5, 8, '250X4 3.0 M'],
  ['DG EOT', 10, 18, 1000, 5, 330, 5, 10, '250X4 3.0 M'],
  ['DG EOT', 10, 19, 1000, 5, 375, 5, 8, '250X4 3.0 M'],
  ['DG EOT', 10, 21, 1000, 5, 375, 5, 12, '250X4 3.5 M'],
  ['DG EOT', 10, 23, 1000, 5, 412, 6, 12, '250X4 4.0 M'],
  ['DG EOT', 10, 24, 1250, 5, 450, 6, 8, '250X4 4.0 M'],
  ['DG EOT', 10, 26, 1250, 5, 500, 6, 8, '250X4 4.5 M'],
  ['DG EOT', 10, 28, 1250, 5, 500, 6, 12, '250X4 4.5 M'],
  ['DG EOT', 10, 30, 1250, 5, 500, 6, 14, '250X4 5.0 M'],
  ['DG EOT', 15, 11, 750, 5, 250, 6, 12, '250X4 3.0 M'],
  ['DG EOT', 15, 15, 1000, 5, 312, 5, 10, '250X4 3.0 M'],
  ['DG EOT', 15, 18, 1000, 5, 330, 8, 16, '250X4 3.0 M'],
  ['DG EOT', 15, 20, 1000, 5, 375, 8, 16, '250X4 3.5 M'],
  ['DG EOT', 15, 24, 1250, 6, 500, 6, 10, '200X8 2.0 M'],
  ['DG EOT', 15, 29, 1250, 6, 500, 8, 18, '200X8 2.0 M'],
  ['DG EOT', 15, 33, 1250, 6, 500, 10, 20, '200X8 2.0 M'],
  ['DG EOT', 20, 11, 750, 6, 250, 8, 16, '320X4 3.0 M'],
  ['DG EOT', 20, 15, 1000, 6, 350, 6, 14, '320X4 3.0 M'],
  ['DG EOT', 20, 19, 1000, 6, 412, 10, 16, '320X4 3.0 M'],
  ['DG EOT', 20, 22, 1250, 6, 412, 6, 16, '320X4 3.5 M'],
  ['DG EOT', 20, 25, 1250, 6, 500, 8, 16, '250X8 2.0 M'],
  ['DG EOT', 20, 28, 1500, 6, 500, 8, 16, '250X8 2.0 M'],
  ['DG EOT', 20, 30, 1500, 6, 550, 8, 16, '250X8 2.0 M'],
  ['DG EOT', 30, 14, 1000, 6, 412, 8, 12, '250X8 2.0 M'],
  ['DG EOT', 30, 20, 1250, 6, 500, 10, 12, '320X8 2.0 M'],
  ['DG EOT', 30, 26, 1500, 6, 550, 8, 16, '320X8 2.0 M'],
  ['DG EOT', 30, 30, 1500, 6, 625, 12, 18, '320X8 2.0 M'],
  ['DG EOT', 40, 18, 1250, 6, 500, 12, 16, '320X8 2.0 M'],
  ['DG EOT', 40, 22, 1500, 6, 550, 10, 16, '320X8 2.0 M'],
  ['DG EOT', 40, 26, 1500, 6, 625, 12, 20, '400X8 2.0 M'],
  ['DG EOT', 40, 30, 1500, 8, 625, 16, 25, '400X8 2.0 M'],
  ['DG EOT', 50, 18, 1250, 6, 550, 14, 18, '400X8 2.0 M'],
  ['DG EOT', 50, 24, 1500, 6, 625, 16, 20, '400X8 2.0 M'],
  ['DG EOT', 50, 30, 2000, 8, 625, 10, 20, '400X8 2.0 M']
];

export const LT_WHEEL_BANDS = [
  { type: 'SG EOT', cap: 2, upTo: 12, wheelD: 100, ltKw: 0.37, wheelF: 100 },
  { type: 'SG EOT', cap: 2, upTo: 18, wheelD: 100, ltKw: 0.75, wheelF: 160 },
  { type: 'SG EOT', cap: 2, upTo: 30, wheelD: 100, ltKw: 1.1, wheelF: 200 },
  { type: 'SG EOT', cap: 3, upTo: 12, wheelD: 100, ltKw: 0.37, wheelF: 100 },
  { type: 'SG EOT', cap: 3, upTo: 18, wheelD: 100, ltKw: 0.75, wheelF: 160 },
  { type: 'SG EOT', cap: 3, upTo: 30, wheelD: 100, ltKw: 1.1, wheelF: 200 },
  { type: 'SG EOT', cap: 5, upTo: 12, wheelD: 100, ltKw: 0.37, wheelF: 100 },
  { type: 'SG EOT', cap: 5, upTo: 18, wheelD: 100, ltKw: 0.75, wheelF: 160 },
  { type: 'SG EOT', cap: 5, upTo: 30, wheelD: 100, ltKw: 1.1, wheelF: 200 },
  { type: 'SG EOT', cap: 7.5, upTo: 12, wheelD: 140, ltKw: 0.75, wheelF: 160 },
  { type: 'SG EOT', cap: 7.5, upTo: 18, wheelD: 140, ltKw: 1.1, wheelF: 200 },
  { type: 'SG EOT', cap: 7.5, upTo: 30, wheelD: 140, ltKw: 1.5, wheelF: 250 },
  { type: 'SG EOT', cap: 10, upTo: 12, wheelD: 140, ltKw: 0.75, wheelF: 160 },
  { type: 'SG EOT', cap: 10, upTo: 18, wheelD: 140, ltKw: 1.1, wheelF: 200 },
  { type: 'SG EOT', cap: 10, upTo: 30, wheelD: 140, ltKw: 1.5, wheelF: 250 },
  { type: 'DG EOT', cap: 5, upTo: 12, wheelD: 112, ltKw: 0.37, wheelF: 130 },
  { type: 'DG EOT', cap: 5, upTo: 18, wheelD: 112, ltKw: 0.75, wheelF: 160 },
  { type: 'DG EOT', cap: 5, upTo: 30, wheelD: 112, ltKw: 1.1, wheelF: 200 },
  { type: 'DG EOT', cap: 7.5, upTo: 12, wheelD: 125, ltKw: 0.37, wheelF: 130 },
  { type: 'DG EOT', cap: 7.5, upTo: 18, wheelD: 125, ltKw: 0.75, wheelF: 160 },
  { type: 'DG EOT', cap: 7.5, upTo: 30, wheelD: 125, ltKw: 1.1, wheelF: 200 },
  { type: 'DG EOT', cap: 10, upTo: 12, wheelD: 125, ltKw: 0.37, wheelF: 100 },
  { type: 'DG EOT', cap: 10, upTo: 18, wheelD: 125, ltKw: 0.75, wheelF: 160 },
  { type: 'DG EOT', cap: 10, upTo: 30, wheelD: 125, ltKw: 1.1, wheelF: 200 },
  { type: 'DG EOT', cap: 15, upTo: 12, wheelD: 180, ltKw: 0.75, wheelF: 160 },
  { type: 'DG EOT', cap: 15, upTo: 18, wheelD: 180, ltKw: 1.1, wheelF: 200 },
  { type: 'DG EOT', cap: 15, upTo: 30, wheelD: 180, ltKw: 1.5, wheelF: 260 },
  { type: 'DG EOT', cap: 20, upTo: 12, wheelD: 250, ltKw: 0.75, wheelF: 160 },
  { type: 'DG EOT', cap: 20, upTo: 18, wheelD: 250, ltKw: 1.1, wheelF: 200 },
  { type: 'DG EOT', cap: 20, upTo: 30, wheelD: 250, ltKw: 1.5, wheelF: 260 },
  { type: 'DG EOT', cap: 25, upTo: 12, wheelD: 250, ltKw: 0.75, wheelF: 160 },
  { type: 'DG EOT', cap: 25, upTo: 18, wheelD: 250, ltKw: 1.1, wheelF: 200 },
  { type: 'DG EOT', cap: 25, upTo: 30, wheelD: 250, ltKw: 1.5, wheelF: 260 },
  { type: 'DG EOT', cap: 30, upTo: 12, wheelD: 250, ltKw: 1.5, wheelF: 250 },
  { type: 'DG EOT', cap: 30, upTo: 30, wheelD: 250, ltKw: 2.2, wheelF: 300 },
  { type: 'DG EOT', cap: 40, upTo: 12, wheelD: 250, ltKw: 1.5, wheelF: 250 },
  { type: 'DG EOT', cap: 40, upTo: 30, wheelD: 250, ltKw: 2.2, wheelF: 300 }
];

export const CARLSTAHL_HOIST_DATA = [
  { capKg: 500, hol: 6, wb: 560, hd: 100, wt: 270, price: 315416.85, model: 'CLH 0.5' },
  { capKg: 500, hol: 9, wb: 655, hd: 150, wt: 280, price: 331377.9, model: 'CLH 0.5' },
  { capKg: 500, hol: 12, wb: 750, hd: 200, wt: 285, price: 353638.95, model: 'CLH 0.5' },
  { capKg: 500, hol: 18, wb: 940, hd: 300, wt: 310, price: 379261.05, model: 'CLH 0.5' },
  { capKg: 500, hol: 24, wb: 1130, hd: 400, wt: 325, price: 404883.15, model: 'CLH 0.5' },
  { capKg: 1000, hol: 6, wb: 560, hd: 100, wt: 270, price: 328110.85, model: 'CLH 01' },
  { capKg: 1000, hol: 9, wb: 655, hd: 150, wt: 280, price: 344827.9, model: 'CLH 01' },
  { capKg: 1000, hol: 12, wb: 750, hd: 200, wt: 285, price: 369343.3, model: 'CLH 01' },
  { capKg: 1000, hol: 18, wb: 940, hd: 300, wt: 310, price: 396015.4, model: 'CLH 01' },
  { capKg: 1000, hol: 24, wb: 1130, hd: 400, wt: 325, price: 422855.5, model: 'CLH 01' },
  { capKg: 1600, hol: 6, wb: 560, hd: 100, wt: 270, price: 339910.2, model: 'CLH 1.5' },
  { capKg: 1600, hol: 9, wb: 655, hd: 150, wt: 280, price: 363305.25, model: 'CLH 1.5' },
  { capKg: 1600, hol: 12, wb: 750, hd: 200, wt: 285, price: 386700.3, model: 'CLH 1.5' },
  { capKg: 1600, hol: 18, wb: 940, hd: 300, wt: 310, price: 413456.4, model: 'CLH 1.5' },
  { capKg: 1600, hol: 24, wb: 1130, hd: 400, wt: 325, price: 440212.5, model: 'CLH 1.5' },
  { capKg: 2000, hol: 6, wb: 760, hd: 100, wt: 375, price: 346147.2, model: 'CLH 02' },
  { capKg: 2000, hol: 9, wb: 950, hd: 150, wt: 405, price: 368408.25, model: 'CLH 02' },
  { capKg: 2000, hol: 12, wb: 1140, hd: 210, wt: 435, price: 390669.3, model: 'CLH 02' },
  { capKg: 3000, hol: 6, wb: 760, hd: 100, wt: 375, price: 374087.2, model: 'CLH 03' },
  { capKg: 3000, hol: 9, wb: 950, hd: 150, wt: 405, price: 397482.25, model: 'CLH 03' },
  { capKg: 3000, hol: 12, wb: 1140, hd: 210, wt: 435, price: 420877.3, model: 'CLH 03' },
  { capKg: 3000, hol: 15, wb: 1350, hd: 250, wt: 480, price: 529512.35, model: 'CLH 03' },
  { capKg: 3000, hol: 18, wb: 1560, hd: 300, wt: 500, price: 552813.4, model: 'CLH 03' },
  { capKg: 3000, hol: 21, wb: 1760, hd: 350, wt: 520, price: 576234.45, model: 'CLH 03' },
  { capKg: 3000, hol: 24, wb: 1960, hd: 400, wt: 540, price: 599545.5, model: 'CLH 03' },
  { capKg: 5000, hol: 6, wb: 760, hd: 100, wt: 480, price: 454108.2, model: 'CLH 05' },
  { capKg: 5000, hol: 9, wb: 950, hd: 150, wt: 520, price: 477503.25, model: 'CLH 05' },
  { capKg: 5000, hol: 12, wb: 1140, hd: 210, wt: 560, price: 500898.3, model: 'CLH 05' },
  { capKg: 5000, hol: 15, wb: 1300, hd: 250, wt: 570, price: 622003.35, model: 'CLH 05' },
  { capKg: 5000, hol: 18, wb: 1480, hd: 300, wt: 600, price: 652554.4, model: 'CLH 05' },
  { capKg: 5000, hol: 21, wb: 1660, hd: 350, wt: 620, price: 679755.45, model: 'CLH 05' },
  { capKg: 5000, hol: 24, wb: 1840, hd: 400, wt: 650, price: 707106.5, model: 'CLH 05' },
  { capKg: 7500, hol: 6, wb: 870, hd: 100, wt: 925, price: 727717.2, model: 'CLH 7' },
  { capKg: 7500, hol: 9, wb: 1050, hd: 150, wt: 975, price: 755564.25, model: 'CLH 7' },
  { capKg: 7500, hol: 12, wb: 1230, hd: 200, wt: 1025, price: 783421.8, model: 'CLH 7' },
  { capKg: 7500, hol: 18, wb: 1610, hd: 300, wt: 1150, price: 839136.9, model: 'CLH 7' },
  { capKg: 10000, hol: 6, wb: 870, hd: 100, wt: 950, price: 788953.2, model: 'CLH 10' },
  { capKg: 10000, hol: 9, wb: 1050, hd: 150, wt: 1000, price: 816800.25, model: 'CLH 10' },
  { capKg: 10000, hol: 12, wb: 1230, hd: 200, wt: 1050, price: 844657.8, model: 'CLH 10' },
  { capKg: 10000, hol: 18, wb: 1610, hd: 300, wt: 1175, price: 900372.9, model: 'CLH 10' },
  { capKg: 15000, hol: 6, wb: 1090, hd: 150, wt: 1150, price: 1236316.2, model: 'CLH 11' },
  { capKg: 15000, hol: 8, wb: 1270, hd: 200, wt: 1200, price: 1283916.9, model: 'CLH 11' },
  { capKg: 15000, hol: 12, wb: 1650, hd: 300, wt: 1300, price: 1364376.3, model: 'CLH 11' }
];

export const MALGUDI_HOIST_DATA = [
  { capKg: 1000, hol: 6, model: 'UMH-H-ICB-01', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 140000, wt: 270 },
  { capKg: 1000, hol: 9, model: 'UMH-H-ICB-01', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 148000, wt: 280 },
  { capKg: 1000, hol: 12, model: 'UMH-H-ICB-01', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 156000, wt: 285 },
  { capKg: 2000, hol: 6, model: 'UMH-H-ICB-02', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 155000, wt: 375 },
  { capKg: 2000, hol: 9, model: 'UMH-H-ICB-02', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 165000, wt: 405 },
  { capKg: 2000, hol: 12, model: 'UMH-H-ICB-02', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 175000, wt: 435 },
  { capKg: 3000, hol: 6, model: 'UMH-H-ICB-03', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 160000, wt: 375 },
  { capKg: 3000, hol: 9, model: 'UMH-H-ICB-03', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 170000, wt: 405 },
  { capKg: 3000, hol: 12, model: 'UMH-H-ICB-03', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 180000, wt: 435 },
  { capKg: 5000, hol: 6, model: 'UMH-H-ICB-05', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 195000, wt: 480 },
  { capKg: 5000, hol: 9, model: 'UMH-H-ICB-05', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 207000, wt: 520 },
  { capKg: 5000, hol: 12, model: 'UMH-H-ICB-05', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 219000, wt: 560 },
  { capKg: 7500, hol: 6, model: 'UMH-H-ICB-08', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 255000, wt: 925 },
  { capKg: 7500, hol: 9, model: 'UMH-H-ICB-08', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 270000, wt: 975 },
  { capKg: 7500, hol: 12, model: 'UMH-H-ICB-08', reeving: '4/1', liftSpeed: '4 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 285000, wt: 1025 },
  { capKg: 10000, hol: 6, model: 'UMH-H-ICB-10', reeving: '4/1', liftSpeed: '3.75 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 355000, wt: 950 },
  { capKg: 10000, hol: 9, model: 'UMH-H-ICB-10', reeving: '4/1', liftSpeed: '3.75 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 370000, wt: 1000 },
  { capKg: 10000, hol: 12, model: 'UMH-H-ICB-10', reeving: '4/1', liftSpeed: '3.75 Mtr/Min', ctSpeed: '15 Mtr/Min', price: 385000, wt: 1050 }
];

// Direct DG EOT Crab / Hoist Price Reference (Malgudi Modular Crab NORD + Carlstahl Crab)
export const PRICE_REFERENCE_DG = [
  { capT: 5, carlstahlPrice: 565700, carlstahlHol: 6, nordWt: 900, nordPrice: 407000, elec: 71300, mhKw: 4, ctKw: 0.25 },
  { capT: 7.5, carlstahlPrice: 762400, carlstahlHol: 6, nordWt: 1100, nordPrice: 490000, elec: 74700, mhKw: 5.5, ctKw: 0.37 },
  { capT: 10, carlstahlPrice: 883000, carlstahlHol: 6, nordWt: 1300, nordPrice: 550000, elec: 89200, mhKw: 9.2, ctKw: 0.37 },
  { capT: 12.5, carlstahlPrice: null, carlstahlHol: 6, nordWt: null, nordPrice: null, elec: 91700, mhKw: 9.2, ctKw: 0.75 },
  { capT: 15, carlstahlPrice: 1122000, carlstahlHol: 8, nordWt: 2000, nordPrice: 840000, elec: 93200, mhKw: 11, ctKw: 0.75 },
  { capT: 20, carlstahlPrice: 1806000, carlstahlHol: 6, nordWt: 2500, nordPrice: 1035000, elec: 120200, mhKw: 15, ctKw: 1.1 },
  { capT: 25, carlstahlPrice: 2058500, carlstahlHol: 6, nordWt: 3200, nordPrice: 1135000, elec: 160300, mhKw: 18.5, ctKw: 1.1 },
  { capT: 30, carlstahlPrice: 2113000, carlstahlHol: 6.7, nordWt: 4500, nordPrice: 1525000, elec: 160300, mhKw: 18.5, ctKw: 1.1 },
  { capT: 40, carlstahlPrice: null, carlstahlHol: 8, nordWt: 6000, nordPrice: 1250000, elec: 375400, mhKw: 15, ctKw: 1.5 },
  { capT: 50, carlstahlPrice: null, carlstahlHol: 8, nordWt: 7500, nordPrice: 1450000, elec: 384800, mhKw: 15, ctKw: 2.2 }
];

export const CARLSTAHL_CRAB_SPECS = [
  { capKg: 5000, model: 'CLHD 05-16', stdLift: 9, gauge: 1250, wt: 660, hd: 150, wb: 1000, rope: '8 mm', falls: '4/1', mhKw: '4', liftSpeed: '1–4', ctKw: '0.37 (2 Nos)', ctSpeed: '5–20' },
  { capKg: 7500, model: 'CLHD 05-16', stdLift: 9, gauge: 1400, wt: 965, hd: 150, wb: 1000, rope: '11 mm', falls: '4/1', mhKw: '7.5', liftSpeed: '1.2–4.7', ctKw: '0.55 (2 Nos)', ctSpeed: '5–20' },
  { capKg: 10000, model: 'CLHD 05-16', stdLift: 9, gauge: 1400, wt: 980, hd: 150, wb: 1000, rope: '11 mm', falls: '4/1', mhKw: '9.2', liftSpeed: '1.2–4.7', ctKw: '0.55 (2 Nos)', ctSpeed: '5–20' },
  { capKg: 16000, model: 'CLHD 05-16', stdLift: 8, gauge: 1400, wt: 1620, hd: 150, wb: 1250, rope: '14 mm', falls: '4/1', mhKw: '15', liftSpeed: '1.2–4.7', ctKw: '0.75 (2 Nos)', ctSpeed: '5–20' },
  { capKg: 20000, model: 'CLHD 20', stdLift: 8, gauge: 1800, wt: 2490, hd: 135, wb: 1250, rope: '14 mm', falls: '6/1', mhKw: '15', liftSpeed: '0.75~3', ctKw: '1.1 (x 2 Nos.)', ctSpeed: '5–20' },
  { capKg: 25000, model: 'CLHD 25', stdLift: 8, gauge: 1800, wt: 2490, hd: 135, wb: 1250, rope: '14 mm', falls: '6/1', mhKw: '15', liftSpeed: '0.75~3', ctKw: '1.1 (x 2 Nos.)', ctSpeed: '5–20' },
  { capKg: 30000, model: 'CR 20', stdLift: 6.7, gauge: 1800, wt: 2720, hd: 130, wb: 1520, rope: '16.2 mm', falls: '6/1', mhKw: '15', liftSpeed: '0.6~2.47', ctKw: '1.5 (x 2 Nos)', ctSpeed: '5–20' },
  { capKg: 40000, model: 'CR 32 (4 fall)', stdLift: 8, gauge: 2240, wt: 3789, hd: 170, wb: 1520, rope: '22 mm', falls: '4/1', mhKw: '30', liftSpeed: '0.93~3.7', ctKw: '2.2 (x 2 Nos)', ctSpeed: '5–20' },
  { capKg: 50000, model: 'CR 32 (6 fall)', stdLift: 8, gauge: 2500, wt: 5610, hd: 157, wb: 1750, rope: '22 mm', falls: '6/1', mhKw: '24', liftSpeed: '0.6~2.47', ctKw: '2.2 (x 2 Nos)', ctSpeed: '5–20' }
];

export const DG_TROLLEY_UPLIFT = {
  10000: 0.1681,
  15000: 0.0072
};

export const WHEEL_BLOCK_TABLE = [
  { size: 'Ø125 mm', modelCode: 'CRWB 125', carlstahlPrice: 116865, malgudiPrice: 96000 },
  { size: 'Ø160 mm', modelCode: 'CRWB 160', carlstahlPrice: 153300, malgudiPrice: 118000 },
  { size: 'Ø200 mm', modelCode: 'CRWB 200', carlstahlPrice: 210000, malgudiPrice: 146000 },
  { size: 'Ø250 mm', modelCode: 'CRWB 250', carlstahlPrice: 276780, malgudiPrice: 180000 },
  { size: 'Ø320 mm', modelCode: 'CRWB 320', carlstahlPrice: 371700, malgudiPrice: 244000 },
  { size: 'Ø400 mm', modelCode: 'CRWB 400', carlstahlPrice: 549780, malgudiPrice: 326000 }
];

export const GANTRY_ISMB_MASTER = {
  'ISMB 150': { wtKgM: 15, listedWt: 22, costPerM: 2134 },
  'ISMB 200': { wtKgM: 24.2, listedWt: 31, costPerM: 3007 },
  'ISMB 250': { wtKgM: 37.3, listedWt: 44, costPerM: 4268 },
  'ISMB 300': { wtKgM: 46, listedWt: 47, costPerM: 4559 },
  'ISMB 350': { wtKgM: 52.4, listedWt: 59, costPerM: 5723 },
  'ISMB 400': { wtKgM: 61.5, listedWt: 70, costPerM: 6790 },
  'ISMB 450': { wtKgM: 72.4, listedWt: 81, costPerM: 7857 },
  'ISMB 500': { wtKgM: 86.4, listedWt: 96, costPerM: 9312 },
  'ISMB 550': { wtKgM: 103.7, listedWt: 115, costPerM: 11155 },
  'ISMB 600': { wtKgM: 122.6, listedWt: 134, costPerM: 12998 }
};

export const BUSBAR_MASTER = {
  'Silver Line': 1800,
  'Safe Lane': 1500,
  'Crane Kit NBM': 1500,
  'Aluminium 200A': 3500
};

export const RAIL_MASTER = {
  '40 x 32': 1500,
  '40 x 30': 1500,
  '40 x 40': 1800,
  '50 x 40': 1900,
  '50 x 50': 2500
};

export const CRANE_MOTOR_RATINGS_MASTER = [
  { type: 'SG EOT', cap: 2, hoistKw: '1.5', hoistSpeed: '0.33', ctKw: '0.25 or 0.37', ctSpeed: '5 × 15', ltKw: '0.37 × 2', ltSpeed: '5 × 15' },
  { type: 'SG EOT', cap: 3, hoistKw: '2.2', hoistSpeed: '3 / 1', ctKw: '0.25 or 0.37', ctSpeed: '5 × 15', ltKw: '0.37 × 2 (15 m span)', ltSpeed: '5 × 15' },
  { type: 'SG EOT', cap: 5, hoistKw: '4', hoistSpeed: '0.33', ctKw: '0.37', ctSpeed: '5 × 15', ltKw: '0.37 × 2 (upto 10 m) / 0.75 (10–20 m span)', ltSpeed: '5 × 15' },
  { type: 'SG EOT', cap: 7.5, hoistKw: '5.5', hoistSpeed: '1 / 3', ctKw: '0.75', ctSpeed: '5 × 15', ltKw: '0.75 (upto 12 m) / 1.5 × 2 (> 12 m)', ltSpeed: '5 × 15' },
  { type: 'SG EOT', cap: 10, hoistKw: '7.5', hoistSpeed: '1 / 3', ctKw: '0.75', ctSpeed: '5 × 15', ltKw: '0.75 (upto 12 m) / 1.5 × 2 (> 12 m)', ltSpeed: '5 × 15' },
  { type: 'DG EOT', cap: 5, hoistKw: '4', hoistSpeed: '0.33', ctKw: '0.37 × 2', ctSpeed: '5 × 15', ltKw: '0.37 × 2 (upto 10 m) / 0.75 (10–20 m span)', ltSpeed: '5 × 15' },
  { type: 'DG EOT', cap: 7.5, hoistKw: '5.5', hoistSpeed: '1 / 3', ctKw: '0.37 × 2', ctSpeed: '5 × 15', ltKw: '0.75 × 2 (upto 12 m) / 1.5 × 2 (> 12 m)', ltSpeed: '5 × 15' },
  { type: 'DG EOT', cap: 10, hoistKw: '7.5', hoistSpeed: '1 / 3', ctKw: '0.37 × 2', ctSpeed: '5 × 15', ltKw: '0.75 × 2 (upto 12 m) / 1.5 × 2 (> 12 m)', ltSpeed: '5 × 15' }
];

export const UNISON_HOIST_SPECS_MASTER = [
  { type: 'SG EOT', cap: 1, model: 'Modular crab', rope: '6 mm', falls: '4', hoistSpeed: '3.6 m/min', ctSpeed: '15 m/min', hoistMotor: '1.1 x 1', ctMotor: '0.18 x 1', ctWheel: 'Dia.80 mm, Single Flange.' },
  { type: 'SG EOT', cap: 2, model: 'Modular crab', rope: '8 mm', falls: '4', hoistSpeed: '4 m/min', ctSpeed: '15 m/min', hoistMotor: '2.2 x 1', ctMotor: '0.37 x 1', ctWheel: 'Dia.100 mm, Single Flange.' },
  { type: 'SG EOT', cap: 3, model: 'Modular crab', rope: '8 mm', falls: '4', hoistSpeed: '4 m/min', ctSpeed: '15 m/min', hoistMotor: '3.0 x 1', ctMotor: '0.37 x 1', ctWheel: 'Dia.100 mm, Single Flange.' },
  { type: 'SG EOT', cap: 5, model: 'Modular crab', rope: '10 mm', falls: '4', hoistSpeed: '3.75 m/min', ctSpeed: '15 m/min', hoistMotor: '4.0 x 1', ctMotor: '0.55 x 1', ctWheel: 'Dia.125 mm, Single Flange.' },
  { type: 'SG EOT', cap: 7.5, model: 'Modular crab', rope: '12 mm', falls: '4', hoistSpeed: '3.5 m/min', ctSpeed: '15 m/min', hoistMotor: '5.5 x 1', ctMotor: '0.55 x 1', ctWheel: 'Dia.160 mm, Single Flange.' },
  { type: 'SG EOT', cap: 10, model: 'Modular crab', rope: '14 mm', falls: '4', hoistSpeed: '3.5 m/min', ctSpeed: '15 m/min', hoistMotor: '7.5 x 1', ctMotor: '0.37 x 2', ctWheel: 'Dia.160 mm, Single Flange.' },
  { type: 'DG EOT', cap: 2, model: 'Modular crab', rope: '8 mm', falls: '4', hoistSpeed: '4 m/min', ctSpeed: '15 m/min', hoistMotor: '2.2 x 1', ctMotor: '0.18 x 2', ctWheel: 'Dia.100 mm, Double Flange.' },
  { type: 'DG EOT', cap: 3, model: 'Modular crab', rope: '8 mm', falls: '4', hoistSpeed: '4 m/min', ctSpeed: '15 m/min', hoistMotor: '3.0 x 1', ctMotor: '0.18 x 2', ctWheel: 'Dia.100 mm, Double Flange.' },
  { type: 'DG EOT', cap: 5, model: 'Modular crab', rope: '10 mm', falls: '4', hoistSpeed: '3.75 m/min', ctSpeed: '15 m/min', hoistMotor: '4.0 x 1', ctMotor: '0.37 x 2', ctWheel: 'Dia.130 mm, Double Flange.' },
  { type: 'DG EOT', cap: 7.5, model: 'Modular crab', rope: '12 mm', falls: '4', hoistSpeed: '3.5 m/min', ctSpeed: '15 m/min', hoistMotor: '5.5 x 1', ctMotor: '0.37 x 2', ctWheel: 'Dia.130 mm, Double Flange.' },
  { type: 'DG EOT', cap: 10, model: 'Modular crab', rope: '14 mm', falls: '4', hoistSpeed: '3.5 m/min', ctSpeed: '15 m/min', hoistMotor: '7.5 x 1', ctMotor: '0.37 x 2', ctWheel: 'Dia.130 mm, Double Flange.' },
  { type: 'DG EOT', cap: 15, model: 'Modular crab', rope: '18 mm', falls: '4', hoistSpeed: '3.25 m/min', ctSpeed: '15 m/min', hoistMotor: '11.0 x 1', ctMotor: '0.75 x 2', ctWheel: 'Dia.160 mm, Double Flange.' }
];

function autoWheelBlockSize(capacityMt) {
  const c = Number(capacityMt) || 3;
  if (c <= 3) return 'Ø125 mm';
  if (c <= 5) return 'Ø160 mm';
  if (c <= 7.5) return 'Ø200 mm';
  return 'Ø250 mm';
}

export function getEotGirderSection(craneType, capacity, span) {
  // Prefer exact/next match from Crane Reference table, filling any missing web thickness from Girder Sizing
  const refRows = CRANE_REFERENCE_ROWS
    .filter((r) => r[0] === craneType)
    .sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  const refCap = (refRows.find((r) => r[1] >= capacity) ?? refRows.at(-1))?.[1];
  const refCand = refRows.filter((r) => r[1] === refCap);
  const refRow = refCand.find((r) => r[2] >= span) ?? refCand.at(-1);

  const sizingRows = GIRDER_SIZING_TABLE
    .filter((row) => row.type === craneType)
    .sort((a, b) => a.cap - b.cap || a.spanUpTo - b.spanUpTo);
  const sizingCap = (sizingRows.find((r) => r.cap >= capacity) ?? sizingRows.at(-1))?.cap;
  const sizingCand = sizingRows.filter((r) => r.cap === sizingCap);
  const fallback = sizingCand.find((r) => r.spanUpTo >= span) ?? sizingCand.at(-1) ?? GIRDER_SIZING_TABLE[0];

  if (refRow && refRow[1] >= capacity && refRow[2] >= span) {
    return {
      source: 'Reference',
      cap: refRow[1],
      spanUpTo: refRow[2],
      webH: refRow[3] || fallback.webH,
      webThk: refRow[4] || fallback.webThk,
      flangeW: refRow[5] || fallback.flangeW,
      topThk: refRow[6] || fallback.topThk,
      botThk: refRow[7] || fallback.botThk,
      wheelBase: refRow[8] || ''
    };
  }
  return { ...fallback, source: 'Girder Sizing', wheelBase: refRow?.[8] || '' };
}

export function getEotPlateDimensions(craneType, capacity, span, overrides = {}) {
  const reference = getEotGirderSection(craneType, capacity, span);
  const withinReference = reference.cap >= capacity && reference.spanUpTo >= span;
  const base = withinReference ? {
    topWidth: reference.flangeW, topThickness: reference.topThk,
    bottomWidth: reference.flangeW, bottomThickness: reference.botThk,
    webHeight: reference.webH, webThickness: reference.webThk
  } : {};
  const fields = ['topWidth', 'topThickness', 'bottomWidth', 'bottomThickness', 'webHeight', 'webThickness'];
  const dimensions = Object.fromEntries(fields.map((key) => {
    const value = Number(overrides[key]);
    return [key, Number.isFinite(value) && value > 0 ? value : base[key]];
  }));
  return { reference: withinReference ? reference : null, base, dimensions };
}

export function getEotMainPlateWeight(dimensions, span, girderCount) {
  const { topWidth, topThickness, bottomWidth, bottomThickness, webHeight, webThickness } = dimensions;
  const area = topWidth * topThickness + bottomWidth * bottomThickness + 2 * webHeight * webThickness;
  return area * span * DEFAULT_MASTER_RATES.steelDensity * girderCount * 0.001;
}

export function computeEotCostingMaster(inputs, rates = DEFAULT_MASTER_RATES) {
  const isDG = inputs.craneType === 'DG EOT';
  const typeLabel = isDG ? 'DG EOT' : 'SG EOT';
  const cap = Number(inputs.capacity) || 3;
  const capKg = Math.round(cap * 1000);
  const span = Number(inputs.span) || 10;
  const reqHol = Number(inputs.hol) || 6;
  const runwayLen = inputs.runwayLength !== undefined && inputs.runwayLength !== '' ? Number(inputs.runwayLength) : 40;
  const qty = Number(inputs.noOfCranes) || 1;
  const colSpacing = Number(inputs.columnSpacing) || 6;

  // 1. Hoist Selection
  // DG EOT uses direct Modular Crab (NORD) or Carlstahl Crab Price Reference; SG EOT uses Hoist Data rounded up by HOL.
  const escalationPct =
    inputs.hoistMake === 'Carlstahl'
      ? (Number(rates.carlstahlHoistEscalationPct) || 0)
      : (Number(rates.malgudiHoistEscalationPct) || 0);

  let pickedHoist;
  let dgUplift = 0;

  if (isDG) {
    const priceRef = PRICE_REFERENCE_DG.find((p) => p.capT >= cap) || PRICE_REFERENCE_DG[PRICE_REFERENCE_DG.length - 1];
    if (inputs.hoistMake === 'Carlstahl') {
      const crabSpec = CARLSTAHL_CRAB_SPECS.find((c) => c.capKg >= capKg) || CARLSTAHL_CRAB_SPECS[CARLSTAHL_CRAB_SPECS.length - 1];
      const baseList = priceRef.carlstahlPrice || 883000;
      pickedHoist = {
        hol: Math.max(reqHol, crabSpec.stdLift),
        model: crabSpec.model,
        price: baseList,
        wt: crabSpec.wt,
        wb: crabSpec.wb,
        hd: crabSpec.hd
      };
    } else {
      const nordWt = priceRef.nordWt || 1300;
      const nordPrice = priceRef.nordPrice || 550000;
      pickedHoist = {
        hol: reqHol,
        model: 'Modular crab',
        price: nordPrice,
        wt: nordWt,
        wb: 'n/a',
        hd: 'n/a'
      };
    }
  } else {
    const hoistTable = inputs.hoistMake === 'Carlstahl' ? CARLSTAHL_HOIST_DATA : MALGUDI_HOIST_DATA;
    const capMatches = hoistTable.filter((h) => h.capKg >= capKg).sort((a, b) => a.capKg - b.capKg);
    const targetCapKg = capMatches.length ? capMatches[0].capKg : hoistTable[hoistTable.length - 1].capKg;
    const holCandidates = hoistTable.filter((h) => h.capKg === targetCapKg).sort((a, b) => a.hol - b.hol);
    pickedHoist = holCandidates.find((h) => h.hol >= reqHol) || holCandidates[holCandidates.length - 1];
  }

  const autoHoistPrice = Math.round(pickedHoist.price * (1 + escalationPct / 100) * (1 + dgUplift));
  const hoistPriceUsed =
    inputs.hoistPriceOverride !== '' && inputs.hoistPriceOverride !== undefined && Number(inputs.hoistPriceOverride) > 0
      ? Number(inputs.hoistPriceOverride)
      : autoHoistPrice;

  // 2. Girder Section Lookup (Crane Reference + Girder Sizing fallback)
  const baseGirder = getEotGirderSection(typeLabel, cap, span);

  const flangeW = Number(inputs.overrideFlangeW) || baseGirder.flangeW;
  const topThk = Number(inputs.overrideTopThk) || baseGirder.topThk;
  const botThk = Number(inputs.overrideBotThk) || baseGirder.botThk;
  const webH = Number(inputs.overrideWebH) || baseGirder.webH;
  const webThk = Number(inputs.overrideWebThk) || baseGirder.webThk;

  // 3. Weights (Exact Updated Workings Formulas)
  const density = Number(rates.steelDensity) || 7.86;
  const scrapFactor = 1 + (Number(rates.scrapPct) || 5) / 100;
  const spanMm = span * 1000;
  const numGirders = isDG ? 2 : 1;
  const endCarriageSets = isDG ? 2 : 1;
  const isaFactor = isDG ? 2 : 5;
  const stiffenerThk = isDG ? 6 : webThk;

  const topWt = flangeW * spanMm * topThk * density * 1e-6;
  const botWt = flangeW * spanMm * botThk * density * 1e-6;
  const webWt = webH * spanMm * webThk * density * 1e-6 * 2;
  const stiffenerWt = (flangeW - 110) * webH * stiffenerThk * (spanMm / 800) * density * 1e-6 * 2;
  const angleWt = isaFactor * span * 2;
  const railOnGirderWt = isDG ? 16 * span : 0;
  const oneGirderWt = topWt + botWt + webWt + stiffenerWt + angleWt + railOnGirderWt;
  const totalGirderWt = oneGirderWt * scrapFactor * numGirders;

  const girderRates = isDG ? rates.dgGirder : rates.sgGirder;
  const girderRatePerKg = girderRates.material + girderRates.labour + girderRates.shot + girderRates.transport;
  const girderCost = totalGirderWt * girderRatePerKg;

  // Platform
  const platformQty = inputs.platformQty !== undefined ? Number(inputs.platformQty) : 1;
  const platformBaseWt = isDG ? 75 * span : 350;
  const platformWt = platformBaseWt * scrapFactor * platformQty;
  const platformRates = isDG ? rates.dgPlatform : rates.sgPlatform;
  const platformRatePerKg = platformRates.material + platformRates.labour + platformRates.shot + platformRates.transport;
  const platformCost = platformWt * platformRatePerKg;

  // End Carriage (exact plate sum = 481.0312454 kg per set)
  // As template formula: H * (mat + lab + shot + 1) + (transport * sets)
  const oneSetEcWt = 481.0312454;
  const totalEcWt = oneSetEcWt * scrapFactor * endCarriageSets;
  const ecRates = isDG ? rates.dgEndCarriage : rates.sgEndCarriage;
  const ecCost = rates.endCarriageTransportBasis === 'per_kg'
    ? totalEcWt * (ecRates.material + ecRates.labour + ecRates.shot + ecRates.transport)
    : totalEcWt * (ecRates.material + ecRates.labour + ecRates.shot + 1) + ecRates.transport * endCarriageSets;
  const machiningCost = Number(rates.machiningCostPerCrane) || 2000;

  // LT Wheel Round Bar (152.5557225 kg raw weight; rate is 0 when wheel blocks are bought out)
  const roundBarRawWt = 152.5557225;
  const roundBarRate = Number(rates.roundBarMaterialRate) || 0;
  const ltWheelMachiningCost = roundBarRate > 0
    ? roundBarRawWt * (roundBarRate + (Number(rates.heatTreatmentRate) || 0)) * (1 + (Number(rates.turningPct) || 35) / 100 + (Number(rates.gearCuttingPct) || 30) / 100)
    : 0;

  // Wheel Block
  const wbSize = inputs.wheelBlockSize && inputs.wheelBlockSize !== 'Auto' ? inputs.wheelBlockSize : autoWheelBlockSize(cap);
  const wbRow = WHEEL_BLOCK_TABLE.find((w) => w.size === wbSize) || WHEEL_BLOCK_TABLE[0];
  const wbPrice = inputs.wheelBlockMake === 'Carlstahl' ? wbRow.carlstahlPrice : wbRow.malgudiPrice;

  // Electrical & Accessories (Panel cost: 165,000 for Malgudi / 65,000 for Carlstahl)
  const loadCellQty = Number(inputs.loadCellQty) || 0;
  const rrcQty = Number(inputs.rrcQty) || 0;
  const antiCollisionQty = Number(inputs.antiCollisionQty) || 0;

  const panelCost = inputs.hoistMake === 'Carlstahl'
    ? (Number(rates.panelCostCarlstahl) || 65000)
    : (Number(rates.panelCost) || 165000);
  const limitPendant = Number(rates.limitSwitchesPendant) || 12000;
  const loadCellCost = loadCellQty * (Number(rates.loadCellRate) || 75000);
  const rrcCost = rrcQty * (Number(rates.rrcRate) || 45000);
  const cableCost = span * (Number(rates.cablePerM) || 3500);
  const cableTrackCost = span * (Number(rates.cableTrackPerM) || 1500);
  const collectorCost = Number(rates.currentCollector) || 6000;
  const antiCollisionCost = antiCollisionQty * (Number(rates.antiCollisionRate) || 15000);
  const electricalExclHoist = panelCost + limitPendant + loadCellCost + rrcCost + cableCost + cableTrackCost + collectorCost + antiCollisionCost;

  // Crane Cost & Selling Price
  const companyCost = girderCost + platformCost + ecCost + machiningCost + ltWheelMachiningCost + wbPrice + hoistPriceUsed + electricalExclHoist;
  const companyCostExclHoist = companyCost - hoistPriceUsed;
  const marginPct = Number(rates.profitMarginPct ?? inputs.profitMarginPct) || 35;
  const marginMult = 1 + marginPct / 100;
  const craneSellingPrice = Math.round(companyCost * marginMult);
  const craneSellingPriceExclHoist = Math.round(companyCostExclHoist * marginMult);

  // Structure Weight & Wheel Load
  const structureWeightKg = totalGirderWt + platformWt + totalEcWt + roundBarRawWt;
  const totalCraneWeightTon = Number(((structureWeightKg + pickedHoist.wt) / 1000).toFixed(3));
  const wheelCount = /X8/i.test(baseGirder.wheelBase || '') ? 8 : 4;
  const wheelLoadTon = Number((((structureWeightKg / 2 + capKg + pickedHoist.wt) / (wheelCount / 2)) / 1000).toFixed(3));
  const noOfColumns = runwayLen > 0 ? Math.floor(runwayLen / colSpacing) + 1 : 0;

  // Option A & Option B Line Items
  const gantryRate = (GANTRY_ISMB_MASTER[inputs.gantryIsmb] || GANTRY_ISMB_MASTER['ISMB 300']).costPerM;
  const busbarRate = BUSBAR_MASTER[inputs.busbarMake] || 1800;
  const railRate = RAIL_MASTER[inputs.railSize] || 1500;
  const icGantryRate = isDG ? rates.dgIcGantryPerM : rates.sgIcGantryPerM;
  const icBusbarRate = isDG ? rates.dgIcBusbarPerM : rates.sgIcBusbarPerM;
  const icRailRate = isDG ? rates.dgIcRailPerM : rates.sgIcRailPerM;
  const icCraneRate = isDG ? rates.dgIcCrane : rates.sgIcCrane;
  const transportRate = isDG ? rates.dgTransport : rates.sgTransport;

  const optionAItems = [
    {
      itemName: `Design, manufacture and supply of ${typeLabel} crane – ${cap} T, span ${span} m, ${inputs.hoistMake} hoist, HOL ${pickedHoist.hol} m`,
      description: `SWL: ${cap} MT | Span: ${span}m | HOL: ${pickedHoist.hol}m (Req: ${reqHol}m) | ${inputs.hoistMake} (${pickedHoist.model})`,
      quantity: qty,
      unit: 'NOS',
      unitPrice: craneSellingPrice
    }
  ];
  if (inputs.supplyGantry && runwayLen > 0) {
    optionAItems.push({
      itemName: `Design, manufacture and supply of gantry girder (${inputs.gantryIsmb})`,
      description: `Runway length ${runwayLen}m x 2 sides`,
      quantity: runwayLen * 2,
      unit: 'MTR',
      unitPrice: gantryRate
    });
  }
  if (inputs.supplyBusbar && runwayLen > 0) {
    optionAItems.push({
      itemName: `Supply of bus bar ${/200A/.test(inputs.busbarMake) ? '' : '125A '}(${inputs.busbarMake})`,
      description: `Shrouded DSL busbar for ${runwayLen}m runway`,
      quantity: runwayLen,
      unit: 'MTR',
      unitPrice: busbarRate
    });
  }
  if (inputs.supplyRail && runwayLen > 0) {
    optionAItems.push({
      itemName: `Supply of rail ${inputs.railSize}`,
      description: `Square bar rail for ${runwayLen}m x 2 sides`,
      quantity: runwayLen * 2,
      unit: 'MTR',
      unitPrice: railRate
    });
  }
  if (inputs.includeIc) {
    if (inputs.supplyGantry && runwayLen > 0) {
      optionAItems.push({ itemName: 'Installation and commissioning of gantry', description: '', quantity: runwayLen * 2, unit: 'MTR', unitPrice: icGantryRate });
    }
    if (inputs.supplyBusbar && runwayLen > 0) {
      optionAItems.push({ itemName: 'Installation and commissioning of bus bar', description: '', quantity: runwayLen, unit: 'MTR', unitPrice: icBusbarRate });
    }
    if (inputs.supplyRail && runwayLen > 0) {
      optionAItems.push({ itemName: 'Installation and commissioning of rail', description: '', quantity: runwayLen * 2, unit: 'MTR', unitPrice: icRailRate });
    }
    optionAItems.push({ itemName: 'Installation and commissioning of crane', description: '', quantity: qty, unit: 'NOS', unitPrice: icCraneRate });
    optionAItems.push({ itemName: 'Transportation', description: 'Ex-Works Pune to site', quantity: 1, unit: 'LOT', unitPrice: transportRate });
  }

  const optionBItems = [
    {
      itemName: `Design, manufacture and supply of ${typeLabel} crane – ${cap} T, span ${span} m (hoist by customer)`,
      description: `Crane structure, end carriages, ${inputs.wheelBlockMake} ${wbSize} wheel blocks & VFD panel`,
      quantity: qty,
      unit: 'NOS',
      unitPrice: craneSellingPriceExclHoist
    },
    ...(inputs.includeIc
      ? [{
          itemName: 'Installation and commissioning of crane and existing hoist',
          description: '',
          quantity: qty,
          unit: 'NOS',
          unitPrice: icCraneRate
        }]
      : [])
  ];

  const optionATotal = optionAItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const optionBTotal = optionBItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);

  // 24-Row Technical Summary
  const ltBand = LT_WHEEL_BANDS.find((b) => b.type === typeLabel && b.cap >= cap && b.upTo >= span)
    || LT_WHEEL_BANDS.find((b) => b.type === typeLabel && b.cap >= cap)
    || LT_WHEEL_BANDS[1];
  const motorRef =
    CRANE_MOTOR_RATINGS_MASTER.find((m) => m.type === typeLabel && m.cap >= cap) ||
    CRANE_MOTOR_RATINGS_MASTER[1];
  const unisonRef =
    UNISON_HOIST_SPECS_MASTER.find((u) => u.type === typeLabel && u.cap >= cap) ||
    UNISON_HOIST_SPECS_MASTER[2];
  const crabTech = isDG && inputs.hoistMake === 'Carlstahl'
    ? (CARLSTAHL_CRAB_SPECS.find((c) => c.capKg >= capKg) || CARLSTAHL_CRAB_SPECS[2])
    : null;

  const technicalSummary = [
    { key: 'Type of crane', value: `${isDG ? 'Double' : 'Single'} Girder EOT crane` },
    { key: 'Capacity', value: `${cap} T` },
    { key: 'Span', value: `${span} m` },
    { key: 'Height of lift', value: `${pickedHoist.hol} m${reqHol !== pickedHoist.hol ? ` (required ${reqHol} m)` : ''}` },
    { key: 'Runway length / rails', value: `${runwayLen} m runway; ${inputs.supplyRail ? `${runwayLen * 2} m rail (${inputs.railSize})` : `0 m rail (${inputs.railSize})`}` },
    { key: 'No. of cranes', value: String(qty) },
    { key: 'Hoist make / model', value: `${inputs.hoistMake} – ${pickedHoist.model}` },
    { key: 'Wheel block', value: `${inputs.wheelBlockMake} make, ${wbSize}` },
    { key: 'Gantry girder / bus bar', value: `${inputs.gantryIsmb} / ${inputs.busbarMake} bus bar` },
    { key: 'Class of duty', value: 'II (M5) as per IS 3177 & IS 807' },
    { key: 'Wire rope', value: crabTech ? crabTech.rope : unisonRef.rope },
    { key: 'Falls / reeving', value: crabTech ? crabTech.falls : unisonRef.falls },
    { key: 'Hoist motor (kW)', value: crabTech ? crabTech.mhKw : unisonRef.hoistMotor },
    { key: 'Hoisting speed', value: crabTech ? `${crabTech.liftSpeed} m/min` : unisonRef.hoistSpeed },
    { key: 'Cross travel motor (kW)', value: crabTech ? crabTech.ctKw : unisonRef.ctMotor },
    { key: 'Cross travel speed', value: crabTech ? `${crabTech.ctSpeed} m/min` : unisonRef.ctSpeed },
    { key: 'Long travel motor (kW)', value: `${ltBand?.ltKw || motorRef.ltKw} kW each` },
    { key: 'Long travel speed', value: motorRef.ltSpeed },
    { key: 'Type of control', value: isDG && inputs.hoistMake === 'Malgudi' ? 'VFD panel excluded from crab supply' : 'Variable Frequency Drive (VFD)' },
    { key: 'Brake', value: inputs.hoistMake === 'Malgudi' ? 'DC disc brake – NORD' : 'Electromagnetic Disc Brake' },
    { key: 'Limit switches', value: 'Hoisting: rotary + gravity; cross travel: lever type' },
    { key: 'Hook', value: 'Single shank type C hook as per IS 3815 / IS 15560' },
    { key: 'Power supply', value: '415 V ± 10%, 3 phase, 50 Hz AC' },
    { key: 'Control voltage', value: '110 V AC' }
  ];

  return {
    hoist: {
      appliedHol: pickedHoist.hol,
      model: pickedHoist.model,
      listPrice: pickedHoist.price,
      escalationPct,
      dgUplift,
      hoistPriceUsed,
      hoistWeightKg: pickedHoist.wt,
      wheelBaseMm: pickedHoist.wb || 'n/a',
      hookDispMm: pickedHoist.hd || 'n/a'
    },
    girder: {
      source: baseGirder.source,
      spanBand: baseGirder.spanUpTo,
      flangeW,
      topThk,
      botThk,
      webH,
      webThk,
      topWt,
      botWt,
      webWt,
      stiffenerWt,
      angleWt,
      railOnGirderWt,
      oneGirderWt,
      totalGirderWt,
      ratePerKg: girderRatePerKg,
      cost: girderCost
    },
    platform: { weightKg: platformWt, ratePerKg: platformRatePerKg, cost: platformCost },
    endCarriage: { oneSetWt: oneSetEcWt, totalWt: totalEcWt, cost: ecCost, machiningCost },
    wheelBlock: { size: wbSize, modelCode: wbRow.modelCode, price: wbPrice, ltWheelMachiningCost },
    electrical: {
      hoist: hoistPriceUsed,
      panel: panelCost,
      limitPendant,
      loadCell: loadCellCost,
      rrc: rrcCost,
      cable: cableCost,
      cableTrack: cableTrackCost,
      collector: collectorCost,
      antiCollision: antiCollisionCost,
      subtotalExclHoist: electricalExclHoist,
      subtotalInclHoist: hoistPriceUsed + electricalExclHoist
    },
    summary: {
      companyCost,
      companyCostExclHoist,
      profitMarginPct: marginPct,
      craneSellingPrice,
      craneSellingPriceExclHoist,
      structureWeightKg,
      totalCraneWeightTon,
      wheelLoadTon,
      noOfColumns
    },
    optionA: { items: optionAItems, total: optionATotal },
    optionB: { items: optionBItems, total: optionBTotal },
    technicalSummary
  };
}


// ── KBK / LCS RAIL SYSTEM COSTING ENGINE ───────────────────────────────────
export const DEFAULT_KBK_RATES = {
  kbkProfilePerM: 6800,
  kbkBridgePerM: 8200,
  kbkTrolleyFestoonBase: 65000,
  supportStructurePerM: 2625,
  icWithStructure: 125000,
  icWithoutStructure: 75000,
  transportWithStructure: 35000,
  transportWithoutStructure: 15000,
  profitMarginPct: 35
};

export function computeKbkStructureWorking(bay, rates = DEFAULT_KBK_RATES) {
  const cap = bay.capacityTon !== '' && bay.capacityTon !== undefined ? Number(bay.capacityTon) : 1;
  const capKg = Math.round(cap * 1000);
  const span = Number(bay.span) || 6;
  const bayLen = Number(bay.bayLength) || 18;
  const colSpacing = Number(bay.columnSpacing) || 5;
  const colHeight = Number(bay.columnHeight) || 6;
  const structMarkupMode = bay.structureMarkupMode === 'fixed' ? 'fixed' : 'pct';
  const structMarginVal = bay.structureMarginPct !== undefined && bay.structureMarginPct !== ''
    ? Number(bay.structureMarginPct)
    : (bay.profitMarginPct !== undefined ? Number(bay.profitMarginPct) : (Number(rates.profitMarginPct) || 35));
  const structDiscountPct = Math.min(100, Math.max(0, Number(bay.structureDiscountPct) || 0));

  // Rule: if no. of columns is in decimal (e.g. 8.1, 8.4, 8.5, 8.8), round down using Math.floor -> 8
  // Total CT for KBK support structure is always Span + 1 m
  const rawColumns = (bayLen / colSpacing + 1) * 2;
  const noOfColumns = Math.max(4, Math.floor(rawColumns));
  const totalCt = span + 1;
  const noOfCtBeam = (noOfColumns / 2) * totalCt;
  const noOfLtBeam = bayLen * 2;

  const isHeavy = capKg >= 750; // 1000 kg vs 500/250 kg
  const tubeKgPerM = isHeavy ? 35 : 24;
  const basePlateKgEach = isHeavy ? 44.016 : 18.3924;
  const topPlateKgEach = isHeavy ? 12.3795 : 9.1962;
  const crossBeamKgPerM = capKg <= 250 ? 15 : 25;
  const runwayBeamKgPerM = isHeavy ? 25 : 15;

  const tubeRate = Number(rates.tubeRatePerKg) || 75;
  const beamRate = Number(rates.beamRatePerKg) || 65;
  const plateRate = Number(rates.plateRatePerKg) || 70;
  const labourRate = Number(rates.structureLabourPerKg) || 25;
  const wastagePct = 0.05;
  const profitMult = structMarkupMode === 'fixed' ? 0 : structMarginVal / 100;

  const buildFabRow = (sl, details, qtyMtr, wtKg, matRatePerKg) => {
    const matCost = wtKg * matRatePerKg;
    const wastage = matCost * wastagePct;
    const labCost = wtKg * labourRate;
    const amount = matCost + wastage + labCost;
    const profit = amount * profitMult;
    const total = amount + profit;
    return { sl, details, qtyMtr, wtKg, matCost, wastage, labCost, amount, profit, total };
  };

  const colQtyMtr = noOfColumns * colHeight;
  const topPlatesQty = noOfColumns * 2;
  const cleatsQty = noOfColumns * 2;

  const rows = [
    buildFabRow(1, 'VERTICAL SUPPORT COL. TUBE 150X150', colQtyMtr, colQtyMtr * tubeKgPerM, tubeRate),
    buildFabRow(2, 'BASE PLATES', noOfColumns, noOfColumns * basePlateKgEach, plateRate),
    buildFabRow(3, 'TOP PLATES', topPlatesQty, topPlatesQty * topPlateKgEach, plateRate),
    buildFabRow(4, 'HORIZONTAL TOP CROSS BEAM ISMB 200', noOfCtBeam, noOfCtBeam * crossBeamKgPerM, beamRate),
    buildFabRow(5, 'HORIZONTAL TOP RUNWAY BEAM ISMB 200', noOfLtBeam, noOfLtBeam * runwayBeamKgPerM, beamRate),
    {
      sl: 6,
      details: 'Beam Clamp',
      qtyMtr: noOfColumns,
      wtKg: 0,
      matCost: 0,
      wastage: 0,
      labCost: 0,
      amount: noOfColumns * 2500,
      profit: 0,
      total: noOfColumns * 2500
    },
    buildFabRow(7, 'BEAM TO BEAM JOINING CLEATS', cleatsQty, cleatsQty * 1.965, plateRate),
    {
      sl: 8,
      details: 'HARDWARES',
      qtyMtr: 50,
      wtKg: 0,
      matCost: 0,
      wastage: 0,
      labCost: 0,
      amount: 7500,
      profit: 0,
      total: 7500
    },
    {
      sl: 9,
      details: 'Chemical Anchor',
      qtyMtr: colQtyMtr,
      wtKg: 0,
      matCost: 0,
      wastage: 0,
      labCost: 0,
      amount: colQtyMtr * 1000,
      profit: 0,
      total: colQtyMtr * 1000
    }
  ];

  const totalWeightKg = rows.reduce((s, r) => s + (r.wtKg || 0), 0);
  const paintingCost = totalWeightKg * (capKg <= 250 ? 8 : 10);
  rows.push({
    sl: 10,
    details: 'PAINTING',
    qtyMtr: 0,
    wtKg: 0,
    matCost: 0,
    wastage: 0,
    labCost: 0,
    amount: paintingCost,
    profit: 0,
    total: paintingCost
  });

  const rawStructureList = rows.reduce((s, r) => s + (r.total || 0), 0) + (structMarkupMode === 'fixed' ? structMarginVal : 0);
  const structureDiscount = rawStructureList * (structDiscountPct / 100);
  const structureTotal = Math.round(rawStructureList - structureDiscount);
  return {
    rawColumns: Number(rawColumns.toFixed(2)),
    noOfColumns,
    noOfCtBeam,
    noOfLtBeam,
    totalWeightKg,
    rows,
    structureTotal
  };
}

export function computeKbkCostingSheet(bays = [], rates = DEFAULT_KBK_RATES) {
  const computedBays = bays.map((bay) => {
    const cap = bay.capacityTon !== '' && bay.capacityTon !== undefined ? Number(bay.capacityTon) : 0;
    const capKg = Math.round(cap * 1000);
    const span = Number(bay.span) || 6;
    const hol = Number(bay.liftHeight) || 3;
    const bayLen = Number(bay.bayLength) || 18;
    const qty = Number(bay.qty) || 1;
    const bridges = Math.max(1, Math.round(Number(bay.bridges) || 1));
    const hoistsPerBridge = Math.max(1, Math.round(Number(bay.hoistsPerBridge) || 1));
    const totalHoists = bridges * hoistsPerBridge;
    const hoistMake = bay.hoistMake || 'Malgudi';
    const marginPct = bay.profitMarginPct !== undefined ? Number(bay.profitMarginPct) : (Number(rates.profitMarginPct) || 35);

    // Hoist cost lookup (chain / wire rope) per hoist, multiplied by totalHoists (bridges x hoistsPerBridge)
    let unitHoistCost = 0;
    if (cap > 0) {
      if (hoistMake === 'Carlstahl') {
        unitHoistCost = Math.round(145000 + cap * 95000 + hol * 5000);
      } else {
        unitHoistCost = Math.round(72000 + cap * 48000 + hol * 3500);
      }
    }
    const hoistCost = unitHoistCost * totalHoists;

    const railAndBridgeRaw =
      bayLen * 2 * (Number(rates.kbkProfilePerM) || 6800) +
      span * bridges * (Number(rates.kbkBridgePerM) || 8200) +
      (Number(rates.kbkTrolleyFestoonBase) || 65000) * bridges +
      (bay.travel === 'motorised' ? (Number(rates.frictionDrivePrice) || 640962) * bridges : 0);
    const kbkBase = railAndBridgeRaw + hoistCost;
    const kbkMarkup = bay.kbkMarkupMode === 'fixed' ? marginPct : kbkBase * (marginPct / 100);
    const kbkList = kbkBase + kbkMarkup;
    const kbkDiscountPct = Math.min(100, Math.max(0, Number(bay.kbkDiscountPct) || 0));
    const kbkNet = kbkList * (1 - kbkDiscountPct / 100);
    const kbkSystemUnitPrice =
      bay.kbkPriceOverride !== '' && bay.kbkPriceOverride !== undefined && Number(bay.kbkPriceOverride) > 0
        ? Number(bay.kbkPriceOverride)
        : Math.round(kbkNet);

    const capText = cap > 0 ? ` of ${cap < 1 ? `${capKg} Kg (${cap}T)` : `${cap}T`} Capacity` : '';
    const ctInfo = bridges > 1 || totalHoists > 1 ? ` (${bridges} CT, ${totalHoists} Hoists)` : '';
    const rows = [
      {
        description: `Design manufacturing and Supply of LCS Rail System${capText}${ctInfo}`,
        qty,
        uom: 'NOS',
        span: `${span}m`,
        liftHeight: `${hol}m`,
        bayLength: `${bayLen}`,
        unitPrice: kbkSystemUnitPrice
      }
    ];

    const structureWorking = computeKbkStructureWorking(bay, rates);
    if (bay.withStructure) {
      const structPrice =
        Number(bay.supportRateOverride) > 0
          ? Number(bay.supportRateOverride)
          : structureWorking.structureTotal;
      rows.push({
        description: 'Supply of Support Structure',
        qty: 1,
        uom: 'SET',
        span: '',
        liftHeight: '',
        bayLength: '',
        unitPrice: structPrice
      });
    }

    if (bay.includeIc !== false) {
      const icPrice =
        Number(bay.icOverride) > 0
          ? Number(bay.icOverride)
          : bay.withStructure
          ? Number(rates.icWithStructure) || 125000
          : Number(rates.icWithoutStructure) || 75000;
      rows.push({
        description: bay.withStructure
          ? 'Installation and Commissioning of Crane and support structure'
          : 'Installation and Commissioning of LCS Rail System',
        qty,
        uom: 'SET',
        span: '',
        liftHeight: '',
        bayLength: '',
        unitPrice: icPrice
      });
    }

    if (bay.includeTransport !== false) {
      const transPrice =
        Number(bay.transportOverride) > 0
          ? Number(bay.transportOverride)
          : bay.withStructure
          ? Number(rates.transportWithStructure) || 35000
          : Number(rates.transportWithoutStructure) || 15000;
      rows.push({
        description: bay.withStructure
          ? 'Transportation (LCS System + Support Structure)'
          : 'Transportation (LCS System Only — Without Structure)',
        qty: 1,
        uom: 'LOT',
        span: '',
        liftHeight: '',
        bayLength: '',
        unitPrice: transPrice
      });
    }

    const totalCostPerBay = rows.reduce((s, r) => s + (r.qty || 0) * (r.unitPrice || 0), 0);
    return {
      areaName: bay.areaName || 'LCS Bay',
      rows,
      structureWorking,
      totalCostPerBay
    };
  });

  const grandProjectTotal = computedBays.reduce((s, b) => s + b.totalCostPerBay, 0);
  const firstBay = bays[0] || {};
  const firstCap = Number(firstBay.capacityTon) || 0;
  const techSpecs = [
    { key: 'Type of Crane', value: 'LCS Modular Light Crane System' },
    { key: 'Crane Capacity (SWL)', value: firstCap > 0 ? `${firstCap} Ton (${Math.round(firstCap * 1000)} Kg)` : 'As per Bay Schedule' },
    { key: 'Hoist Make', value: firstBay.hoistMake || 'Malgudi' },
    { key: 'Span / Width', value: bays.map((b) => `${b.span} m`).join(' / ') },
    { key: 'Height of Lift (HOL)', value: `${firstBay.liftHeight || 3} Meters` },
    { key: 'Bay Length', value: bays.map((b) => `${b.bayLength} m`).join(' / ') },
    { key: 'Number of CT', value: `${firstBay.bridges || 1} No.` },
    { key: 'Number of Hoists', value: `${firstBay.qty || 1} No.` },
    { key: 'Operation', value: 'From Floor Through Pendant Push Button Control' },
    { key: 'Location', value: 'Indoor' },
    { key: 'Long Travel', value: 'Manual Push-Pull / Friction Drive' },
    { key: 'Cross Travel', value: 'Manual Push-Pull / Motorized' },
    { key: 'Support Structure', value: bays.some((b) => b.withStructure) ? 'Our Scope (Free-Standing Columns & Beams)' : 'Customer Scope (Existing Structure)' },
    { key: 'Painting', value: 'RAL 1028 Epoxy Paint' },
    { key: 'MPCB Box', value: '1 No.' },
    { key: 'Power Supply', value: '415 V, 3 Phase, 50 Hz AC' },
    { key: 'Control Voltage', value: '24 V / 110 V AC' },
    { key: 'Qty', value: String(bays.reduce((s, b) => s + (Number(b.qty) || 1), 0)) }
  ];

  return { bays: computedBays, grandProjectTotal, techSpecs };
}
