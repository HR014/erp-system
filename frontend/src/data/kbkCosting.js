const data = {
  "templates": {
    "2000": {
      "source": "LCS 2T Crane",
      "span": 6,
      "runway": 6,
      "rows": [
        {
          "code": "ct-rail",
          "description": "CT Rail CSP3",
          "unit": "m",
          "rule": "doubleSpan",
          "rate": 6930,
          "source": "LCS 2T Crane!B6:D6"
        },
        {
          "code": "lt-rail",
          "description": "LT Rail CSP2",
          "unit": "m",
          "rule": "doubleRun",
          "rate": 5460,
          "source": "LCS 2T Crane!B7:D7"
        },
        {
          "code": "ct-end-cap",
          "description": "End Cap CSP2 FOR CT",
          "unit": "each",
          "rule": "fourBridges",
          "rate": 735,
          "source": "LCS 2T Crane!B8:D8"
        },
        {
          "code": "lt-end-cap",
          "description": "End Cap CSP3 FOR LT",
          "unit": "each",
          "rule": "fourBay",
          "rate": 840,
          "source": "LCS 2T Crane!B9:D9"
        },
        {
          "code": "hoist-trolley",
          "description": "Single Trolley Hoist CSP2",
          "unit": "each",
          "rule": 4,
          "rate": 7560,
          "source": "LCS 2T Crane!B10:D10"
        },
        {
          "code": "lt-bogie",
          "description": "Bogie Trolley LT CSP2",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 42645,
          "source": "LCS 2T Crane!B11:D11"
        },
        {
          "code": "remote",
          "description": "RRC",
          "unit": "each",
          "rule": "remote",
          "rate": 65000,
          "source": "LCS 2T Crane!B12:D12"
        },
        {
          "code": "hanger",
          "description": "Hanger Suspension",
          "unit": "each",
          "rule": "doubleRun",
          "rate": 3570,
          "source": "LCS 2T Crane!B13:D13"
        },
        {
          "code": "hoist",
          "description": "Hoist 2t CA2010",
          "unit": "each",
          "rule": 1,
          "rate": 210000,
          "source": "LCS 2T Crane!B14:D14"
        },
        {
          "code": "lt-rope",
          "description": "LT Safety Rope Kit",
          "unit": "each",
          "rule": "run",
          "rate": 1365,
          "source": "LCS 2T Crane!B15:D15"
        },
        {
          "code": "ct-rope",
          "description": "CT Safety Rope Kit",
          "unit": "each",
          "rule": "fourBridges",
          "rate": 945,
          "source": "LCS 2T Crane!B16:D16"
        },
        {
          "code": "hoist-rope",
          "description": "Hoist Safety Rope Kit",
          "unit": "each",
          "rule": "bridges",
          "rate": 735,
          "source": "LCS 2T Crane!B17:D17"
        },
        {
          "code": "saddle",
          "description": "DG SADDLE",
          "unit": "each",
          "rule": "bridges",
          "rate": 13650,
          "source": "LCS 2T Crane!B18:D18"
        },
        {
          "code": "bracing",
          "description": "Bracing Frame",
          "unit": "each",
          "rule": "bridges",
          "rate": 17388,
          "source": "LCS 2T Crane!B19:D19"
        },
        {
          "code": "drive",
          "description": "Motorised Friction Drive",
          "unit": "each",
          "rule": "drive",
          "rate": 640962,
          "source": "LCS 2T Crane!B20:D20"
        },
        {
          "code": "slider",
          "description": "Cable Slider",
          "unit": "each",
          "rule": "doubleRun",
          "rate": 735,
          "source": "LCS 2T Crane!B21:D21"
        },
        {
          "code": "fixed-trolley",
          "description": "Fixed Cable Trolley",
          "unit": "each",
          "rule": "bridgePlusBay",
          "rate": 1470,
          "source": "LCS 2T Crane!B22:D22"
        },
        {
          "code": "cable",
          "description": "Flat Cable 4C x 1.5 Sq.mm",
          "unit": "m",
          "rule": "flatCable",
          "rate": 300,
          "source": "LCS 2T Crane!B23:D23"
        },
        {
          "code": "collision",
          "description": "Anti Collision Trolley",
          "unit": "each",
          "rule": "collision",
          "rate": 10600,
          "source": "LCS 2T Crane!B24:D24"
        }
      ]
    },
    "1000-M": {
      "source": "LCS SG 1T Crane Motorised",
      "span": 4,
      "runway": 6,
      "rows": [
        {
          "code": "ct-rail",
          "description": "CT Rail CSP3",
          "unit": "m",
          "rule": "doubleSpan",
          "rate": 6930,
          "source": "LCS SG 1T Crane Motorised!B6:D6"
        },
        {
          "code": "lt-rail",
          "description": "LT Rail CSP2",
          "unit": "m",
          "rule": "doubleRun",
          "rate": 5460,
          "source": "LCS SG 1T Crane Motorised!B7:D7"
        },
        {
          "code": "ct-end-cap",
          "description": "End Cap CSP2 FOR CT",
          "unit": "each",
          "rule": "fourBridges",
          "rate": 735,
          "source": "LCS SG 1T Crane Motorised!B8:D8"
        },
        {
          "code": "lt-end-cap",
          "description": "End Cap CSP3 FOR LT",
          "unit": "each",
          "rule": "fourBay",
          "rate": 840,
          "source": "LCS SG 1T Crane Motorised!B9:D9"
        },
        {
          "code": "hoist-trolley",
          "description": "Single Trolley Hoist CSP2",
          "unit": "each",
          "rule": 4,
          "rate": 7560,
          "source": "LCS SG 1T Crane Motorised!B10:D10"
        },
        {
          "code": "lt-bogie",
          "description": "Bogie Trolley LT CSP2",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 42645,
          "source": "LCS SG 1T Crane Motorised!B11:D11"
        },
        {
          "code": "remote",
          "description": "RRC",
          "unit": "each",
          "rule": "remote",
          "rate": 65000,
          "source": "LCS SG 1T Crane Motorised!B12:D12"
        },
        {
          "code": "hanger",
          "description": "Hanger Suspension",
          "unit": "each",
          "rule": "doubleRun",
          "rate": 3570,
          "source": "LCS SG 1T Crane Motorised!B13:D13"
        },
        {
          "code": "hoist",
          "description": "Hoist 1T ES4 E",
          "unit": "each",
          "rule": 1,
          "rate": 151500,
          "source": "LCS SG 1T Crane Motorised!B14:D14"
        },
        {
          "code": "lt-rope",
          "description": "LT Safety Rope Kit",
          "unit": "each",
          "rule": "run",
          "rate": 1365,
          "source": "LCS SG 1T Crane Motorised!B15:D15"
        },
        {
          "code": "ct-rope",
          "description": "CT Safety Rope Kit",
          "unit": "each",
          "rule": "fourBridges",
          "rate": 945,
          "source": "LCS SG 1T Crane Motorised!B16:D16"
        },
        {
          "code": "hoist-rope",
          "description": "Hoist Safety Rope Kit",
          "unit": "each",
          "rule": "bridges",
          "rate": 735,
          "source": "LCS SG 1T Crane Motorised!B17:D17"
        },
        {
          "code": "saddle",
          "description": "DG SADDLE",
          "unit": "each",
          "rule": "bridges",
          "rate": 13650,
          "source": "LCS SG 1T Crane Motorised!B18:D18"
        },
        {
          "code": "bracing",
          "description": "Bracing Frame",
          "unit": "each",
          "rule": "bridges",
          "rate": 17388,
          "source": "LCS SG 1T Crane Motorised!B19:D19"
        },
        {
          "code": "drive",
          "description": "Motorised Friction Drive",
          "unit": "each",
          "rule": "drive",
          "rate": 640962,
          "source": "LCS SG 1T Crane Motorised!B20:D20"
        },
        {
          "code": "fixed-trolley",
          "description": "Fixed Cable Trolley",
          "unit": "each",
          "rule": "bridgePlusBay",
          "rate": 1470,
          "source": "LCS SG 1T Crane Motorised!B21:D21"
        },
        {
          "code": "cable",
          "description": "Flat Cable 4C x 1.5 Sq.mm",
          "unit": "m",
          "rule": "flatCable",
          "rate": 300,
          "source": "LCS SG 1T Crane Motorised!B22:D22"
        },
        {
          "code": "collision",
          "description": "Anti Collision Trolley",
          "unit": "each",
          "rule": "collision",
          "rate": 10600,
          "source": "LCS SG 1T Crane Motorised!B23:D23"
        }
      ]
    },
    "1000": {
      "source": "LCS 1T MANUAL",
      "span": 6,
      "runway": 13,
      "rows": [
        {
          "code": "ct-rail",
          "description": "CT Rail CSP3",
          "unit": "m",
          "rule": "span",
          "rate": 6930,
          "source": "LCS 1T MANUAL!B7:D7"
        },
        {
          "code": "lt-rail",
          "description": "LT Rail CSP2",
          "unit": "m",
          "rule": "doubleRun",
          "rate": 5460,
          "source": "LCS 1T MANUAL!B8:D8"
        },
        {
          "code": "ct-end-cap",
          "description": "End Cap CSP2 FOR CT",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 735,
          "source": "LCS 1T MANUAL!B9:D9"
        },
        {
          "code": "lt-end-cap",
          "description": "End Cap CSP3 FOR LT",
          "unit": "each",
          "rule": "fourBay",
          "rate": 840,
          "source": "LCS 1T MANUAL!B10:D10"
        },
        {
          "code": "hoist-trolley",
          "description": "Single Trolley Hoist CSP2",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 7560,
          "source": "LCS 1T MANUAL!B11:D11"
        },
        {
          "code": "lt-bogie",
          "description": "Bogie Trolley LT CSP2",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 18600,
          "source": "LCS 1T MANUAL!B12:D12"
        },
        {
          "code": "hanger",
          "description": "Hanger Suspension",
          "unit": "each",
          "rule": "doubleRun",
          "rate": 3570,
          "source": "LCS 1T MANUAL!B13:D13"
        },
        {
          "code": "hoist",
          "description": "Hoist 1t ES4 E",
          "unit": "each",
          "rule": 1,
          "rate": 142380,
          "source": "LCS 1T MANUAL!B14:D14"
        },
        {
          "code": "lt-rope",
          "description": "LT Safety Rope Kit",
          "unit": "each",
          "rule": "run",
          "rate": 1365,
          "source": "LCS 1T MANUAL!B15:D15"
        },
        {
          "code": "ct-rope",
          "description": "CT Safety Rope Kit",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 945,
          "source": "LCS 1T MANUAL!B16:D16"
        },
        {
          "code": "hoist-rope",
          "description": "Hoist Safety Rope Kit",
          "unit": "each",
          "rule": "bridges",
          "rate": 735,
          "source": "LCS 1T MANUAL!B17:D17"
        },
        {
          "code": "fixed-trolley",
          "description": "Fixed Cable Trolley",
          "unit": "each",
          "rule": "bridgePlusBay",
          "rate": 1470,
          "source": "LCS 1T MANUAL!B18:D18"
        },
        {
          "code": "slider",
          "description": "Cable Slider",
          "unit": "each",
          "rule": "bridgePlusLift",
          "rate": 700,
          "source": "LCS 1T MANUAL!B19:D19"
        },
        {
          "code": "cable",
          "description": "Flat Cable 4C x 1.5 Sq.mm",
          "unit": "m",
          "rule": "flatCable",
          "rate": 300,
          "source": "LCS 1T MANUAL!B20:D20"
        },
        {
          "code": "collision",
          "description": "Anti Collision Trolley",
          "unit": "each",
          "rule": "collision",
          "rate": 10600,
          "source": "LCS 1T MANUAL!B21:D21"
        }
      ]
    },
    "500": {
      "source": "LCS 500KG",
      "span": 6,
      "runway": 12,
      "rows": [
        {
          "code": "ct-rail",
          "description": "CT Rail CSP2",
          "unit": "m",
          "rule": "span",
          "rate": 5460,
          "source": "LCS 500KG!B6:D6"
        },
        {
          "code": "lt-rail",
          "description": "LT Rail CSP2",
          "unit": "m",
          "rule": "doubleRun",
          "rate": 5460,
          "source": "LCS 500KG!B7:D7"
        },
        {
          "code": "ct-end-cap",
          "description": "End Cap CSP2 FOR CT",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 735,
          "source": "LCS 500KG!B8:D8"
        },
        {
          "code": "lt-end-cap",
          "description": "End Cap CSP3 FOR LT",
          "unit": "each",
          "rule": "fourBay",
          "rate": 840,
          "source": "LCS 500KG!B9:D9"
        },
        {
          "code": "hoist-trolley",
          "description": "Single Trolley Hoist CSP2",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 7560,
          "source": "LCS 500KG!B10:D10"
        },
        {
          "code": "lt-bogie",
          "description": "Bogie Trolley LT CSP2",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 18600,
          "source": "LCS 500KG!B11:D11"
        },
        {
          "code": "hanger",
          "description": "Hanger Suspension",
          "unit": "each",
          "rule": "doubleRun",
          "rate": 3570,
          "source": "LCS 500KG!B12:D12"
        },
        {
          "code": "hoist",
          "description": "Hoist 500KG ES3",
          "unit": "each",
          "rule": 1,
          "rate": 109380,
          "source": "LCS 500KG!B13:D13"
        },
        {
          "code": "ct-rope",
          "description": "CT Safety Rope Kit",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 1365,
          "source": "LCS 500KG!B14:D14"
        },
        {
          "code": "lt-rope",
          "description": "LT Safety Rope Kit",
          "unit": "each",
          "rule": "run",
          "rate": 945,
          "source": "LCS 500KG!B15:D15"
        },
        {
          "code": "hoist-rope",
          "description": "Hoist Safety Rope Kit",
          "unit": "each",
          "rule": "bridges",
          "rate": 735,
          "source": "LCS 500KG!B16:D16"
        },
        {
          "code": "fixed-trolley",
          "description": "Fixed Cable Trolley",
          "unit": "each",
          "rule": "bridgePlusBay",
          "rate": 1470,
          "source": "LCS 500KG!B17:D17"
        },
        {
          "code": "slider",
          "description": "Cable Slider",
          "unit": "each",
          "rule": "runPlusSpan",
          "rate": 700,
          "source": "LCS 500KG!B18:D18"
        },
        {
          "code": "cable",
          "description": "Flat Cable 4C x 1.5 Sq.mm",
          "unit": "m",
          "rule": "flatCable",
          "rate": 300,
          "source": "LCS 500KG!B19:D19"
        },
        {
          "code": "collision",
          "description": "Anti Collision Trolley",
          "unit": "each",
          "rule": "collision",
          "rate": 10600,
          "source": "LCS 500KG!B20:D20"
        }
      ]
    },
    "250": {
      "source": "LCS 250KG",
      "span": 4,
      "runway": 6,
      "rows": [
        {
          "code": "ct-rail",
          "description": "CT Rail CSP2",
          "unit": "m",
          "rule": "span",
          "rate": 5460,
          "source": "LCS 250KG!B7:D7"
        },
        {
          "code": "lt-rail",
          "description": "LT Rail CSP1",
          "unit": "m",
          "rule": "doubleRun",
          "rate": 3465,
          "source": "LCS 250KG!B8:D8"
        },
        {
          "code": "ct-end-cap",
          "description": "End Cap CSP2 FOR CT",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 735,
          "source": "LCS 250KG!B9:D9"
        },
        {
          "code": "lt-end-cap",
          "description": "End Cap CSP1 FOR LT",
          "unit": "each",
          "rule": "fourBay",
          "rate": 840,
          "source": "LCS 250KG!B10:D10"
        },
        {
          "code": "hoist-trolley",
          "description": "Single Trolley Hoist CSP2",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 7560,
          "source": "LCS 250KG!B11:D11"
        },
        {
          "code": "lt-bogie",
          "description": "Bogie Trolley LT CSP1",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 14715,
          "source": "LCS 250KG!B12:D12"
        },
        {
          "code": "hanger",
          "description": "Hanger Suspension",
          "unit": "each",
          "rule": "doubleRun",
          "rate": 3570,
          "source": "LCS 250KG!B13:D13"
        },
        {
          "code": "hoist",
          "description": "Hoist 250KG ES2X",
          "unit": "each",
          "rule": 1,
          "rate": 101740,
          "source": "LCS 250KG!B14:D14"
        },
        {
          "code": "ct-rope",
          "description": "CT Safety Rope Kit",
          "unit": "each",
          "rule": "doubleBridges",
          "rate": 1365,
          "source": "LCS 250KG!B15:D15"
        },
        {
          "code": "lt-rope",
          "description": "LT Safety Rope Kit",
          "unit": "each",
          "rule": "run",
          "rate": 945,
          "source": "LCS 250KG!B16:D16"
        },
        {
          "code": "hoist-rope",
          "description": "Hoist Safety Rope Kit",
          "unit": "each",
          "rule": "bridges",
          "rate": 735,
          "source": "LCS 250KG!B17:D17"
        },
        {
          "code": "fixed-trolley",
          "description": "Fixed Cable Trolley",
          "unit": "each",
          "rule": "bridgePlusBay",
          "rate": 1470,
          "source": "LCS 250KG!B18:D18"
        },
        {
          "code": "slider",
          "description": "Cable Slider",
          "unit": "each",
          "rule": "runPlusSpan",
          "rate": 700,
          "source": "LCS 250KG!B19:D19"
        },
        {
          "code": "cable",
          "description": "Flat Cable 4C x 1.5 Sq.mm",
          "unit": "m",
          "rule": "flatCable",
          "rate": 300,
          "source": "LCS 250KG!B20:D20"
        },
        {
          "code": "collision",
          "description": "Anti Collision Trolley",
          "unit": "each",
          "rule": "collision",
          "rate": 10600,
          "source": "LCS 250KG!B21:D21"
        }
      ]
    }
  },
  "steel": {
    "250": {
      "source": "250KG CAPACITY",
      "span": 6.0,
      "runway": 15.0,
      "columns": 8.0,
      "cross": 24.0,
      "run": 30.0,
      "height": 6.0,
      "anchors": 48.0,
      "hardware": 50.0,
      "rates": [
        2490.0,
        1811.6514,
        905.8257,
        1398.75,
        1398.75,
        2500.0,
        193.5525,
        150.0,
        1000.0,
        0
      ],
      "paintRate": 8.0,
      "weights": [
        24.0,
        18.3924,
        9.1962,
        15.0,
        15.0,
        1.965
      ]
    },
    "500": {
      "source": "500KG CAPACITY",
      "span": 3.0,
      "runway": 10.0,
      "columns": 6.0,
      "cross": 9.0,
      "run": 20.0,
      "height": 6.0,
      "anchors": 0.0,
      "hardware": 50.0,
      "rates": [
        2490.0,
        1811.6514,
        905.8257,
        2331.25,
        1398.75,
        2500.0,
        193.5525,
        150.0,
        1000.0,
        0
      ],
      "paintRate": 10.0,
      "weights": [
        24.0,
        18.3924,
        9.1962,
        25.0,
        15.0,
        1.965
      ]
    },
    "1000": {
      "source": "1000KG CAPACITY",
      "span": 7.0,
      "runway": 60.0,
      "columns": 26.0,
      "cross": 91.0,
      "run": 120.0,
      "height": 6.0,
      "anchors": 156.0,
      "hardware": 50.0,
      "rates": [
        3631.25,
        4335.576,
        1219.38075,
        2331.25,
        2331.25,
        2500.0,
        193.5525,
        150.0,
        1000.0,
        0
      ],
      "paintRate": 10.0,
      "weights": [
        35.0,
        44.016000000000005,
        12.3795,
        25.0,
        25.0,
        1.965
      ]
    },
    "2000": {
      "source": "2000KG CAPACITY",
      "span": 5.0,
      "runway": 20.0,
      "columns": 10.0,
      "cross": 25.0,
      "run": 40.0,
      "height": 6.0,
      "anchors": 60.0,
      "hardware": 50.0,
      "rates": [
        3631.25,
        4335.576,
        1219.38075,
        2331.25,
        2331.25,
        2500.0,
        193.5525,
        150.0,
        1000.0,
        0
      ],
      "paintRate": 10.0,
      "weights": [
        35.0,
        44.016000000000005,
        12.3795,
        25.0,
        25.0,
        1.9650000000000003
      ]
    }
  }
};
const templateNames = {
  "250": "250 kg",
  "500": "500 kg",
  "1000": "1,000 kg manual",
  "1000-M": "1,000 kg motorised template",
  "2000": "2,000 kg"
};
const priceBook = "supplied-workbooks-v1";
const money = value => Math.round((value + Number.EPSILON * value) * 100) / 100;

