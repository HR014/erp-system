export const PRODUCT_TYPES = [
  'EOT Crane',
  'Jib Crane',
  'Gantry Crane',
  'Hoist',
  'LCS Crane'
];

export const CRANE_TEMPLATES = {
  'EOT Crane': {
    defaultSubject: 'Techno-Commercial Offer for Supply of Single Girder EOT Crane',
    specs: [
      { key: 'Design Standard', value: 'IS 3177 / IS 807 (Class II / M5)' },
      { key: 'Safe Working Load (SWL)', value: '3 Ton (3000 kg)' },
      { key: 'Span (c/c of Gantry Rail)', value: '15.0 Meters' },
      { key: 'Height of Lift (HOL)', value: '6.0 Meters' },
      { key: 'Main Hoist Speed', value: '4.0 / 0.67 m/min (Dual Speed / VFD)' },
      { key: 'Cross Travel (CT) Speed', value: '15.0 m/min (VFD Controlled)' },
      { key: 'Long Travel (LT) Speed', value: '20.0 m/min (VFD Controlled)' },
      { key: 'Control System', value: 'Pendant Push Button + Optional Radio Remote' },
      { key: 'Power Supply & DSL', value: '415V, 3-Ph, 50Hz AC | Shrouded Bus Bar + C-Track Festoon' },
      { key: 'Motors & Brakes', value: 'Crane Duty Squirrel Cage (IP55) with Electro-Magnetic Disc Brakes' }
    ],
    defaultItems: [
      { itemName: 'Single Girder EOT Crane', description: 'As per technical specifications above, complete with Bridge Girder, End Carriages & Hoist Unit', quantity: 1, unit: 'Set', unitPrice: 1450000 },
      { itemName: 'Shrouded DSL Bus Bar & Festooning', description: '4-Pole Shrouded Bus Bar for Long Travel (30m bay) + C-Track Festoon Cable System', quantity: 1, unit: 'Lot', unitPrice: 125000 },
      { itemName: 'Erection, Testing & Commissioning', description: 'Site installation, load testing & operator handover (excluding test weights)', quantity: 1, unit: 'Job', unitPrice: 85000 }
    ]
  },
  'Jib Crane': {
    defaultSubject: 'Techno-Commercial Offer for Supply of Pillar Mounted Jib Crane',
    specs: [
      { key: 'Type & Standard', value: 'Free-Standing Pillar Mounted Jib Crane (IS 3177 / IS 807)' },
      { key: 'Safe Working Load (SWL)', value: '1 Ton (1000 kg)' },
      { key: 'Jib Arm Radius (Outreach)', value: '4.0 Meters' },
      { key: 'Height of Lift (HOL)', value: '4.5 Meters' },
      { key: 'Slewing Angle & Mode', value: '360° Continuous / Manual or Motorized Slewing' },
      { key: 'Hoist Unit', value: 'Electric Chain Hoist with Motorized Trolley' },
      { key: 'Hoisting Speed', value: '5.4 m/min' },
      { key: 'Foundation', value: 'Base Plate with J-Type Anchor Bolts & Template Provided' }
    ],
    defaultItems: [
      { itemName: 'Pillar Mounted Jib Crane (360°)', description: 'Heavy-duty tubular pillar, cantilevered I-beam jib arm, slewing bearing assembly', quantity: 1, unit: 'Set', unitPrice: 245000 },
      { itemName: 'Electric Chain Hoist + Trolley', description: '1T Capacity, 4.5m Lift with Pendant Control & Limit Switches', quantity: 1, unit: 'Nos', unitPrice: 95000 },
      { itemName: 'Anchor Bolts & Erection', description: 'Foundation J-Bolts template + site erection & load test', quantity: 1, unit: 'Job', unitPrice: 35000 }
    ]
  },
  'Gantry Crane': {
    defaultSubject: 'Techno-Commercial Offer for Supply of Outdoor Double/Single Girder Gantry Crane',
    specs: [
      { key: 'Type & Standard', value: 'Full Gantry Crane (A-Frame Legs) — IS 3177 / IS 807' },
      { key: 'Safe Working Load (SWL)', value: '5 Ton (5000 kg)' },
      { key: 'Span + Cantilever', value: '12.0m Span + 2.0m Cantilever (1 Side)' },
      { key: 'Height of Lift (HOL)', value: '7.0 Meters' },
      { key: 'Duty Class', value: 'M5 (Medium-Heavy Outdoor Duty)' },
      { key: 'Outdoor Protection', value: 'IP55 Motors, Rain Canopy for Hoist, Storm Rail Clamps' },
      { key: 'Travel Rail', value: 'ISCR-50 / CR-50 Ground Rail Compatible' },
      { key: 'Control', value: 'Wireless Radio Remote Control (RRC) + Backup Pendant' }
    ],
    defaultItems: [
      { itemName: 'Gantry Crane Structure & Hoist', description: 'Box-type bridge girder, A-frame legs, end carriages, wire rope hoist', quantity: 1, unit: 'Set', unitPrice: 1850000 },
      { itemName: 'Cable Reeling Drum (Spring/Motorized)', description: 'For Long Travel power feeding along ground rail', quantity: 1, unit: 'Set', unitPrice: 110000 },
      { itemName: 'Erection & Commissioning', description: 'Site assembly, alignment & load testing', quantity: 1, unit: 'Job', unitPrice: 120000 }
    ]
  },
  'Hoist': {
    defaultSubject: 'Techno-Commercial Offer for Supply of Electric Wire Rope / Chain Hoist',
    specs: [
      { key: 'Hoist Type', value: 'Modular Electric Wire Rope / Chain Hoist — IS 3938' },
      { key: 'Safe Working Load (SWL)', value: '1 Ton (1000 kg)' },
      { key: 'Height of Lift (HOL)', value: '6.0 Meters' },
      { key: 'Reeving / Falls', value: '2/1 or 4/1 Fall' },
      { key: 'Trolley Type', value: 'Motorized Monorail Trolley (Adjustable for ISMB 200-350)' },
      { key: 'Hoisting Speed', value: '6.0 m/min | CT Speed: 15 m/min' },
      { key: 'Safety Features', value: 'Upper/Lower Limit Switch, Overload Limiter, Fail-Safe Disc Brake' }
    ],
    defaultItems: [
      { itemName: 'Electric Hoist with Motorized Trolley', description: 'Complete with wire rope/load chain, hook block, control panel & pendant', quantity: 1, unit: 'Nos', unitPrice: 220000 },
      { itemName: 'C-Track Festooning (15m)', description: 'Flat flexible cable, trolleys & C-rail track', quantity: 1, unit: 'Lot', unitPrice: 35000 }
    ]
  },
  'LCS Crane': {
    defaultSubject: 'Techno-Commercial Offer for Supply of Industrial Goods Lift (LCS Cage Crane)',
    specs: [
      { key: 'Equipment Type', value: 'Wall-Supported Industrial Goods Lift (Cage Type)' },
      { key: 'Rated Capacity', value: '1000 kg (Material Only — Non-Passenger)' },
      { key: 'Travel & Stops', value: '9.0 Meters (G + 2 Floors / 3 Stops)' },
      { key: 'Cage Dimensions', value: '1500 x 1500 x 2000 mm (MS Chequered Plate Floor)' },
      { key: 'Enclosure & Gates', value: 'Weldmesh Safety Enclosure with Electro-Mechanical Interlocked Gates' },
      { key: 'Safety Devices', value: 'Floor Limit Switches, Slack Rope Switch, Emergency Stop' }
    ],
    defaultItems: [
      { itemName: 'Goods Lift / LCS Cage System', description: 'Guide rails, structural mast, MS cage, hoist drive unit & floor control boxes', quantity: 1, unit: 'Set', unitPrice: 980000 },
      { itemName: 'Installation & Commissioning', description: 'Erection, safety interlock testing & trial run', quantity: 1, unit: 'Job', unitPrice: 95000 }
    ]
  }
};

