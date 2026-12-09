import React from 'react';

export default function EquipmentDiagram({ productType = '', capacity = '', span = '', hol = '' }) {
  const t = productType.toLowerCase();
  const isHoist = t.includes('hoist');
  const isJib = t.includes('jib');
  const isDgeot = t.includes('dgeot') || t.includes('double');
  const isGantry = t.includes('gantry');

  const dimension = (value, unit) => value === '' ? '' : Number(value) === 0 ? 'N/A' : `${value} ${unit}`;

  return (
    <div className="equip-diagram-card">
      <div className="equip-diagram-meta">
        <div className="equip-diagram-tag">ENGINEERING SCHEMATIC</div>
        <div className="equip-diagram-title">{productType}</div>
        <div className="equip-diagram-dims">
          {capacity !== '' && <span>SWL: <strong>{dimension(capacity, 'MT')}</strong></span>}
          {!isHoist && span !== '' && <span>Span / Radius: <strong>{dimension(span, 'm')}</strong></span>}
          {hol !== '' && <span>HOL: <strong>{dimension(hol, 'm')}</strong></span>}
        </div>
      </div>

      <svg width="210" height="86" viewBox="0 0 210 86" xmlns="http://www.w3.org/2000/svg">
        {isHoist ? (
          /* Wire Rope / Chain Hoist Monorail Schematic */
          <g>
            <rect x="15" y="10" width="180" height="10" rx="2" fill="#475569" />
            <rect x="75" y="20" width="60" height="24" rx="4" fill="#1e3a8a" stroke="#e11d25" strokeWidth="2" />
            <circle cx="88" cy="20" r="5" fill="#facc15" />
            <circle cx="122" cy="20" r="5" fill="#facc15" />
            <line x1="105" y1="44" x2="105" y2="66" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="3,2" />
            <path d="M99,66 C99,74 111,74 111,66" fill="none" stroke="#facc15" strokeWidth="3" />
            <text x="105" y="83" textAnchor="middle" fontSize="9" fill="#64748b" fontWeight="700">{capacity}T HOIST UNIT</text>
          </g>
        ) : isJib ? (
          /* Pillar Mounted Jib Crane Schematic */
          <g>
            <rect x="28" y="74" width="32" height="6" fill="#475569" />
            <rect x="38" y="16" width="12" height="58" fill="#1e3a8a" />
            <rect x="38" y="16" width="130" height="9" fill="#facc15" stroke="#1e3a8a" strokeWidth="1.5" />
            <rect x="125" y="25" width="24" height="14" rx="2" fill="#e11d25" />
            <line x1="137" y1="39" x2="137" y2="58" stroke="#64748b" strokeWidth="2" />
            <path d="M132,58 C132,65 142,65 142,58" fill="none" stroke="#1e3a8a" strokeWidth="2.5" />
          </g>
        ) : isGantry ? (
          /* Gantry A-Frame Crane Schematic */
          <g>
            <rect x="20" y="14" width="170" height="11" rx="2" fill="#facc15" stroke="#1e3a8a" strokeWidth="1.5" />
            <line x1="40" y1="25" x2="26" y2="76" stroke="#1e3a8a" strokeWidth="5" />
            <line x1="40" y1="25" x2="54" y2="76" stroke="#1e3a8a" strokeWidth="5" />
            <line x1="170" y1="25" x2="156" y2="76" stroke="#1e3a8a" strokeWidth="5" />
            <line x1="170" y1="25" x2="184" y2="76" stroke="#1e3a8a" strokeWidth="5" />
            <rect x="92" y="25" width="26" height="14" rx="2" fill="#e11d25" />
            <line x1="105" y1="39" x2="105" y2="58" stroke="#64748b" strokeWidth="2" />
          </g>
        ) : (
          /* SGEOT / DGEOT Bridge Crane Schematic */
          <g>
            <rect x="12" y="14" width="186" height={isDgeot ? 14 : 9} rx="2" fill="#facc15" stroke="#1e3a8a" strokeWidth="1.5" />
            {isDgeot && <line x1="12" y1="21" x2="198" y2="21" stroke="#1e3a8a" strokeWidth="1.5" />}
            <rect x="12" y="10" width="14" height="24" rx="2" fill="#1e3a8a" />
            <rect x="184" y="10" width="14" height="24" rx="2" fill="#1e3a8a" />
            <rect x="88" y={isDgeot ? 8 : 23} width="34" height="16" rx="2" fill="#e11d25" />
            <line x1="105" y1={isDgeot ? 24 : 39} x2="105" y2="62" stroke="#64748b" strokeWidth="2.5" />
            <path d="M100,62 C100,69 110,69 110,62" fill="none" stroke="#1e3a8a" strokeWidth="2.5" />
            <text x="105" y="81" textAnchor="middle" fontSize="9" fill="#64748b" fontWeight="700">
              {isDgeot ? 'DOUBLE GIRDER EOT' : 'SINGLE GIRDER EOT'}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