function readNumber(input, key, min = 0, max = 1e7, integer = false) {
  const value = input[key];
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max ||
      (integer && !Number.isInteger(value))) {
    throw new RangeError(key + " must be " + (integer ? "a whole number" : "a number") +
      " between " + min + " and " + max + ".");
  }
  return value;
}

function defaults(template) {
  if (!Object.hasOwn(data.templates, template)) throw new RangeError("Select a valid LCS template.");
  const source = data.templates[template];
  const steel = data.steel[template.split("-")[0]];
  return {
    template, span: source.span, runway: source.runway, lift: 4, bridges: 1, cranesPerBay: 1,
    remote: 0, drive: template === "2000" ? 1 : 0,
    markupMode: "pct", markup: 10, discount: 0,
    steelMarkupMode: "pct", steelMarkup: 35, steelDiscount: 0,
    freight: 0, installation: 0,
    steel: { columns: steel.columns, height: steel.height, cross: steel.cross,
      run: steel.run, anchors: steel.anchors, hardware: steel.hardware }
  };
}

function calculate(input, rateOverrides = {}) {
  defaults(input.template);
  const template = data.templates[input.template];
  const span = readNumber(input, "span", 0.01);
  const runway = readNumber(input, "runway", 0.01);
  const lift = readNumber(input, "lift", 0.01);
  const bridges = readNumber(input, "bridges", 1, 10000, true);
  const bay = readNumber(input, "cranesPerBay", 1, 10000, true);
  const remote = readNumber(input, "remote", 0, 10000, true);
  const drive = readNumber(input, "drive", 0, 10000, true);
  const markupMode = input.markupMode === "fixed" ? "fixed" : "pct";
  const markup = readNumber(input, "markup", 0, markupMode === "fixed" ? 1e8 : 1000);
  const discount = readNumber(input, "discount", 0, 100);
  const steelMarkupMode = input.steelMarkupMode === "fixed" ? "fixed" : "pct";
  const steelMarkupVal = input.steelMarkup ?? 35;
  const steelMarkup = typeof steelMarkupVal === "number" && Number.isFinite(steelMarkupVal) && steelMarkupVal >= 0 ? steelMarkupVal : 0;
  const steelDiscountVal = input.steelDiscount ?? 0;
  const steelDiscount = typeof steelDiscountVal === "number" && Number.isFinite(steelDiscountVal) && steelDiscountVal >= 0 && steelDiscountVal <= 100 ? steelDiscountVal : 0;
  const freight = readNumber(input, "freight");
  const installation = readNumber(input, "installation");
  const ratios = {
    span, doubleSpan: 2 * span, run: runway, doubleRun: 2 * runway,
    bridges, doubleBridges: 2 * bridges, fourBridges: 4 * bridges,
    fourBay: 4 * bay, remote, drive, bridgePlusBay: bridges + bay,
    bridgePlusLift: bridges + lift, runPlusSpan: runway + span,
    flatCable: 1.5 * (runway + span) + 5, collision: bridges > 2 ? 2 * bridges : 0
  };
  const lcs = template.rows.map(row => {
    const {code, description, unit, source} = row;
    const quantity = typeof row.rule === "number" ? row.rule : ratios[row.rule];
    const rate = Object.hasOwn(rateOverrides, code)
      ? readNumber(rateOverrides, code, 0, 1e9) : row.rate;
    return {code, description, unit, source, quantity, rate, amount: money(quantity * rate)};
  });
  if ((remote && !lcs.some(row => row.code === "remote")) ||
      (drive && !lcs.some(row => row.code === "drive"))) {
    throw new RangeError("This template does not contain the selected remote or drive option.");
  }
  const subtotal = money(lcs.reduce((sum, row) => sum + row.amount, 0));
  const lcsMarkup = markupMode === "fixed" ? money(markup) : money(subtotal * markup / 100);
  const lcsList = money(subtotal + lcsMarkup);
  const lcsDiscount = money(lcsList * discount / 100);
  const lcsNet = money(lcsList - lcsDiscount);
  const steel = input.steel == null ? [] : calculateSteel(input.template, input.steel, rateOverrides);
  const steelSubtotal = money(steel.reduce((sum, row) => sum + row.amount, 0));
  const steelMarkupAmount = steel.length === 0 ? 0 : steelMarkupMode === "fixed" ? money(steelMarkup) : money(steelSubtotal * steelMarkup / 100);
  const steelList = money(steelSubtotal + steelMarkupAmount);
  const steelDiscountAmount = steel.length === 0 ? 0 : money(steelList * steelDiscount / 100);
  const steelNet = money(steelList - steelDiscountAmount);
  const total = money(lcsNet + steelNet + freight + installation);
  return {currency: "INR", priceBook, template: input.template, lcs, steel,
    totals: {subtotal, lcsMarkup, lcsList, lcsDiscount, lcsNet, steelSubtotal, steelMarkup: steelMarkupAmount, steelList, steelDiscount: steelDiscountAmount, steelNet, freight, installation, total}};
}

