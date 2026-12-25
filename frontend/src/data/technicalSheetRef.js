// Technical Sheet Reference Engine (SGEOT · DGEOT · Jib Crane · LCS)
// Built from MALGUDI CRANES – TECHNICAL SHEET REFERENCE workbook.
// Hoist-only technical sheets are intentionally NOT handled here.

import { getClhd10LiftData } from './clhdCrab.js';

export const TECH_REF_SETTINGS = {
  eta: 0.85,
  mu: 0.012,
  fa: 2.0,
  psi: 1.25,
  ampPerKw: 1.74,
  ropeEff: 0.97,
  stdMotorsKw: [
    0.18, 0.25, 0.37, 0.55, 0.75, 1.1, 1.5, 2.2, 3.0, 4.0, 5.5, 7.5,
    9.2, 11.0, 15.0, 18.5, 22.0, 30.0, 37.0, 45.0, 55.0, 75.0,
  ],
  wheelTable: [
    { dia: 82, load: 1.2, rail: '30x30 Sq. bar' },
    { dia: 100, load: 1.8, rail: '40x40 Sq. bar' },
    { dia: 125, load: 2.5, rail: '40x40 Sq. bar' },
    { dia: 160, load: 3.5, rail: '50x50 Sq. bar' },
    { dia: 200, load: 5.5, rail: '50x50 Sq. bar' },
    { dia: 250, load: 8.0, rail: '60x60 Sq. bar / CR-60' },
    { dia: 315, load: 11.0, rail: 'CR-73' },
    { dia: 400, load: 15.0, rail: 'CR-80' },
    { dia: 500, load: 20.0, rail: 'CR-100' },
    { dia: 630, load: 27.0, rail: 'CR-120' },
  ],
  dutyClasses: {
    M3: { isClass: 'Class I', fem: '1Bm', cFactor: 0.085 },
    M4: { isClass: 'Class I', fem: '1Am', cFactor: 0.09 },
    M5: { isClass: 'Class II', fem: '2m', cFactor: 0.095 },
    M6: { isClass: 'Class III', fem: '3m', cFactor: 0.106 },
    M7: { isClass: 'Class III', fem: '4m', cFactor: 0.118 },
    M8: { isClass: 'Class IV', fem: '5m', cFactor: 0.132 },
  },
  stdBusbarAmps: [60, 100, 125, 200, 250, 315, 400, 630],
};