export const DEFAULT_SUPPLIER_SCOPE =
  '1. Engineering design, GA drawing & fabrication as per IS standards.\n' +
  '2. Surface preparation, 2 coats red-oxide primer + 2 coats Golden Yellow / Industrial enamel paint.\n' +
  '3. Factory Acceptance Test (FAT) & supply of equipment Ex-Works.';

export const DEFAULT_CUSTOMER_SCOPE =
  '1. Civil foundation, RCC columns, gantry girders & crane runway rails (for EOT/Gantry).\n' +
  '2. Main 415V 3-Phase power supply isolator up to DSL / Control Panel.\n' +
  '3. Unloading crane, site storage, scaffolding & calibrated test weights during load testing.';

export const DEFAULT_COMMERCIAL_TERMS =
  '• Price Basis: Ex-Works our factory (Freight & Transit Insurance extra at actuals).\n' +
  '• Payment Terms: 30% Advance with PO, 60% against Proforma Invoice before dispatch, 10% on commissioning.\n' +
  '• Delivery Period: 6–8 Weeks from receipt of advance and GA drawing approval.\n' +
  '• Warranty: 12 months from commissioning or 18 months from dispatch, whichever is earlier.';

export const FALLBACK_LEADS = [
  {
    Sr: 3,
    Date: '2025-01-14',
    'Company Name': 'Kirloskar Brothers',
    Location: 'Pune',
    State: 'Maharashtra',
    'Product Type': 'Hoist',
    'Lead Owner': 'Priya Sharma',
    'Inquiry Status': 'Quotation Sent',
    'Contact Person': 'Ashok Kirloskar',
    'Expected Order Value': 285000,
    Remarks: '1T Electric Hoist'
  },
  {
    Sr: 5,
    Date: '2025-01-25',
    'Company Name': 'Thermax Ltd',
    Location: 'Pune',
    State: 'Maharashtra',
    'Product Type': 'Gantry Crane',
    'Lead Owner': 'Priya Sharma',
    'Inquiry Status': 'Inquiry',
    'Contact Person': 'V.M. Dhyani',
    'Expected Order Value': 950000,
    Remarks: 'Outdoor Gantry'
  },
  {
    Sr: 18,
    Date: '2025-08-01',
    'Company Name': 'Siemens India',
    Location: 'Pune',
    State: 'Maharashtra',
    'Product Type': 'EOT Crane',
    'Lead Owner': 'Amit Shah',
    'Inquiry Status': 'Quotation Sent',
    'Contact Person': 'Suresh Prabhu',
    'Expected Order Value': 2200000,
    Remarks: '3T 15M Span EOT'
  }
];