function calculateSteel(template, input, rateOverrides) {
  const profile = data.steel[template.split("-")[0]];
  const columns = readNumber(input, "columns", 1, 10000, true);
  const height = readNumber(input, "height", 0.01);
  const cross = readNumber(input, "cross", 0.01);
  const run = readNumber(input, "run", 0.01);
  const anchors = readNumber(input, "anchors", 0, 100000, true);
  const hardware = readNumber(input, "hardware", 0, 100000, true);
  const quantities = [columns * height, columns, columns * 2, cross, run,
    columns, columns * 2, hardware, anchors];
  const names = ["Support column tube", "Base plates", "Top plates", "Cross beams",
    "Runway beams", "Beam clamps", "Joining cleats", "Hardware", "Chemical anchors"];
  const sourceRows = [7,8,9,10,11,12,13,14,15];
  const lengths = [0,3,4];
  const rows = names.map((description, index) => {
    const quantity = quantities[index];
    const code = "steel-" + sourceRows[index];
    const rate = Object.hasOwn(rateOverrides, code)
      ? readNumber(rateOverrides, code, 0, 1e9) : profile.rates[index];
    return {code, description, quantity, rate,
      unit: lengths.includes(index) ? "m" : "each",
      source: profile.source + "!C" + sourceRows[index] + ":J" + sourceRows[index],
      amount: money(quantity * rate)};
  });
  const positions = [0,1,2,3,4,6];
  const paintedWeight = profile.weights.reduce((sum, weight, index) =>
    sum + weight * quantities[positions[index]], 0);
  const paintRate = Object.hasOwn(rateOverrides, "steel-paint")
    ? readNumber(rateOverrides, "steel-paint", 0, 1e9) : profile.paintRate;
  rows.push({code: "steel-paint", description: "Painting", unit: "kg",
    quantity: paintedWeight, rate: paintRate,
    source: profile.source + "!J17", amount: money(paintedWeight * paintRate)});
  return rows;
}


function standardRates(template) {
  const sample = defaults(template);
  return calculate(sample);
}

export { calculate, defaults, standardRates, templateNames };