export const HOIST_DB = [
  // CS-ROPE (Carl Stahl Craftsman wire-rope CLH R-Series – synced with official datasheets)
  {
    option: 'CS-ROPE', capacity: 0.5, make: 'Carl Stahl Craftsman', model: 'CLH 0.5', hoistType: 'Electric wire rope hoist',
    mainSpeed: 10.0, microSpeed: 2.5, motorKw: 1.5, motorText: '1.5 kW', ropeOrChain: 'Wire rope 6 mm', ropeDiaMm: 6, falls: 2, reeving: '2/1',
    ctSpeed: '25/6.25 m/min', ctMotor: '0.37 / 0.09 kW x 1 Nos.', ctWheelDia: 82, hoistWtKg: 270, headroomMm: 450,
    holVariants: [
      { maxHol: 6, wheelBaseMm: 560, hoistWtKg: 270, ctMotor: '0.37 / 0.09 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 9, wheelBaseMm: 655, hoistWtKg: 280, ctMotor: '0.37 / 0.09 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 12, wheelBaseMm: 750, hoistWtKg: 285, ctMotor: '0.37 / 0.09 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 18, wheelBaseMm: 940, hoistWtKg: 310, ctMotor: '0.37 / 0.09 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 24, wheelBaseMm: 1130, hoistWtKg: 325, ctMotor: '0.37 / 0.09 kW x 1 Nos.', headroomMm: 450 },
    ],
  },
  {
    option: 'CS-ROPE', capacity: 1, make: 'Carl Stahl Craftsman', model: 'CLH 01', hoistType: 'Electric wire rope hoist',
    mainSpeed: 5.0, microSpeed: 1.25, motorKw: 1.5, motorText: '1.5 kW', ropeOrChain: 'Wire rope 6 mm', ropeDiaMm: 6, falls: 2, reeving: '2/1',
    ctSpeed: '25/6.25 m/min', ctMotor: '0.37 / 0.09 kW x 1 Nos.', ctWheelDia: 82, hoistWtKg: 270, headroomMm: 450,
    holVariants: [
      { maxHol: 6, wheelBaseMm: 560, hoistWtKg: 270, ctMotor: '0.37 / 0.09 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 9, wheelBaseMm: 655, hoistWtKg: 280, ctMotor: '0.37 / 0.09 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 12, wheelBaseMm: 750, hoistWtKg: 285, ctMotor: '0.37 / 0.09 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 18, wheelBaseMm: 940, hoistWtKg: 310, ctMotor: '0.37 / 0.09 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 24, wheelBaseMm: 1130, hoistWtKg: 325, ctMotor: '0.37 / 0.09 kW x 1 Nos.', headroomMm: 450 },
    ],
  },
  {
    option: 'CS-ROPE', capacity: 2, make: 'Carl Stahl Craftsman', model: 'CLH 02', hoistType: 'Electric wire rope hoist',
    mainSpeed: 5.0, microSpeed: 1.25, motorKw: 3.0, motorText: '3 kW', ropeOrChain: 'Wire rope 6.5 mm', ropeDiaMm: 6.5, falls: 4, reeving: '4/1',
    ctSpeed: '5~20 m/min', ctMotor: '0.37 kW x 1 Nos.', ctWheelDia: 100, hoistWtKg: 375, headroomMm: 450,
    holVariants: [
      { maxHol: 6, wheelBaseMm: 760, hoistWtKg: 375, ctMotor: '0.37 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 9, wheelBaseMm: 950, hoistWtKg: 405, ctMotor: '0.37 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 12, wheelBaseMm: 1140, hoistWtKg: 435, ctMotor: '0.37 kW x 1 Nos.', headroomMm: 450 },
    ],
  },
  {
    option: 'CS-ROPE', capacity: 3, make: 'Carl Stahl Craftsman', model: 'CLH 03', hoistType: 'Electric wire rope hoist',
    mainSpeed: 5.0, microSpeed: 1.25, motorKw: 3.0, motorText: '3 kW', ropeOrChain: 'Wire rope 6.5 mm', ropeDiaMm: 6.5, falls: 4, reeving: '4/1',
    ctSpeed: '5~20 m/min', ctMotor: '0.37 kW x 1 Nos.', ctWheelDia: 100, hoistWtKg: 375, headroomMm: 450,
    holVariants: [
      { maxHol: 6, wheelBaseMm: 760, hoistWtKg: 375, ctMotor: '0.37 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 9, wheelBaseMm: 950, hoistWtKg: 405, ctMotor: '0.37 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 12, wheelBaseMm: 1140, hoistWtKg: 435, ctMotor: '0.37 kW x 1 Nos.', headroomMm: 450 },
      { maxHol: 15, wheelBaseMm: 1350, hoistWtKg: 480, ctMotor: '0.37 kW x 2 Nos.', headroomMm: 700 },
      { maxHol: 18, wheelBaseMm: 1560, hoistWtKg: 500, ctMotor: '0.37 kW x 2 Nos.', headroomMm: 700 },
      { maxHol: 21, wheelBaseMm: 1760, hoistWtKg: 520, ctMotor: '0.37 kW x 2 Nos.', headroomMm: 700 },
      { maxHol: 24, wheelBaseMm: 1960, hoistWtKg: 540, ctMotor: '0.37 kW x 2 Nos.', headroomMm: 700 },
    ],
  },
  {
    option: 'CS-ROPE', capacity: 5, make: 'Carl Stahl Craftsman', model: 'CLH 05', hoistType: 'Electric wire rope hoist',
    mainSpeed: 4.0, microSpeed: 1.0, motorKw: 4.0, motorText: '4 kW', ropeOrChain: 'Wire rope 8 mm', ropeDiaMm: 8, falls: 4, reeving: '4/1',
    ctSpeed: '5~20 m/min', ctMotor: '0.37 kW x 1 Nos.', ctWheelDia: 100, hoistWtKg: 480, headroomMm: 500,
    holVariants: [
      { maxHol: 6, wheelBaseMm: 760, hoistWtKg: 480, ctMotor: '0.37 kW x 1 Nos.', headroomMm: 500 },
      { maxHol: 9, wheelBaseMm: 950, hoistWtKg: 520, ctMotor: '0.37 kW x 1 Nos.', headroomMm: 500 },
      { maxHol: 12, wheelBaseMm: 1140, hoistWtKg: 560, ctMotor: '0.37 kW x 1 Nos.', headroomMm: 500 },
      { maxHol: 15, wheelBaseMm: 1300, hoistWtKg: 570, ctMotor: '0.37 kW x 2 Nos.', headroomMm: 650 },
      { maxHol: 18, wheelBaseMm: 1480, hoistWtKg: 600, ctMotor: '0.37 kW x 2 Nos.', headroomMm: 650 },
      { maxHol: 21, wheelBaseMm: 1660, hoistWtKg: 620, ctMotor: '0.37 kW x 2 Nos.', headroomMm: 650 },
      { maxHol: 24, wheelBaseMm: 1840, hoistWtKg: 650, ctMotor: '0.37 kW x 2 Nos.', headroomMm: 650 },
    ],
  },
  {
    option: 'CS-ROPE', capacity: 7.5, make: 'Carl Stahl Craftsman', model: 'CLH 7', hoistType: 'Electric wire rope hoist',
    mainSpeed: 4.7, microSpeed: 1.2, motorKw: 7.5, motorText: '7.5 kW', ropeOrChain: 'Wire rope 11 mm', ropeDiaMm: 11, falls: 4, reeving: '4/1',
    ctSpeed: '5~20 m/min', ctMotor: '0.55 kW x 1 Nos.', ctWheelDia: 140, hoistWtKg: 925, headroomMm: 700,
    holVariants: [
      { maxHol: 6, wheelBaseMm: 870, hoistWtKg: 925, ctMotor: '0.55 kW x 1 Nos.', headroomMm: 700 },
      { maxHol: 9, wheelBaseMm: 1050, hoistWtKg: 975, ctMotor: '0.55 kW x 1 Nos.', headroomMm: 700 },
      { maxHol: 12, wheelBaseMm: 1230, hoistWtKg: 1025, ctMotor: '0.55 kW x 1 Nos.', headroomMm: 700 },
      { maxHol: 18, wheelBaseMm: 1610, hoistWtKg: 1150, ctMotor: '0.55 kW x 2 Nos.', headroomMm: 850 },
    ],
  },
  {
    option: 'CS-ROPE', capacity: 10, make: 'Carl Stahl Craftsman', model: 'CLH 10', hoistType: 'Electric wire rope hoist',
    mainSpeed: 4.7, microSpeed: 1.2, motorKw: 9.2, motorText: '9.2 kW', ropeOrChain: 'Wire rope 11 mm', ropeDiaMm: 11, falls: 4, reeving: '4/1',
    ctSpeed: '5~20 m/min', ctMotor: '0.75 kW x 1 Nos.', ctWheelDia: 140, hoistWtKg: 950, headroomMm: 700,
    holVariants: [
      { maxHol: 6, wheelBaseMm: 870, hoistWtKg: 950, ctMotor: '0.75 kW x 1 Nos.', headroomMm: 700 },
      { maxHol: 9, wheelBaseMm: 1050, hoistWtKg: 1000, ctMotor: '0.75 kW x 1 Nos.', headroomMm: 700 },
      { maxHol: 12, wheelBaseMm: 1230, hoistWtKg: 1050, ctMotor: '0.75 kW x 1 Nos.', headroomMm: 700 },
      { maxHol: 18, wheelBaseMm: 1610, hoistWtKg: 1175, ctMotor: '0.75 kW x 2 Nos.', headroomMm: 850 },
    ],
  },
  {
    option: 'CS-ROPE', capacity: 15, make: 'Carl Stahl Craftsman', model: 'CLH 11 (15T)', hoistType: 'Electric wire rope hoist',
    mainSpeed: 3.0, microSpeed: 0.8, motorKw: 9.2, motorText: '9.2 kW', ropeOrChain: 'Wire rope 11 mm', ropeDiaMm: 11, falls: 6, reeving: '6/1',
    ctSpeed: '6~25 m/min', ctMotor: '0.55 kW x 2 Nos.', ctWheelDia: 200, hoistWtKg: 1150, headroomMm: 1300,
    holVariants: [
      { maxHol: 6, wheelBaseMm: 1090, hoistWtKg: 1150, ctMotor: '0.55 kW x 2 Nos.', headroomMm: 1300 },
      { maxHol: 8, wheelBaseMm: 1270, hoistWtKg: 1200, ctMotor: '0.55 kW x 2 Nos.', headroomMm: 1300 },
      { maxHol: 12, wheelBaseMm: 1650, hoistWtKg: 1300, ctMotor: '0.55 kW x 2 Nos.', headroomMm: 1300 },
    ],
  },

  // CS-CHAIN (Carl Stahl Craftsman chain E-series)
  { option: 'CS-CHAIN', capacity: 0.25, make: 'Carl Stahl Craftsman', model: 'ES 2X', hoistType: 'Electric chain hoist', mainSpeed: 8.0, microSpeed: 2.0, motorKw: 0.55, motorText: '', ropeOrChain: 'Load chain (ES 2X)', ropeDiaMm: null, falls: 1, reeving: '1/1', ctSpeed: '25/6 m/min', ctMotor: '0.37 / 0.09 kW x 1 Nos.', hoistWtKg: null, headroomMm: null },
  { option: 'CS-CHAIN', capacity: 0.5, make: 'Carl Stahl Craftsman', model: 'ES3-1-050-C-P', hoistType: 'Electric chain hoist', mainSpeed: 8.0, microSpeed: 2.0, motorKw: 1.1, motorText: '', ropeOrChain: 'Load chain (ES 3)', ropeDiaMm: null, falls: 1, reeving: '1/1', ctSpeed: '25/6 m/min', ctMotor: '0.37 / 0.09 kW x 1 Nos.', hoistWtKg: null, headroomMm: null },
  { option: 'CS-CHAIN', capacity: 1, make: 'Carl Stahl Craftsman', model: 'ES4e-1-100-C', hoistType: 'Electric chain hoist', mainSpeed: 6.0, microSpeed: 1.5, motorKw: 1.1, motorText: '1.1 / 0.28 kW', ropeOrChain: 'Chain 7 x 21 (BS EN818-7) DAT', ropeDiaMm: null, falls: 1, reeving: '1/1', ctSpeed: '25/6 m/min', ctMotor: '0.37 / 0.09 kW x 1 Nos.', hoistWtKg: 40, headroomMm: 572 },
  { option: 'CS-CHAIN', capacity: 2, make: 'Carl Stahl Craftsman', model: 'ES4-2-200-C-P', hoistType: 'Electric chain hoist', mainSpeed: 5.0, microSpeed: 1.25, motorKw: 1.9, motorText: '1.9 / 0.48 kW', ropeOrChain: 'Chain 7 x 21 (BS EN818-7) DAT', ropeDiaMm: null, falls: 2, reeving: '2/1', ctSpeed: '25/6 m/min', ctMotor: '0.37 / 0.09 kW x 1 Nos.', hoistWtKg: 108, headroomMm: 698 },
  { option: 'CS-CHAIN', capacity: 3, make: 'Carl Stahl Craftsman', model: 'ES5 (3.2T)', hoistType: 'Electric chain hoist', mainSpeed: 5.0, microSpeed: 1.25, motorKw: 3.0, motorText: '3 / 0.75 kW', ropeOrChain: 'Chain 9 x 27 (BS EN818-7) DAT', ropeDiaMm: null, falls: 2, reeving: '2/1', ctSpeed: '25/6 m/min', ctMotor: '0.37 / 0.09 kW x 1 Nos.', hoistWtKg: null, headroomMm: null },
  { option: 'CS-CHAIN', capacity: 5, make: 'Carl Stahl Craftsman', model: 'ES 6x', hoistType: 'Electric chain hoist', mainSpeed: 4.0, microSpeed: 1.0, motorKw: 4.0, motorText: '', ropeOrChain: 'Load chain (ES 6x)', ropeDiaMm: null, falls: 2, reeving: '2/1', ctSpeed: '20/5 m/min', ctMotor: '0.37 / 0.09 kW x 1 Nos.', hoistWtKg: null, headroomMm: null },

  // MAL-SG (Malgudi Make SG hoist UMH-H)
  { option: 'MAL-SG', capacity: 1, make: 'Malgudi Make', model: 'UMH-H-ICB-01', hoistType: 'Electric wire rope hoist', mainSpeed: 4.0, microSpeed: null, motorKw: 1.1, motorText: '', ropeOrChain: 'Wire rope 6 mm', ropeDiaMm: 6, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 150, headroomMm: null },
  { option: 'MAL-SG', capacity: 2, make: 'Malgudi Make', model: 'UMH-H-ICB-02', hoistType: 'Electric wire rope hoist', mainSpeed: 4.0, microSpeed: null, motorKw: 2.2, motorText: '', ropeOrChain: 'Wire rope 7 mm', ropeDiaMm: 7, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 200, headroomMm: null },
  { option: 'MAL-SG', capacity: 3, make: 'Malgudi Make', model: 'UMH-H-ICB-03', hoistType: 'Electric wire rope hoist', mainSpeed: 4.0, microSpeed: null, motorKw: 3.0, motorText: '', ropeOrChain: 'Wire rope 8 mm', ropeDiaMm: 8, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 250, headroomMm: null },
  { option: 'MAL-SG', capacity: 5, make: 'Malgudi Make', model: 'UMH-H-ICB-05', hoistType: 'Electric wire rope hoist', mainSpeed: 4.0, microSpeed: null, motorKw: 4.0, motorText: '', ropeOrChain: 'Wire rope 10 mm', ropeDiaMm: 10, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 380, headroomMm: null },
  { option: 'MAL-SG', capacity: 7.5, make: 'Malgudi Make', model: 'UMH-H-ICB-08', hoistType: 'Electric wire rope hoist', mainSpeed: 4.0, microSpeed: null, motorKw: 7.5, motorText: '', ropeOrChain: 'Wire rope 12 mm', ropeDiaMm: 12, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 520, headroomMm: null },
  { option: 'MAL-SG', capacity: 10, make: 'Malgudi Make', model: 'UMH-H-ICB-10', hoistType: 'Electric wire rope hoist', mainSpeed: 3.75, microSpeed: null, motorKw: 7.5, motorText: '', ropeOrChain: 'Wire rope 14 mm', ropeDiaMm: 14, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 700, headroomMm: null },

  // CS-CRAB (Carl Stahl DG crab CLHD)
  { option: 'CS-CRAB', capacity: 5, make: 'Carl Stahl Craftsman', model: 'CLHD 05', hoistType: 'DG crab – wire rope', mainSpeed: 4.7, microSpeed: 1.2, motorKw: 7.5, motorText: '7.5 kW', ropeOrChain: 'Wire rope 11 mm', ropeDiaMm: 11, falls: 4, reeving: '4/1', ctSpeed: '5~20 m/min', ctMotor: '', hoistWtKg: 1200, headroomMm: null },
  { option: 'CS-CRAB', capacity: 7.5, make: 'Carl Stahl Craftsman', model: 'CLHD 07', hoistType: 'DG crab – wire rope', mainSpeed: 4.7, microSpeed: 1.2, motorKw: 7.5, motorText: '', ropeOrChain: 'Wire rope 11 mm', ropeDiaMm: 11, falls: 4, reeving: '4/1', ctSpeed: '5~20 m/min', ctMotor: '', hoistWtKg: 1600, headroomMm: null },
  { option: 'CS-CRAB', capacity: 10, make: 'Carl Stahl Craftsman', model: 'CLHD 10', hoistType: 'DG crab – wire rope', mainSpeed: 4.7, microSpeed: 1.2, motorKw: 9.2, motorText: '9.2 kW', ropeOrChain: 'Wire rope 11 mm', ropeDiaMm: 11, falls: 4, reeving: '4/1', ctSpeed: '5~20 m/min', ctMotor: '0.55 kW x 2 Nos.', ctWheelDia: 125, wheelBaseMm: 1000, hoistWtKg: 2000, headroomMm: 400 },
  { option: 'CS-CRAB', capacity: 15, make: 'Carl Stahl Craftsman', model: 'CLHD 15', hoistType: 'DG crab – wire rope', mainSpeed: 4.7, microSpeed: 1.2, motorKw: 15.0, motorText: '15 kW', ropeOrChain: 'Wire rope 14 mm', ropeDiaMm: 14, falls: 4, reeving: '4/1', ctSpeed: '5~20 m/min', ctMotor: '0.75 kW x 2 Nos.', hoistWtKg: 2800, headroomMm: null },
  { option: 'CS-CRAB', capacity: 20, make: 'Carl Stahl Craftsman', model: 'CLHD 20', hoistType: 'DG crab – wire rope', mainSpeed: 4.0, microSpeed: 1.0, motorKw: 18.5, motorText: '', ropeOrChain: 'Wire rope 16 mm', ropeDiaMm: 16, falls: 4, reeving: '4/1', ctSpeed: '5~20 m/min', ctMotor: '', hoistWtKg: 3600, headroomMm: null },
  { option: 'CS-CRAB', capacity: 25, make: 'Carl Stahl Craftsman', model: 'CLHD 25', hoistType: 'DG crab – wire rope', mainSpeed: 3.5, microSpeed: 0.9, motorKw: 18.5, motorText: '', ropeOrChain: 'Wire rope 18 mm', ropeDiaMm: 18, falls: 4, reeving: '4/1', ctSpeed: '5~20 m/min', ctMotor: '', hoistWtKg: 4300, headroomMm: null },

  // MAL-CRAB (Malgudi Make DG crab UMH-T)
  { option: 'MAL-CRAB', capacity: 2, make: 'Malgudi Make', model: 'UMH-T-ICB-02', hoistType: 'DG crab – wire rope', mainSpeed: 4.0, microSpeed: null, motorKw: 2.2, motorText: '', ropeOrChain: 'Wire rope 7 mm', ropeDiaMm: 7, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 700, headroomMm: null },
  { option: 'MAL-CRAB', capacity: 3, make: 'Malgudi Make', model: 'UMH-T-ICB-03', hoistType: 'DG crab – wire rope', mainSpeed: 4.0, microSpeed: null, motorKw: 3.0, motorText: '', ropeOrChain: 'Wire rope 8 mm', ropeDiaMm: 8, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 900, headroomMm: null },
  { option: 'MAL-CRAB', capacity: 5, make: 'Malgudi Make', model: 'UMH-T-ICB-05', hoistType: 'DG crab – wire rope', mainSpeed: 4.0, microSpeed: null, motorKw: 4.0, motorText: '', ropeOrChain: 'Wire rope 10 mm', ropeDiaMm: 10, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 1200, headroomMm: null },
  { option: 'MAL-CRAB', capacity: 7.5, make: 'Malgudi Make', model: 'UMH-T-ICB-08', hoistType: 'DG crab – wire rope', mainSpeed: 4.0, microSpeed: null, motorKw: 7.5, motorText: '', ropeOrChain: 'Wire rope 12 mm', ropeDiaMm: 12, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 1600, headroomMm: null },
  { option: 'MAL-CRAB', capacity: 10, make: 'Malgudi Make', model: 'UMH-T-ICB-10', hoistType: 'DG crab – wire rope', mainSpeed: 3.75, microSpeed: null, motorKw: 7.5, motorText: '', ropeOrChain: 'Wire rope 14 mm', ropeDiaMm: 14, falls: 4, reeving: '4/1', ctSpeed: '15 m/min', ctMotor: '', hoistWtKg: 2000, headroomMm: null },

  // CUSTOM (Malgudi design crab 20-50 T)
  { option: 'CUSTOM', capacity: 20, make: 'Malgudi design crab', model: 'Custom 20T', hoistType: 'DG crab – wire rope', mainSpeed: 4.0, microSpeed: 1.0, motorKw: 18.5, motorText: '', ropeOrChain: 'Wire rope 16 mm', ropeDiaMm: 16, falls: 4, reeving: '4/1', ctSpeed: '', ctMotor: '', hoistWtKg: 3600, headroomMm: null },
  { option: 'CUSTOM', capacity: 25, make: 'Malgudi design crab', model: 'Custom 25T', hoistType: 'DG crab – wire rope', mainSpeed: 3.5, microSpeed: 0.9, motorKw: 18.5, motorText: '', ropeOrChain: 'Wire rope 18 mm', ropeDiaMm: 18, falls: 4, reeving: '4/1', ctSpeed: '', ctMotor: '', hoistWtKg: 4300, headroomMm: null },
  { option: 'CUSTOM', capacity: 30, make: 'Malgudi design crab', model: 'Custom 30T', hoistType: 'DG crab – wire rope', mainSpeed: 3.0, microSpeed: 0.75, motorKw: 18.5, motorText: '', ropeOrChain: 'Wire rope 20 mm', ropeDiaMm: 20, falls: 8, reeving: '8/2', ctSpeed: '', ctMotor: '', hoistWtKg: 5000, headroomMm: null },
  { option: 'CUSTOM', capacity: 40, make: 'Malgudi design crab', model: 'Custom 40T', hoistType: 'DG crab – wire rope', mainSpeed: 2.5, microSpeed: 0.6, motorKw: 22.0, motorText: '', ropeOrChain: 'Wire rope 22 mm', ropeDiaMm: 22, falls: 8, reeving: '8/2', ctSpeed: '', ctMotor: '', hoistWtKg: 6500, headroomMm: null },
  { option: 'CUSTOM', capacity: 50, make: 'Malgudi design crab', model: 'Custom 50T', hoistType: 'DG crab – wire rope', mainSpeed: 2.0, microSpeed: 0.5, motorKw: 22.0, motorText: '', ropeOrChain: 'Wire rope 24 mm', ropeDiaMm: 24, falls: 8, reeving: '8/2', ctSpeed: '', ctMotor: '', hoistWtKg: 8000, headroomMm: null },
];

export const SGEOT_REF = [
  { capacity: 1, defaultClass: 'M5', maxStdSpan: 16, girderKgPerM: 60, fixedWtT: 0.5, hookApproachM: 1.0, ltWheels: 4, ltMotorKw: 0.37, ltMotorsNos: 2, ctWheelDia: 82, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '0.37 kW x 1 Nos.', defaultHoist: 'CS-CHAIN' },
  { capacity: 2, defaultClass: 'M5', maxStdSpan: 20, girderKgPerM: 80, fixedWtT: 0.6, hookApproachM: 1.0, ltWheels: 4, ltMotorKw: 0.37, ltMotorsNos: 2, ctWheelDia: 82, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '0.37 kW x 1 Nos.', defaultHoist: 'CS-CHAIN' },
  { capacity: 3, defaultClass: 'M5', maxStdSpan: 22, girderKgPerM: 100, fixedWtT: 0.7, hookApproachM: 1.0, ltWheels: 4, ltMotorKw: 0.37, ltMotorsNos: 2, ctWheelDia: 100, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '0.37 kW x 1 Nos.', defaultHoist: 'CS-CHAIN' },
  { capacity: 5, defaultClass: 'M5', maxStdSpan: 25, girderKgPerM: 150, fixedWtT: 1.4, hookApproachM: 1.0, ltWheels: 4, ltMotorKw: 0.75, ltMotorsNos: 2, ctWheelDia: 100, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '0.37 kW x 1 Nos.', defaultHoist: 'CS-ROPE' },
  { capacity: 7.5, defaultClass: 'M5', maxStdSpan: 25, girderKgPerM: 200, fixedWtT: 1.5, hookApproachM: 1.1, ltWheels: 4, ltMotorKw: 0.75, ltMotorsNos: 2, ctWheelDia: 140, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '0.55 kW x 1 Nos.', defaultHoist: 'CS-ROPE' },
  { capacity: 10, defaultClass: 'M5', maxStdSpan: 25, girderKgPerM: 260, fixedWtT: 1.6, hookApproachM: 1.1, ltWheels: 4, ltMotorKw: 1.1, ltMotorsNos: 2, ctWheelDia: 140, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '0.75 kW x 1 Nos.', defaultHoist: 'CS-ROPE' },
  { capacity: 15, defaultClass: 'M5', maxStdSpan: 25, girderKgPerM: 340, fixedWtT: 2.2, hookApproachM: 1.2, ltWheels: 4, ltMotorKw: 1.5, ltMotorsNos: 2, ctWheelDia: 200, ctSpeedDefault: '6~25 m/min', ctMotorDefault: '0.55 kW x 2 Nos.', defaultHoist: 'CS-ROPE' },
];

export const DGEOT_REF = [
  { capacity: 5, defaultClass: 'M5', maxStdSpan: 30, girderKgPerM: 220, fixedWtT: 1.4, hookApproachM: 1.2, ltWheels: 4, ltMotorKw: 0.75, ltMotorsNos: 2, ctWheelDia: 125, ctWheelbaseMm: 1000, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '0.55 kW x 2 Nos.', defaultHoist: 'CS-CRAB' },
  { capacity: 7.5, defaultClass: 'M5', maxStdSpan: 30, girderKgPerM: 240, fixedWtT: 1.7, hookApproachM: 1.2, ltWheels: 4, ltMotorKw: 1.1, ltMotorsNos: 2, ctWheelDia: 160, ctWheelbaseMm: 1000, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '0.75 kW x 2 Nos.', defaultHoist: 'CS-CRAB' },
  { capacity: 10, defaultClass: 'M5', maxStdSpan: 35, girderKgPerM: 280, fixedWtT: 2.0, hookApproachM: 1.2, ltWheels: 4, ltMotorKw: 1.1, ltMotorsNos: 2, ctWheelDia: 200, ctWheelbaseMm: 1250, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '0.75 kW x 2 Nos.', defaultHoist: 'CS-CRAB' },
  { capacity: 15, defaultClass: 'M5', maxStdSpan: 35, girderKgPerM: 380, fixedWtT: 2.2, hookApproachM: 1.3, ltWheels: 4, ltMotorKw: 1.5, ltMotorsNos: 2, ctWheelDia: 250, ctWheelbaseMm: 1250, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '0.75 kW x 2 Nos.', defaultHoist: 'CS-CRAB' },
  { capacity: 20, defaultClass: 'M5', maxStdSpan: 35, girderKgPerM: 460, fixedWtT: 2.9, hookApproachM: 1.4, ltWheels: 4, ltMotorKw: 2.2, ltMotorsNos: 2, ctWheelDia: 250, ctWheelbaseMm: 1600, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '1.1 kW x 2 Nos.', defaultHoist: 'CS-CRAB' },
  { capacity: 25, defaultClass: 'M5', maxStdSpan: 35, girderKgPerM: 540, fixedWtT: 3.2, hookApproachM: 1.5, ltWheels: 4, ltMotorKw: 3.0, ltMotorsNos: 2, ctWheelDia: 315, ctWheelbaseMm: 1600, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '1.5 kW x 2 Nos.', defaultHoist: 'CS-CRAB' },
  { capacity: 30, defaultClass: 'M5', maxStdSpan: 35, girderKgPerM: 620, fixedWtT: 4.0, hookApproachM: 1.5, ltWheels: 4, ltMotorKw: 4.0, ltMotorsNos: 2, ctWheelDia: 315, ctWheelbaseMm: 2000, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '1.5 kW x 2 Nos.', defaultHoist: 'CUSTOM' },
  { capacity: 40, defaultClass: 'M5', maxStdSpan: 35, girderKgPerM: 760, fixedWtT: 5.5, hookApproachM: 1.6, ltWheels: 8, ltMotorKw: 3.0, ltMotorsNos: 4, ctWheelDia: 400, ctWheelbaseMm: 2000, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '2.2 kW x 2 Nos.', defaultHoist: 'CUSTOM' },
  { capacity: 50, defaultClass: 'M5', maxStdSpan: 35, girderKgPerM: 900, fixedWtT: 7.0, hookApproachM: 1.7, ltWheels: 8, ltMotorKw: 4.0, ltMotorsNos: 4, ctWheelDia: 400, ctWheelbaseMm: 2500, ctSpeedDefault: '5~20 m/min', ctMotorDefault: '3 kW x 2 Nos.', defaultHoist: 'CUSTOM' },
];

export const JIB_REF = {
  capacities: [
    { capacity: 0.25, maxOutreach: 6, slewMotorKw: 0.25, defaultHoist: 'CS-CHAIN', defaultTravel: 'Manual', rpm: 0.75 },
    { capacity: 0.5, maxOutreach: 6, slewMotorKw: 0.25, defaultHoist: 'CS-CHAIN', defaultTravel: 'Manual', rpm: 0.75 },
    { capacity: 1, maxOutreach: 6, slewMotorKw: 0.37, defaultHoist: 'CS-CHAIN', defaultTravel: 'Motorized', rpm: 0.75 },
    { capacity: 2, maxOutreach: 6, slewMotorKw: 0.55, defaultHoist: 'CS-CHAIN', defaultTravel: 'Motorized', rpm: 0.6 },
    { capacity: 3, maxOutreach: 5, slewMotorKw: 0.75, defaultHoist: 'CS-CHAIN', defaultTravel: 'Motorized', rpm: 0.6 },
    { capacity: 5, maxOutreach: 5, slewMotorKw: 1.1, defaultHoist: 'CS-ROPE', defaultTravel: 'Motorized', rpm: 0.5 },
  ],
  tiers: [
    { tier: 1, momentCap: 20, column: 'Pipe 219.1 OD x 8 thk', arm: 'ISMB 150', armKgPerM: 14.9, basePlate: '500 x 500 x 25 thk', anchorBolts: '8 Nos. M20 (8.8)', foundation: '1.5 x 1.5 x 1.2 m' },
    { tier: 2, momentCap: 40, column: 'Pipe 273 OD x 10 thk', arm: 'ISMB 200', armKgPerM: 25.4, basePlate: '600 x 600 x 25 thk', anchorBolts: '8 Nos. M24 (8.8)', foundation: '1.8 x 1.8 x 1.2 m' },
    { tier: 3, momentCap: 75, column: 'Pipe 323.9 OD x 10 thk', arm: 'ISMB 250', armKgPerM: 37.3, basePlate: '700 x 700 x 32 thk', anchorBolts: '8 Nos. M24 (8.8)', foundation: '2.2 x 2.2 x 1.5 m' },
    { tier: 4, momentCap: 125, column: 'Pipe 355.6 OD x 12 thk', arm: 'ISMB 300', armKgPerM: 44.2, basePlate: '800 x 800 x 40 thk', anchorBolts: '12 Nos. M30 (8.8)', foundation: '2.5 x 2.5 x 1.5 m' },
    { tier: 5, momentCap: 200, column: 'Pipe 406.4 OD x 12 thk', arm: 'ISMB 350', armKgPerM: 52.4, basePlate: '900 x 900 x 40 thk', anchorBolts: '12 Nos. M30 (8.8)', foundation: '3.0 x 3.0 x 1.8 m' },
    { tier: 6, momentCap: 320, column: 'Pipe 457 OD x 16 thk', arm: 'ISMB 400', armKgPerM: 61.6, basePlate: '1000 x 1000 x 50 thk', anchorBolts: '16 Nos. M36 (8.8)', foundation: '3.5 x 3.5 x 2.0 m' },
    { tier: 7, momentCap: 450, column: 'Pipe 508 OD x 16 thk', arm: 'ISMB 450', armKgPerM: 72.4, basePlate: '1100 x 1100 x 50 thk', anchorBolts: '16 Nos. M36 (8.8)', foundation: '4.0 x 4.0 x 2.0 m' },
  ],
};

export const LCS_REF = [
  { swlKg: 250, ctProfile: 'CSP2', ltProfile: 'CSP2', defaultGirder: 'SG', maxSpanMm: 5700, hoist: 'ES 2X – LCS single-hole susp. 2-way', hoistRate: 92505, hoistType: 'Electric chain hoist', hoistMake: 'Carl Stahl Craftsman' },
  { swlKg: 500, ctProfile: 'CSP2', ltProfile: 'CSP2', defaultGirder: 'SG', maxSpanMm: 5700, hoist: 'ES3-1-050-C-L1 (500 kg)', hoistRate: 97797, hoistType: 'Electric chain hoist', hoistMake: 'Carl Stahl Craftsman' },
  { swlKg: 1000, ctProfile: 'CSP3', ltProfile: 'CSP2', defaultGirder: 'SG', maxSpanMm: 5700, hoist: 'ES4e-1-100-C (1 T)', hoistRate: 120540, hoistType: 'Electric chain hoist', hoistMake: 'Carl Stahl Craftsman' },
  { swlKg: 2000, ctProfile: 'CSP3', ltProfile: 'CSP3', defaultGirder: 'DG', maxSpanMm: 5700, hoist: 'CA2010 2T double fall', hoistRate: 206708, hoistType: 'Electric chain hoist', hoistMake: 'Carl Stahl Craftsman' },
];

export const isTechRefSupportedProduct = (type = '') =>
  type === 'Single Girder EOT (SGEOT)' ||
  type === 'Double Girder EOT (DGEOT)' ||
  type === 'LCS Crane' ||
  type === 'KBK / LCS Crane';

export function parseTonCapacity(rawCap) {
  if (rawCap === null || rawCap === undefined || rawCap === '') return 0;
  const text = String(rawCap).trim();
  const num = parseFloat(text.replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (/kg/i.test(text) || num > 100) return num / 1000;
  return num;
}

export function parseMeters(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === '') return 0;
  const num = parseFloat(String(rawVal).replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function findClosestRefRow(table, capTon) {
  if (!capTon || !table.length) return null;
  const exact = table.find((r) => Math.abs(r.capacity - capTon) < 0.001);
  if (exact) return exact;
  return table.reduce((best, r) =>
    Math.abs(r.capacity - capTon) < Math.abs(best.capacity - capTon) ? r : best,
  table[0]);
}

function lookupHoist(option, capTon, holM = 6) {
  if (!capTon) return null;
  const exact = HOIST_DB.find(
    (h) => h.option === option && Math.abs(h.capacity - capTon) < 0.001,
  );
  if (!exact) return null;
  if (Array.isArray(exact.holVariants) && exact.holVariants.length > 0) {
    const hVal = Number(holM) > 0 ? Number(holM) : 6;
    const variant =
      exact.holVariants.find((v) => hVal <= v.maxHol) ||
      exact.holVariants[exact.holVariants.length - 1];
    return {
      ...exact,
      wheelBaseMm: variant.wheelBaseMm ?? exact.wheelBaseMm,
      hoistWtKg: variant.hoistWtKg ?? exact.hoistWtKg,
      ctMotor: variant.ctMotor ?? exact.ctMotor,
      headroomMm: variant.headroomMm ?? exact.headroomMm,
    };
  }
  return exact;
}

function pickLtWheel(wheelLoadT) {
  return (
    TECH_REF_SETTINGS.wheelTable.find((w) => w.load >= wheelLoadT) || {
      dia: 'SPECIAL',
      load: 0,
      rail: 'Special – design',
    }
  );
}

function pickBusbarAmps(runningCurrentA) {
  return (
    TECH_REF_SETTINGS.stdBusbarAmps.find((a) => a >= runningCurrentA * 1.25) || 'Special'
  );
}

function overallFromChecks(checks) {
  const conflicts = checks.filter((c) => c.status === 'CONFLICT').length;
  const verifies = checks.filter((c) => c.status === 'VERIFY').length;
  if (conflicts > 0) return { level: 'CONFLICT', label: `CONFLICT – ${conflicts} item(s)` };
  if (verifies > 0) return { level: 'VERIFY', label: `VERIFY – ${verifies} item(s)` };
  return { level: 'OK', label: 'OK' };
}

export function resolveDefaultHoistOption(productType, capacityTon, hoistMake = '') {
  const isMalgudi = /malgudi/i.test(String(hoistMake || ''));
  if (productType === 'Double Girder EOT (DGEOT)') {
    if (capacityTon >= 30) return 'CUSTOM';
    if (isMalgudi && capacityTon <= 10) return 'MAL-CRAB';
    return 'CS-CRAB';
  }
  if (productType === 'Jib Crane') {
    const ref = findClosestRefRow(JIB_REF.capacities, capacityTon);
    if (isMalgudi && capacityTon >= 1 && capacityTon <= 10) return 'MAL-SG';
    return ref?.defaultHoist || (capacityTon >= 5 ? 'CS-ROPE' : 'CS-CHAIN');
  }
  // SGEOT
  if (isMalgudi && capacityTon >= 1 && capacityTon <= 10) return 'MAL-SG';
  const ref = findClosestRefRow(SGEOT_REF, capacityTon);
  return ref?.defaultHoist || (capacityTon >= 5 ? 'CS-ROPE' : 'CS-CHAIN');
}

function generateEotTechnicalSheet({
  isDoubleGirder = false,
  capacity,
  span,
  hol,
  bayLength,
  qty = 1,
  hoistOption,
  dutyClass = 'M5',
  location = 'Indoor',
  speedType = 'Two speed (Micro with VFD)',
  ltMaxSpeed = 20,
  ctSpeedText = '',
  control = 'Pendant push button',
  servicePlatform = 'Maintenance short platform',
  painting = 'Yellow RAL 1028',
  loadCell = 'NA',
  rrc = 'NA',
  antiCollision = 'NA',
}) {
  const cap = parseTonCapacity(capacity) || (isDoubleGirder ? 10 : 5);
  const sp = parseMeters(span) || (isDoubleGirder ? 16 : 12.5);
  const lift = parseMeters(hol) || 6;
  const bay = parseMeters(bayLength);
  const refTable = isDoubleGirder ? DGEOT_REF : SGEOT_REF;
  const ref = findClosestRefRow(refTable, cap);
  const effectiveOption = hoistOption || resolveDefaultHoistOption(
    isDoubleGirder ? 'Double Girder EOT (DGEOT)' : 'Single Girder EOT (SGEOT)',
    cap,
  );
  const hoist = lookupHoist(effectiveOption, cap, lift);
  const duty = TECH_REF_SETTINGS.dutyClasses[dutyClass] || TECH_REF_SETTINGS.dutyClasses.M5;

  const hoistWtT = hoist ? (hoist.hoistWtKg != null ? hoist.hoistWtKg / 1000 : cap * 0.1) : cap * 0.1;
  const girderKgPerM = ref?.girderKgPerM ?? cap * 30;
  const fixedWtT = ref?.fixedWtT ?? 1.4;
  const hookAppM = ref?.hookApproachM ?? 1.0;
  const nw = ref?.ltWheels ?? 4;
  const ltMotorsNos = ref?.ltMotorsNos ?? 2;
  const ltMotorKw = ref?.ltMotorKw ?? 0.75;
  const craneWtT = fixedWtT + hoistWtT + (girderKgPerM * sp) / 1000;
  const maxWheelLoadT = sp > 0 ? ((craneWtT - hoistWtT) / 2 + (cap + hoistWtT) * Math.max(sp - hookAppM, 0) / sp) / (nw / 2) : 0;
  const wheelEntry = pickLtWheel(maxWheelLoadT);

  const hoistKw = hoist?.motorKw || 4.0;
  const runningAmps = (hoistKw + ltMotorKw * ltMotorsNos + 1) * TECH_REF_SETTINGS.ampPerKw;
  const busbarA = pickBusbarAmps(runningAmps);

  const hoistSpeedStr = hoist
    ? hoist.microSpeed != null
      ? `${hoist.microSpeed} ~ ${hoist.mainSpeed} m/min Micro with VFD`
      : `${hoist.mainSpeed} m/min`
    : '4 m/min';
  const hoistMotorStr = hoist
    ? hoist.motorText || `${hoist.motorKw} kW`
    : `${hoistKw} kW`;
  const isChain = hoist && /chain/i.test(hoist.hoistType);
  const limitSwitchStr = isChain
    ? 'Electrical limit switch'
    : 'Mechanical (rotary) & electrical (gravity)';
  const ctSpeedStr = ctSpeedText || hoist?.ctSpeed || ref?.ctSpeedDefault || '5~20 m/min';
  const ctMotorStr = hoist?.ctMotor || ref?.ctMotorDefault || '0.37 kW x 1 Nos.';
  const ctWheelDia = hoist?.ctWheelDia ?? ref?.ctWheelDia ?? 100;
  const ctWheelbaseMm = hoist?.wheelBaseMm || ref?.ctWheelbaseMm || null;
  // Data sheet values for display; hoistWtKg above stays the design weight for crane weight and wheel load
  const clhd = hoist?.model === 'CLHD 10' ? getClhd10LiftData(lift) : null;
  const headroomStr = hoist?.headroomMm
    ? `${hoist.headroomMm} mm${clhd ? ' (CT rail to hook)' : ''}`
    : 'TBC (as per hoist GA)';

  const typeLabel = isDoubleGirder ? `DG EOT Crane of ${cap} MT` : `SG EOT Crane ${cap} MT`;
  const specs = [
    { key: 'Type', value: typeLabel },
    { key: 'Span', value: `${sp} Mtr` },
    { key: 'Height of Lift', value: `${lift} Mtr` },
    { key: 'Capacity', value: `${cap} MT` },
    { key: 'Class X Duty', value: `${duty.isClass} (${duty.fem}) / ${dutyClass} as per IS 3177 & IS 807` },
    { key: 'Standard', value: 'IS:3177-1999 & IS:807-2006' },
    { key: 'Hoist Make', value: hoist?.make || 'Carl Stahl Craftsman' },
    { key: 'Hoist Model', value: hoist?.model || '-' },
    { key: 'Hoist Nos.', value: '1 Nos.' },
    { key: 'Location', value: location },
    { key: 'Service Platforms', value: servicePlatform },
    { key: 'Bay Length', value: bay > 0 ? `${bay} Mtr` : 'Existing' },
    { key: 'Painting (Std.)', value: painting },
    { key: 'Crane Weight (approx.)', value: `${craneWtT.toFixed(1)} T` },

    { key: 'Hoist Type', value: hoist?.hoistType || (isDoubleGirder ? 'DG crab – wire rope' : 'Electric wire rope hoist'), group: 'Hoisting Unit' },
    { key: 'Speed', value: speedType, group: 'Hoisting Unit' },
    { key: 'Hoist Speed', value: hoistSpeedStr, group: 'Hoisting Unit' },
    { key: 'Hook – Main', value: 'Single shank swivelling type on thrust bearing', group: 'Hoisting Unit' },
    { key: 'Gear Box', value: 'Enclosed type, helical gear with oil lubrication', group: 'Hoisting Unit' },
    { key: 'VFD', value: 'Included (Fuji / Schneider make)', group: 'Hoisting Unit' },
    { key: 'Hoist Motor Rating', value: hoistMotorStr, group: 'Hoisting Unit' },
    { key: 'Hoist Brake', value: 'Electromagnetic disc brake', group: 'Hoisting Unit' },
    { key: 'Limit Switch', value: limitSwitchStr, group: 'Hoisting Unit' },
    { key: 'Rope / Chain', value: hoist?.ropeOrChain || '-', group: 'Hoisting Unit' },
    { key: 'No. of Falls', value: hoist ? `${hoist.reeving} reeving` : '4/1 reeving', group: 'Hoisting Unit' },
    { key: 'Overload Protection', value: 'Included', group: 'Hoisting Unit' },
    { key: 'Headroom', value: headroomStr, group: 'Hoisting Unit' },
    ...(clhd ? [
      { key: 'Hook Displacement (I)', value: clhd.hookDisplacement, group: 'Hoisting Unit' },
      { key: 'Hook Centre to CT Rail (H)', value: clhd.hookToRail, group: 'Hoisting Unit' },
      { key: 'Hoist Weight', value: clhd.weight, group: 'Hoisting Unit' },
    ] : []),

    { key: 'CT Speed Type', value: 'Two speed / VFD', group: 'Cross Travel Unit' },
    { key: 'C.T. Speed', value: ctSpeedStr, group: 'Cross Travel Unit' },
    { key: 'CT Motors', value: ctMotorStr, group: 'Cross Travel Unit' },
    { key: 'CT Wheel', value: `4 Nos. x ${ctWheelDia} mm`, group: 'Cross Travel Unit' },
    ...(ctWheelbaseMm ? [{ key: 'CT Wheelbase', value: `${ctWheelbaseMm} mm`, group: 'Cross Travel Unit' }] : []),
    ...(clhd ? [
      { key: 'CT Track Gauge', value: clhd.gauge, group: 'Cross Travel Unit' },
      { key: 'CT Rail', value: 'Width 50 mm, minimum St 52-3', group: 'Cross Travel Unit' },
    ] : []),
    { key: 'CT VFD', value: 'Included (Fuji / Schneider make)', group: 'Cross Travel Unit' },
    { key: 'C.T. Brake', value: 'Electromagnetic disc brake', group: 'Cross Travel Unit' },
    { key: 'CT Supply', value: 'Festoon cable', group: 'Cross Travel Unit' },
    { key: 'CT Limit Switch', value: 'Included', group: 'Cross Travel Unit' },

    { key: 'LT Speed Type', value: 'Two speed / VFD', group: 'Long Travel Unit' },
    { key: 'LT Speed', value: `5 ~ ${ltMaxSpeed} m/min`, group: 'Long Travel Unit' },
    { key: 'Busbar', value: `GI shrouded busbar – ${busbarA} A`, group: 'Long Travel Unit' },
    { key: 'LT Limit Switch', value: 'Included', group: 'Long Travel Unit' },
    { key: 'LT Motors (SEW/NORD make)', value: `${ltMotorKw} kW x ${ltMotorsNos} Nos.`, group: 'Long Travel Unit' },
    { key: 'LT Wheel', value: `${nw} Nos. x ${wheelEntry.dia} mm`, group: 'Long Travel Unit' },
    { key: 'Wheel Load (max, approx.)', value: `${maxWheelLoadT.toFixed(1)} T`, group: 'Long Travel Unit' },
    { key: 'LT VFD', value: 'Included (Fuji / Schneider make)', group: 'Long Travel Unit' },

    { key: 'Load Cell with Display', value: loadCell, group: 'Safety Features' },
    { key: 'Radio Remote Controller', value: rrc, group: 'Safety Features' },
    { key: 'Anti-Collision', value: antiCollision, group: 'Safety Features' },
    { key: 'Control', value: control, group: 'Safety Features' },
    { key: 'LT Hooter / Flasher', value: 'Included', group: 'Safety Features' },
    { key: 'Emergency Switch', value: 'Included', group: 'Safety Features' },
    { key: 'Qty', value: String(qty || 1) },
  ];

  // Live Design Checks
  const reqHoistKw = hoist ? (cap * 9.81 * hoist.mainSpeed) / (60 * TECH_REF_SETTINGS.eta) : 0;
  const ropeMinDia = hoist?.ropeDiaMm
    ? duty.cFactor * Math.sqrt((cap * 9810) / ((hoist.falls || 1) * TECH_REF_SETTINGS.ropeEff))
    : 0;
  const reqLtKw = ((craneWtT + cap) * 9.81 * TECH_REF_SETTINGS.mu * ltMaxSpeed) / 60 / TECH_REF_SETTINGS.eta * TECH_REF_SETTINGS.fa / ltMotorsNos;
  const dutyRank = ['M3', 'M4', 'M5', 'M6', 'M7', 'M8'].indexOf(dutyClass) + 1;

  const checks = [
    {
      label: 'Hoist available for capacity',
      status: hoist ? 'OK' : 'CONFLICT',
      detail: hoist ? 'OK' : `${effectiveOption} has no ${cap} t hoist in HOIST_DB`,
    },
    {
      label: 'Hoist motor vs lift speed',
      status: !hoist
        ? 'VERIFY'
        : hoistKw < reqHoistKw * 0.9
          ? 'CONFLICT'
          : hoistKw < reqHoistKw || hoistKw > reqHoistKw * 2.5
            ? 'VERIFY'
            : 'OK',
      detail: !hoist
        ? '-'
        : hoistKw < reqHoistKw * 0.9
          ? `${hoistKw} kW < required ${reqHoistKw.toFixed(1)} kW at ${hoist.mainSpeed} m/min`
          : hoistKw < reqHoistKw
            ? `${hoistKw} kW marginal (need ${reqHoistKw.toFixed(1)} kW at eta 0.85)`
            : hoistKw > reqHoistKw * 2.5
              ? `${hoistKw} kW oversized (need ${reqHoistKw.toFixed(1)} kW)`
              : `Need ${reqHoistKw.toFixed(1)} kW`,
    },
    {
      label: 'Rope dia vs class (ISO 4308)',
      status: !hoist || !hoist.ropeDiaMm ? 'OK' : hoist.ropeDiaMm < ropeMinDia * 0.95 ? 'VERIFY' : 'OK',
      detail: !hoist || !hoist.ropeDiaMm
        ? 'n/a (chain / no data)'
        : hoist.ropeDiaMm < ropeMinDia * 0.95
          ? `${hoist.ropeDiaMm} mm < est. min ${ropeMinDia.toFixed(1)} mm; confirm MBL x Zp`
          : 'OK',
    },
    {
      label: 'Crane class vs hoist std class (M5)',
      status: dutyRank > 3 ? 'VERIFY' : 'OK',
      detail: dutyRank > 3 ? `Crane ${dutyClass} > hoist standard 2m/M5` : 'OK',
    },
    {
      label: 'LT motor vs crane mass & speed',
      status: ltMotorKw < reqLtKw ? 'CONFLICT' : 'OK',
      detail: ltMotorKw < reqLtKw
        ? `LT ${ltMotorKw} kW each < required ${reqLtKw.toFixed(2)} kW`
        : `Need ${reqLtKw.toFixed(2)} kW each`,
    },
    {
      label: 'LT wheel vs wheel load',
      status: wheelEntry.load === 0 ? 'VERIFY' : maxWheelLoadT > wheelEntry.load ? 'CONFLICT' : 'OK',
      detail: wheelEntry.load === 0 ? 'Special wheel design required' : `${maxWheelLoadT.toFixed(1)} T <= ${wheelEntry.load} T (${wheelEntry.dia} mm)`,
    },
    {
      label: 'Span within standard range',
      status: ref && sp > ref.maxStdSpan ? 'VERIFY' : 'OK',
      detail: ref && sp > ref.maxStdSpan ? `Span ${sp} m > std ${ref.maxStdSpan} m; girder design check` : 'OK',
    },
  ];

  return {
    specs,
    checks,
    overall: overallFromChecks(checks),
    summary: {
      craneWtT: Number(craneWtT.toFixed(1)),
      maxWheelLoadT: Number(maxWheelLoadT.toFixed(1)),
      wheelDia: wheelEntry.dia,
      rail: wheelEntry.rail,
      busbarA,
      hoistModel: hoist?.model || '-',
      hoistMake: hoist?.make || '-',
    },
  };
}

export function generateSgeotTechnicalSheet(params = {}) {
  return generateEotTechnicalSheet({ ...params, isDoubleGirder: false });
}

export function generateDgeotTechnicalSheet(params = {}) {
  return generateEotTechnicalSheet({ ...params, isDoubleGirder: true });
}

export function generateJibTechnicalSheet({
  capacity,
  outreach,
  hol,
  columnHeight,
  qty = 1,
  mounting = 'Pillar',
  arms = 'Single',
  hoistOption,
  dutyClass = 'M5',
  crossTravel = 'Manual',
  slewing = 'Manual',
  rotationDeg = 270,
  pillarType = 'Round',
  foundation = 'Civil foundation',
  ctDsl = 'CT festoon',
  location = 'Indoor',
  painting = 'RAL epoxy paint as per customer',
} = {}) {
  const cap = parseTonCapacity(capacity) || 1;
  const sp = parseMeters(outreach) || 5;
  const lift = parseMeters(hol) || 4;
  const colH = parseMeters(columnHeight) || Number((lift + 1.0).toFixed(1));
  const ref = findClosestRefRow(JIB_REF.capacities, cap);
  const effectiveOption = hoistOption || resolveDefaultHoistOption('Jib Crane', cap);
  const hoist = lookupHoist(effectiveOption, cap, lift);
  const duty = TECH_REF_SETTINGS.dutyClasses[dutyClass] || TECH_REF_SETTINGS.dutyClasses.M5;

  const hoistWtT = hoist ? (hoist.hoistWtKg != null ? hoist.hoistWtKg / 1000 : cap * 0.1) : cap * 0.1;
  const selMoment = 1.1 * (cap * TECH_REF_SETTINGS.psi + hoistWtT) * 9.81 * sp;
  const tierObj = JIB_REF.tiers.find((t) => t.momentCap >= selMoment) || null;
  const armKgPerM = tierObj ? tierObj.armKgPerM : 90;
  const overturningMoment = (cap * TECH_REF_SETTINGS.psi + hoistWtT) * 9.81 * sp + (armKgPerM * sp / 1000) * 9.81 * (sp / 2);

  const capKg = Math.round(cap * 1000);
  const slewKw = ref?.slewMotorKw ?? 0.37;
  const slewRpm = ref?.rpm ?? 0.75;
  const isManualTravel = crossTravel === 'Manual';
  const isPowerSlew = slewing === 'Power' || slewing === 'Motorized';

  const specs = [
    { key: 'Type', value: `Jib Crane ${capKg} kg` },
    { key: 'Type of Crane', value: `${mounting} Mounted Jib Crane – ${arms} Arm` },
    { key: 'Crane Capacity (SWL)', value: `${capKg} kg` },
    { key: 'Span / Outreach', value: `${sp} Mtr` },
    { key: 'Height of Lift', value: `${lift} Mtr` },
    { key: 'Column Height', value: mounting === 'Wall' ? 'NA (wall mounted)' : `${colH} Mtr` },
    { key: 'Rotation', value: `${rotationDeg} degrees` },
    { key: 'Operation', value: 'From floor through pendant push button' },
    { key: 'Location', value: location },
    { key: 'Class X Duty', value: `${duty.isClass} (${duty.fem}) / ${dutyClass}` },
    { key: 'Up / Down', value: 'Electric' },
    { key: 'Cross Travel', value: crossTravel },
    {
      key: 'Rotation (Slewing)',
      value: isPowerSlew ? `Motorized – ${slewKw} kW geared motor with VFD, approx. ${slewRpm} rpm` : 'Manual',
    },
    { key: 'Painting', value: painting },
    { key: 'MPCB Box', value: '1 Nos.' },
    { key: 'CT / DSL System', value: ctDsl },

    { key: 'Column', value: mounting === 'Wall' ? 'Wall bracket assembly' : `${pillarType} – ${tierObj?.column || 'Special design'}`, group: 'Jib Crane Structure' },
    { key: 'Arm', value: tierObj?.arm || 'Special design', group: 'Jib Crane Structure' },
    { key: 'Base Plate', value: mounting === 'Wall' ? 'Wall bracket plates' : tierObj?.basePlate || 'Special design', group: 'Jib Crane Structure' },
    { key: 'Anchor Bolts', value: tierObj?.anchorBolts || 'Special design', group: 'Jib Crane Structure' },
    {
      key: 'Foundation',
      value: mounting === 'Wall'
        ? `Customer column / wall to be checked for ${Math.round(overturningMoment)} kN.m`
        : `${foundation} – approx. ${tierObj?.foundation || 'Special design'}`,
      group: 'Jib Crane Structure',
    },
    { key: 'Overturning Moment (approx.)', value: `${Math.round(overturningMoment)} kN.m`, group: 'Jib Crane Structure' },

    { key: 'Hoist Type', value: hoist?.hoistType || 'Electric chain hoist', group: 'Hoist' },
    { key: 'Hoist Make', value: hoist?.make || 'Carl Stahl Craftsman', group: 'Hoist' },
    { key: 'Model No.', value: hoist?.model || '-', group: 'Hoist' },
    { key: 'Load Capacity', value: `${capKg} kg`, group: 'Hoist' },
    { key: 'Height of Clear Lift', value: `${lift} Mtr`, group: 'Hoist' },
    {
      key: 'Lifting Speed',
      value: hoist
        ? hoist.microSpeed != null
          ? `${hoist.mainSpeed} / ${hoist.microSpeed} m/min`
          : `${hoist.mainSpeed} m/min`
        : '-',
      group: 'Hoist',
    },
    { key: 'Travel Speed', value: isManualTravel ? 'Manual (push travel)' : hoist?.ctSpeed || '5~20 m/min', group: 'Hoist' },
    { key: 'Head Room', value: hoist?.headroomMm ? `${hoist.headroomMm} mm` : 'TBC (as per hoist GA)', group: 'Hoist' },
    { key: 'Rope / Chain', value: hoist?.ropeOrChain || '-', group: 'Hoist' },
    { key: 'No. of Falls', value: hoist?.reeving || '1/1', group: 'Hoist' },
    { key: 'Hook', value: 'Single shank swivelling hook on anti-friction thrust bearing', group: 'Hoist' },
    { key: 'Lifting Motor Power', value: hoist ? hoist.motorText || `${hoist.motorKw} kW` : '-', group: 'Hoist' },
    { key: 'Travel Motor Power', value: isManualTravel ? 'NA' : hoist?.ctMotor || '0.37 kW', group: 'Hoist' },
    { key: 'Hoist Brake', value: 'Electromagnetic disc brake – DC', group: 'Hoist' },
    { key: 'Over Travel Limit', value: 'Electrical limit switch', group: 'Hoist' },
    { key: 'Overload Protection', value: 'Included', group: 'Hoist' },
    { key: 'Power Supply', value: '415 V ±10%, 3 Ph, 50 Hz ±5%', group: 'Hoist' },
    { key: 'Control Supply', value: '24 V AC contactor (standard)', group: 'Hoist' },
    { key: 'Qty', value: String(qty || 1) },
  ];

  const hoistKw = hoist?.motorKw || 1.1;
  const reqHoistKw = hoist ? (cap * 9.81 * hoist.mainSpeed) / (60 * TECH_REF_SETTINGS.eta) : 0;
  const ropeMinDia = hoist?.ropeDiaMm
    ? duty.cFactor * Math.sqrt((cap * 9810) / ((hoist.falls || 1) * TECH_REF_SETTINGS.ropeEff))
    : 0;
  const dutyRank = ['M3', 'M4', 'M5', 'M6', 'M7', 'M8'].indexOf(dutyClass) + 1;

  const checks = [
    { label: 'Hoist available for capacity', status: hoist ? 'OK' : 'CONFLICT', detail: hoist ? 'OK' : `${effectiveOption} has no ${cap} t hoist in HOIST_DB` },
    {
      label: 'Hoist motor vs lift speed',
      status: !hoist ? 'VERIFY' : hoistKw < reqHoistKw * 0.9 ? 'CONFLICT' : hoistKw < reqHoistKw ? 'VERIFY' : 'OK',
      detail: !hoist ? '-' : `Need ${reqHoistKw.toFixed(1)} kW (Hoist: ${hoistKw} kW)`,
    },
    {
      label: 'Rope dia vs class (ISO 4308)',
      status: !hoist || !hoist.ropeDiaMm ? 'OK' : hoist.ropeDiaMm < ropeMinDia * 0.95 ? 'VERIFY' : 'OK',
      detail: !hoist || !hoist.ropeDiaMm ? 'n/a (chain / no data)' : hoist.ropeDiaMm < ropeMinDia * 0.95 ? `${hoist.ropeDiaMm} mm < est. min ${ropeMinDia.toFixed(1)} mm` : 'OK',
    },
    { label: 'Crane class vs hoist std (M5)', status: dutyRank > 3 ? 'VERIFY' : 'OK', detail: dutyRank > 3 ? `Crane ${dutyClass} > 2m/M5` : 'OK' },
    { label: 'Outreach within standard', status: ref && sp > ref.maxOutreach ? 'VERIFY' : 'OK', detail: ref && sp > ref.maxOutreach ? `Outreach ${sp} m > std ${ref.maxOutreach} m` : 'OK' },
    { label: 'Structure tier available', status: tierObj ? 'OK' : 'CONFLICT', detail: tierObj ? `Tier ${tierObj.tier} (${tierObj.column} / ${tierObj.arm})` : `Moment ${Math.round(selMoment)} kN.m beyond tier table` },
    { label: 'Wall mounting suitability', status: mounting === 'Wall' && cap > 2 ? 'VERIFY' : 'OK', detail: mounting === 'Wall' && cap > 2 ? `Wall jib > 2T: building column check (${Math.round(overturningMoment)} kN.m)` : 'OK' },
    { label: 'Column height vs lift', status: mounting !== 'Wall' && colH < lift + 0.3 ? 'VERIFY' : 'OK', detail: mounting !== 'Wall' && colH < lift + 0.3 ? 'Column height < lift + headroom' : 'OK' },
  ];

  return {
    specs,
    checks,
    overall: overallFromChecks(checks),
    summary: {
      overturningMoment: Math.round(overturningMoment),
      tier: tierObj?.tier || 'Special',
      column: tierObj?.column || 'Special design',
      arm: tierObj?.arm || 'Special design',
      hoistModel: hoist?.model || '-',
      hoistMake: hoist?.make || '-',
    },
  };
}

export function generateLcsTechnicalSheet({
  swlKg,
  capacity,
  span,
  bayLength,
  hol,
  bridges = 1,
  hoistsPerBridge = 1,
  girderOverride = '',
  motorisedLt = 'No',
  headroomType = 'Normal headroom',
  endClearanceMm = 200,
  qty = 1,
} = {}) {
  const capKg = swlKg ? Number(swlKg) : Math.round((parseTonCapacity(capacity) || 1) * 1000);
  const sp = parseMeters(span) || 5.5;
  const bay = parseMeters(bayLength) || 16;
  const lift = parseMeters(hol) || 4;
  const ctCount = Math.max(1, Number(bridges) || 1);

  const ref = LCS_REF.find((r) => r.swlKg >= capKg) || LCS_REF[LCS_REF.length - 1];
  const girderType = girderOverride || ref.defaultGirder;
  const isMotorisedLt = String(motorisedLt).toLowerCase() === 'yes';

  const specs = [
    { key: 'Type', value: `LCS System – ${girderType === 'DG' ? 'Double' : 'Single'} Girder` },
    { key: 'Capacity', value: `${capKg} kg` },
    { key: 'Hoist', value: ref.hoist },
    { key: 'Hoist Type', value: ref.hoistType },
    { key: 'Hoist Make', value: ref.hoistMake },
    { key: 'Span (CT)', value: `${sp} Mtr` },
    { key: 'No. of CT', value: `${ctCount} Nos.` },
    { key: 'Hoists per Bridge', value: `${hoistsPerBridge} Nos.` },
    { key: 'Height of Lift', value: `${lift} Mtr` },
    { key: 'Runway Length (LT)', value: `${bay} Mtr` },
    { key: 'CT / LT Profile', value: `${ref.ctProfile} / ${ref.ltProfile}` },
    { key: 'Operation', value: 'Pendant Push Button Control' },
    { key: 'Location', value: 'Indoor' },
    { key: 'Cross Travel', value: 'Manual' },
    { key: 'Long Travel', value: isMotorisedLt ? 'Motorised friction drive' : 'Manual push' },
    { key: 'Headroom', value: headroomType },
    { key: 'Anti-Collision', value: ctCount > 1 ? 'Provided' : 'NA' },
    { key: 'Power Supply', value: '415 V, 3 Phase, 50 Hz AC' },
    { key: 'Control Voltage', value: '24 V / 110 V AC' },
    { key: 'Qty', value: `${qty || 1} system(s)` },
  ];

  const checks = [
    { label: 'SWL in LCS range (50–2000 kg)', status: capKg > 2000 || capKg < 50 ? 'CONFLICT' : 'OK', detail: capKg > 2000 ? 'SWL > 2000 kg exceeds LCS range' : 'OK' },
    { label: 'Span vs LCS max (5700 mm)', status: sp * 1000 > ref.maxSpanMm ? 'CONFLICT' : 'OK', detail: sp * 1000 > ref.maxSpanMm ? `Span ${Math.round(sp * 1000)} mm > LCS max ${ref.maxSpanMm} mm` : 'OK' },
    { label: 'Girder type vs SWL', status: capKg > 1000 && girderType === 'SG' ? 'CONFLICT' : 'OK', detail: capKg > 1000 && girderType === 'SG' ? 'SWL > 1000 kg needs DG bridge' : 'OK' },
    { label: 'End clearance (150–300 mm)', status: endClearanceMm < 150 || endClearanceMm > 300 ? 'VERIFY' : 'OK', detail: endClearanceMm < 150 || endClearanceMm > 300 ? 'End clearance outside 150–300 mm' : 'OK' },
    { label: 'Bridges vs anti-collision', status: 'OK', detail: ctCount > 1 ? `${(ctCount - 1) * 2} anti-collision trolleys included` : 'Single bridge' },
  ];

  return {
    specs,
    checks,
    overall: overallFromChecks(checks),
    summary: {
      ctProfile: ref.ctProfile,
      ltProfile: ref.ltProfile,
      girderType,
      hoist: ref.hoist,
      hoistRate: ref.hoistRate,
    },
  };
}
