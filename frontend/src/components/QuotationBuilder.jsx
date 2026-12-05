import { fitTechnicalAnnexures } from './fitTechnicalAnnexures';
import HoistExcelImport from './HoistExcelImport';
import TechnicalAnnexureImage from './TechnicalAnnexureImage';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import html2pdf from 'html2pdf.js';
import * as XLSX from 'xlsx';
import RateSheetPanel from './RateSheetPanel';
import EquipmentDiagram from './EquipmentDiagram';
import { getQuotationHoistOptions } from '../data/quotationHoists';
import { emptyRfqInputs, parseHoistCapacityTonnes, readQuotationRfq } from '../data/quotationRfq';
import { DEFAULT_RATE_SHEETS } from '../data/rateSheetDefaults';
import {
  PRODUCT_TYPES,
  CRANE_TEMPLATES,
  GANTRY_ISMB_RATES,
  RAIL_RATES,
  BUSBAR_RATES,
  calculateEotCosting,
  findMatchingQuotations,
  formatMalgudiQuoteNo,
  buildHoistSpecs,
  buildJibCraneSpecs,
  isModularCrane,
  DEFAULT_SUPPLIER_SCOPE,
  DEFAULT_CUSTOMER_SCOPE,
  DEFAULT_COMMERCIAL_TERMS,
  DEFAULT_PAYMENT_TERM,
  DEFAULT_DELIVERY_TERM,
  formatPaymentTerms,
  readPaymentTerm,
  FALLBACK_LEADS
} from '../data/craneTemplates';

const isTechnicalZero = (value) =>
  /^[-+]?0+(?:\.0+)?(?:\s*(?:%|mm|cm|m|mtr|meters?|kg|t|ton|mt|nos?\.?|kw|m\/min))?$/i.test(String(value ?? '').trim());

const technicalValue = (value) => isTechnicalZero(value) ? 'N/A' : value;

const rfqValue = (value, unit) => value === '' ? '' : technicalValue(unit ? `${value} ${unit}` : String(value));

const hubApi = `http://${window.location.hostname}:3000/api`;

const formatINR = (num) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(num) || 0);
};

const WIZARD_STEPS = [
  { num: 1, title: 'RFQ & Customer Sheet', subtitle: 'Lead & Equipment' },
  { num: 2, title: 'Technical & Costing', subtitle: 'Specs & Reference' },
  { num: 3, title: 'Commercials & STC', subtitle: 'Price, Scope & Terms' },
  { num: 4, title: 'Final Quotation', subtitle: 'Full Offer & PDF' }
];

export default function QuotationBuilder({ userSession, initialLead }) {
  const [subTab, setSubTab] = useState('builder'); // 'builder' | 'saved'
  const [step, setStep] = useState(1); // 1 | 2 | 3 | 4
  const [leads, setLeads] = useState([]);
  const [leadsSource, setLeadsSource] = useState('loading');
  const [selectedLeadIdx, setSelectedLeadIdx] = useState('');
  const [srSearchInput, setSrSearchInput] = useState('');

  // Step 1: RFQ & Customer state
  const [quoteMode, setQuoteMode] = useState('new'); // 'new' | 'revise'
  const [revNo, setRevNo] = useState(0);
  const [reviseSearch, setReviseSearch] = useState('');
  const [customQuoteNumber, setCustomQuoteNumber] = useState(() =>
    formatMalgudiQuoteNo({
      seqNo: 610,
      revNo: 0,
      customerName: 'CUSTOMER',
      productType: 'Single Girder EOT (SGEOT)',
      capacity: 5
    })
  );
  const [isQuoteNoEdited, setIsQuoteNoEdited] = useState(false);
  const [salesCompanies, setSalesCompanies] = useState([]);
  const [showCompanyPopup, setShowCompanyPopup] = useState(false);

  const [leadRef, setLeadRef] = useState('');
  const [leadOwner, setLeadOwner] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [customerLocation, setCustomerLocation] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerState, setCustomerState] = useState('Maharashtra');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [rfqDate, setRfqDate] = useState('');

  const [productType, setProductType] = useState('Single Girder EOT (SGEOT)');
  const [subject, setSubject] = useState(CRANE_TEMPLATES['Single Girder EOT (SGEOT)'].defaultSubject);
  const [specs, setSpecs] = useState(() => CRANE_TEMPLATES['Single Girder EOT (SGEOT)'].specs.map((spec) => ({ ...spec, value: '' })));
  const [additionalTechnicalSheets, setAdditionalTechnicalSheets] = useState([]);
  const [primaryTechnicalImage, setPrimaryTechnicalImage] = useState('');
  const technicalSheetSequence = useRef(0);
  const addTechnicalSheets = (sheet) => {
    const editorId = ++technicalSheetSequence.current;
    setAdditionalTechnicalSheets((previous) => [...previous, { ...sheet, editorId }]);
  };
  const [hoistSheetMake, setHoistSheetMake] = useState('');
  const [hoistSheetType, setHoistSheetType] = useState('');
  const [hoistCapacitySearch, setHoistCapacitySearch] = useState('');
  const [includeHoistPrice, setIncludeHoistPrice] = useState(false);
  const [items, setItems] = useState([]);

  // Step 2: Engineering Costing Calculator State (SGEOT & DGEOT)
  const [calcCap, setCalcCap] = useState('');
  const [calcSpan, setCalcSpan] = useState('');
  const [calcHol, setCalcHol] = useState('');
  const [calcBay, setCalcBay] = useState('');
  const [calcQty, setCalcQty] = useState('');
  const [calcHoistMake, setCalcHoistMake] = useState('');
  const [calcFlangeWidth, setCalcFlangeWidth] = useState('');
  const [calcGantry, setCalcGantry] = useState('ISMB 350');
  const [calcRail, setCalcRail] = useState('50x40 Square Bar');
  const [calcBusbar, setCalcBusbar] = useState('Silver Line (125A GI Shrouded)');
  const [calcIncludeGantry, setCalcIncludeGantry] = useState(false);
  const [calcIncludeRailBusbar, setCalcIncludeRailBusbar] = useState(true);
  const [calcLoadCell, setCalcLoadCell] = useState(false);
  const [calcRrc, setCalcRrc] = useState(false);
  const [calcAntiCollision, setCalcAntiCollision] = useState(false);
  const [calcProfitPct, setCalcProfitPct] = useState(30);

  // Step 3: Commercials & Terms
  const [validityDays, setValidityDays] = useState(30);
  const [packingForwarding, setPackingForwarding] = useState(0);
  const [gstRate, setGstRate] = useState(18);
  const [gstType, setGstType] = useState('CGST+SGST');
  const [paymentTerm, setPaymentTerm] = useState(DEFAULT_PAYMENT_TERM);
  const [deliveryTerm, setDeliveryTerm] = useState(DEFAULT_DELIVERY_TERM);
  const [preparedBy, setPreparedBy] = useState(userSession?.name || 'Aditya Sharma');
  const [techApprovedBy, setTechApprovedBy] = useState('MBK');
  const [quoteApprovedBy, setQuoteApprovedBy] = useState('MALLESH B K');
  const [supplierScope, setSupplierScope] = useState(DEFAULT_SUPPLIER_SCOPE);
  const [customerScope, setCustomerScope] = useState(DEFAULT_CUSTOMER_SCOPE);
  const [commercialTerms, setCommercialTerms] = useState(DEFAULT_COMMERCIAL_TERMS);

  // Saved & Preview state
  const [savedQuotes, setSavedQuotes] = useState([]);
  const [deletingQuote, setDeletingQuote] = useState(null);
  const [savedQuoteRecord, setSavedQuoteRecord] = useState(null);
  const [includeIntroPage, setIncludeIntroPage] = useState(true);
  const [includeProductGalleryPage, setIncludeProductGalleryPage] = useState(true);
  const [galleryImageUrl, setGalleryImageUrl] = useState('/malgudi-products-collage.jpg');
  const [galleryCaption, setGalleryCaption] = useState(
    'Our Manufacturing Portfolio — EOT Cranes (Single & Double Girder), Goliath / Gantry Cranes, Jib Cranes, Electric Wire Rope & Chain Hoists, Monorail / KBK Systems & Manipulators'
  );
  const [productImageUrl, setProductImageUrl] = useState('');
  const [commercialScreenshotUrl, setCommercialScreenshotUrl] = useState('');
  const [showDiagramInOffer, setShowDiagramInOffer] = useState(false);
  const [priceMode, setPriceMode] = useState('single'); // 'single' | 'multi'
  const [areaSections, setAreaSections] = useState([
    {
      areaName: 'Bay / Area 1',
      rows: [
        {
          description: 'Design, manufacturing and supply of EOT Crane / Hoist',
          qty: 1,
          span: '6.5m',
          liftHeight: '6m',
          bayLength: '13.00',
          unitPrice: 450000
        },
        {
          description: 'Installation & Commissioning (I&C)',
          qty: 1,
          span: '',
          liftHeight: '',
          bayLength: '',
          unitPrice: 45000
        }
      ]
    }
  ]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [mailTo, setMailTo] = useState('');
  const [mailCc, setMailCc] = useState('ravikumar@malgudicranes.com, mallesh@malgudicranes.com');
  const [mailBcc, setMailBcc] = useState('sales@malgudicranes.com');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');
  const [isPreparingEmail, setIsPreparingEmail] = useState(false);
  const printSheetRef = useRef(null);
  useEffect(() => {
    const prepare = () => {
      if (printSheetRef.current) fitTechnicalAnnexures(printSheetRef.current);
    };
    window.addEventListener('beforeprint', prepare);
    return () => window.removeEventListener('beforeprint', prepare);
  }, []);
  const [showRatePanel, setShowRatePanel] = useState(true);
  const [rateSheets, setRateSheets] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('erp_rate_sheets') || 'null');
      return cached ? { ...DEFAULT_RATE_SHEETS, ...cached } : DEFAULT_RATE_SHEETS;
    } catch {
      return DEFAULT_RATE_SHEETS;
    }
  });
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchHubLeads();
    fetchSalesCompanies();
    fetchSavedQuotes();
    fetchRateSheets();
  }, [userSession.companyId]);

  const sharedLeadQuotes = useMemo(() => {
    const out = [];
    leads.forEach((ld) => {
      if (String(ld['Inquiry Status'] || '').trim().toUpperCase() === 'QUOTATION REQ.') return;
      const qNo = String(
        ld['Quotation No'] || ld['QUOTATION NO'] || ld['Quote No'] || ld['Quotation_No'] || ld['QuotationNo'] || ''
      ).trim();
      if (qNo && qNo !== '-' && qNo.toLowerCase() !== 'na') {
        out.push({
          id: `hub-${qNo}`,
          quoteNumber: qNo,
          customerName: ld['Company Name'] || ld['Company'] || '',
          contactPerson: ld['Contact Person'] || '',
          customerLocation: ld['Location'] || '',
          customerAddress: ld['Company Address'] || ld['Address'] || '',
          customerState: ld['State'] || ld['States'] || 'Maharashtra',
          customerPhone: ld['Phone'] || '',
          customerEmail: ld['Email'] || '',
          productType: ld['Product Type'] || '',
          subject: `Offer for supply of ${ld['Product Type'] || 'Equipment'}`,
          leadRef: `LEAD-${ld['Sr'] || ld['Sr No'] || ld['SR NO'] || ''}`,
          source: 'BI Hub Shared'
        });
      }
    });
    return out;
  }, [leads]);

  const lastSharedQuote = useMemo(() => {
    const all = [...savedQuotes.filter((quote) => quote.status === 'SENT'), ...sharedLeadQuotes];
    let best = null;
    let bestNum = -1;
    all.forEach((q) => {
      const m = String(q.quoteNumber || '').match(/^(\d+)/);
      const n = m ? Number(m[1]) : 0;
      if (n >= bestNum && n < 100000) {
        bestNum = n;
        best = q;
      }
    });
    return best;
  }, [savedQuotes, sharedLeadQuotes]);

  const nextSeqNo = useMemo(() => {
    let maxSeq = 609;
    [...savedQuotes, ...sharedLeadQuotes].forEach((q) => {
      const m = String(q.quoteNumber || '').match(/^(\d+)/);
      if (m) {
        const n = Number(m[1]);
        if (n >= maxSeq && n < 100000) maxSeq = n;
      }
    });
    return maxSeq + 1;
  }, [savedQuotes, sharedLeadQuotes]);

  // Keep Validity, Delivery Terms & Payment Terms synced into 10-point ANNEXURE-STC text
  useEffect(() => {
    setCommercialTerms((prev) => {
      const lines = String(prev || '').split('\n');
      const replaceLine = (matcher, nextLine) => {
        const idx = lines.findIndex((l) => matcher.test(l));
        if (idx !== -1) lines[idx] = nextLine;
      };
      replaceLine(/validity:/i, `1. Validity: The offer is valid for ${validityDays} days from the date of receipt.`);
      replaceLine(/delivery terms:/i, `2. Delivery terms: ${deliveryTerm}`);
      return formatPaymentTerms(lines.join('\n'), paymentTerm);
    });
  }, [validityDays, deliveryTerm, paymentTerm]);

  const restoreCommercialTerms = (terms) => {
    const source = terms || DEFAULT_COMMERCIAL_TERMS;
    const delivery = source.match(/^[\t ]*(?:\d+[.)][\t ]*)?Delivery terms:[\t ]*([^\r\n]*)/im)?.[1]?.trim();
    setDeliveryTerm(delivery || DEFAULT_DELIVERY_TERM);
    setPaymentTerm(readPaymentTerm(source) || DEFAULT_PAYMENT_TERM);
    setCommercialTerms(formatPaymentTerms(source));
  };

  const readImageFile = (file, setter) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleImagePaste = (e, setter) => {
    const itemsList = e.clipboardData?.items || [];
    for (let i = 0; i < itemsList.length; i += 1) {
      if (itemsList[i].type.startsWith('image/')) {
        const file = itemsList[i].getAsFile();
        readImageFile(file, setter);
        e.preventDefault();
        break;
      }
    }
  };

  useEffect(() => {
    if (isQuoteNoEdited) return;
    if (quoteMode === 'new') {
      const todayIso = new Date().toISOString().slice(0, 10);
      setCustomQuoteNumber(
        formatMalgudiQuoteNo({
          seqNo: nextSeqNo,
          revNo: 0,
          customerName,
          productType,
          capacity: calcCap,
          dateStr: todayIso
        })
      );
    }
  }, [quoteMode, nextSeqNo, customerName, productType, calcCap, isQuoteNoEdited]);

  useEffect(() => {
    if (initialLead && initialLead.customerName) {
      applyLeadData({
        Sr: initialLead.leadRef || 'HUB',
        'Company Name': initialLead.customerName,
        'Contact Person': initialLead.contactPerson || '',
        Location: initialLead.location || '',
        State: initialLead.state || '',
        'Product Type': initialLead.productType || 'Single Girder EOT (SGEOT)',
        Remarks: initialLead.remarks || '',
        'Expected Order Value': initialLead.expectedValue || 0
      });
    }
  }, [initialLead]);

  const fetchRateSheets = async () => {
    try {
      const res = await fetch('http://localhost:8080/api/rates');
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && list.length > 0) {
          const merged = { ...DEFAULT_RATE_SHEETS };
          list.forEach((item) => {
            try {
              merged[item.moduleKey] = JSON.parse(item.ratesJson);
            } catch {}
          });
          setRateSheets(merged);
          localStorage.setItem('erp_rate_sheets', JSON.stringify(merged));
        }
      }
    } catch {}
  };

  const handleUpdateRateSheet = (moduleKey, updatedSheet) => {
    setRateSheets((prev) => ({ ...prev, [moduleKey]: updatedSheet }));
  };

  const handleApplyNonEotSheet = (moduleKey, sheet) => {
    const newItems = sheet.rows.map((r) => ({
      itemName: r.name,
      description: `Calculated from ${sheet.title} (${r.unit})`,
      quantity: 1,
      unit: r.unit.replace('₹/', '').toUpperCase(),
      unitPrice: Number(r.rate) || 0
    }));
    setItems(newItems);
    setStatusMessage({
      type: 'info',
      text: `Applied ${sheet.title} rates (Inflation: ${sheet.inflationPct || 0}%) to Price Schedule.`
    });
  };

  const fetchSalesCompanies = async () => {
    try {
      const res = await fetch(`${hubApi}/sales`);
      if (res.ok) {
        const json = await res.json();
        const rows = Array.isArray(json) ? json : json.data || [];
        setSalesCompanies(rows);
      }
    } catch {}
  };

  const fetchHubLeads = async () => {
    try {
      const res = await fetch(`${hubApi}/leads?limit=5000`);
      if (res.ok) {
        const json = await res.json();
        if (json.data && json.data.length > 0) {
          setLeads(json.data);
          setLeadsSource('live');
          return;
        }
      }
      throw new Error('BI Hub offline');
    } catch {
      setLeads(FALLBACK_LEADS);
      setLeadsSource('fallback');
    }
  };

  const getLeadSr = (lead) => {
    return String(
      lead['Sr'] ?? lead['Sr No'] ?? lead['SR NO'] ?? lead['Sr no'] ?? lead['Sr. No.'] ?? lead['sr'] ?? ''
    ).trim();
  };

  const handleFetchBySrNo = () => {
    const query = srSearchInput.trim();
    if (!query) {
      setStatusMessage({ type: 'danger', text: 'Please enter an SR No. (e.g. 2928) to fetch from Malgudi BI Hub.' });
      return;
    }

    // First look for exact SR No match
    let idx = leads.findIndex((l) => getLeadSr(l).toLowerCase() === query.toLowerCase());
    // Fallback: search by company name if not a matching SR No
    if (idx === -1) {
      idx = leads.findIndex((l) =>
        String(l['Company Name'] || l['Company'] || '').toLowerCase().includes(query.toLowerCase())
      );
    }

    if (idx !== -1) {
      setSelectedLeadIdx(String(idx));
      applyLeadData(leads[idx]);
      setStatusMessage({
        type: 'info',
        text: `✅ Fetched RFQ #${getLeadSr(leads[idx]) || query} — ${leads[idx]['Company Name'] || leads[idx]['Company']} (${leads[idx]['Product Type']})`
      });
    } else {
      setStatusMessage({
        type: 'danger',
        text: `No lead found with SR No. "${query}" in Malgudi BI Hub (${leads.length} leads loaded).`
      });
    }
  };

  const fetchSavedQuotes = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/quotations?companyId=${userSession.companyId}`);
      if (res.ok) {
        const data = await res.json();
        setSavedQuotes(data);
        return;
      }
    } catch {
      const local = JSON.parse(localStorage.getItem(`erp_quotes_${userSession.companyId}`) || '[]');
      setSavedQuotes(local);
    }
  };

  const deleteSavedQuote = async (quote) => {
    if (deletingQuote || quote.id == null) return;
    const label = `${quote.quoteNumber} (${quote.status}, ${quote.customerName}, ${quote.quoteDate})`;
    if (!window.confirm(`Permanently delete quotation ${label}?`)) return;

    setDeletingQuote(quote.id);
    const storageKey = `erp_quotes_${userSession.companyId}`;
    // Older offline saves used a timestamp as their record ID.
    const isLocal = quote.savedLocally === true || Number(quote.id) >= 1_000_000_000_000;
    try {
      if (!isLocal) {
        const url = `http://localhost:8080/api/quotations/${encodeURIComponent(quote.id)}?companyId=${encodeURIComponent(userSession.companyId)}`;
        const response = await fetch(url, { method: 'DELETE' });
        if (!response.ok) throw new Error('Quotation delete failed');
      }

      try {
        const cached = JSON.parse(localStorage.getItem(storageKey) || '[]');
        const remaining = cached.filter((record) => record.id !== quote.id);
        if (remaining.length !== cached.length) localStorage.setItem(storageKey, JSON.stringify(remaining));
      } catch (error) {
        if (isLocal) throw error;
        setStatusMessage({ type: 'danger', text: 'Quotation deleted from the database, but the offline copy could not be cleared.' });
        setSavedQuotes((quotes) => quotes.filter((record) => record.id !== quote.id));
        return;
      }
      setSavedQuotes((quotes) => quotes.filter((record) => record.id !== quote.id));
      setSavedQuoteRecord((record) => record?.id === quote.id ? null : record);
      setStatusMessage({ type: 'info', text: `Quotation ${quote.quoteNumber} deleted.` });
    } catch {
      setStatusMessage({ type: 'danger', text: isLocal
        ? 'Could not delete this quotation from browser storage.'
        : 'Could not delete this quotation. Check the ERP backend connection and try again.' });
    } finally {
      setDeletingQuote(null);
    }
  };

  const detectGstType = (stateName) => {
    const s = (stateName || '').toLowerCase();
    if (s.includes('maharashtra') || s.includes('pune')) return 'CGST+SGST';
    return 'IGST';
  };

  const matchProductType = (raw) => {
    const t = (raw || '').toLowerCase();
    if (t.includes('kbk') || /\blcs\b/.test(t) || t.includes('light crane system')) return 'KBK / LCS Crane';
    if (/\bgoods\s+lift\b/.test(t)) return 'Goods Lift';
    if (t.includes('dgeot') || t.includes('double')) return 'Double Girder EOT (DGEOT)';
    if (t.includes('eot') || t.includes('sgeot')) return 'Single Girder EOT (SGEOT)';
    if (t.includes('jib')) return 'Jib Crane';
    if (t.includes('gantry') || t.includes('goliath')) return 'Gantry / Goliath Crane';
    if (t.includes('underslung') || t.includes('uc')) return 'Underslung Crane';
    if (t.includes('chain')) return 'Electric Chain Hoist (D / E / TEJ)';
    if (t.includes('hoist')) return 'Electric Wire Rope Hoist';
    if (/\blift\b/.test(t)) return 'Goods Lift';
    return 'Single Girder EOT (SGEOT)';
  };

  const rfqInputs = {
    cap: calcCap, span: calcSpan, hol: calcHol, bay: calcBay, qty: calcQty,
    hoistMake: calcHoistMake, flangeWidth: calcFlangeWidth
  };

  const setRfqInputs = ({ cap, span, hol, bay, qty, hoistMake, flangeWidth }) => {
    setCalcCap(cap);
    setCalcSpan(span);
    setCalcHol(hol);
    setCalcBay(bay);
    setCalcQty(qty);
    setCalcHoistMake(hoistMake);
    setCalcFlangeWidth(flangeWidth);
  };

  const syncProductSpecsAndItems = ({
    type = productType,
    cap = calcCap,
    span = calcSpan,
    hol = calcHol,
    bay = calcBay,
    qty = calcQty,
    hoistMake = calcHoistMake,
    flangeWidth = calcFlangeWidth,
    reset = false,
    calculatePrice = false,
    rotation = '',
    specValues = {}
  }) => {
    const isEot = /DGEOT|SGEOT/.test(type);
    const isHoist = /Wire Rope Hoist|Chain Hoist/.test(type);
    const make = { Carlstahl: 'Carl Stahl Craftsman', Malgudi: 'Malgudi Make' }[hoistMake] || hoistMake;
    const combine = (values) => values.filter(([, value]) => value !== '').map(([label, value]) => `${label}: ${value}`).join(' | ');
    const productSpecs = type === 'Jib Crane' ? buildJibCraneSpecs({ rotation: /^motor/i.test(rotation) ? 'Motorized' : 'Manual' })
      : isHoist ? buildHoistSpecs({ isChainHoist: type.includes('Chain Hoist') })
      : (CRANE_TEMPLATES[type] || CRANE_TEMPLATES['Single Girder EOT (SGEOT)']).specs;
    const template = productSpecs.some((spec) => spec.key === 'Qty')
      ? productSpecs : [...productSpecs, { key: 'Qty', value: '' }];
    const updates = {};
    const asCapacity = rfqValue(cap, 'Ton');
    if (reset || cap !== calcCap) {
      for (const key of ['Crane Capacity (SWL)', 'Safe Working Load (SWL)', 'Load Capacity (SWL)', 'Rated Capacity']) updates[key] = asCapacity;
      if (isEot) updates['Crane Type'] = asCapacity ? `${type} | SWL: ${asCapacity}` : '';
    }
    if (reset || span !== calcSpan) {
      for (const key of ['Span / Arm Length', 'Span / Width', 'Span + Cantilever', 'Span / Outreach Radius', 'Span']) updates[key] = rfqValue(span, 'm');
    }
    if (reset || hol !== calcHol) {
      for (const key of ['Lifting Height', 'Height of Lift (HOL)', 'Height of Clear Lift', 'Height', 'Travel & Stops']) updates[key] = rfqValue(hol, 'm');
    }
    if (isEot && (reset || span !== calcSpan || hol !== calcHol)) {
      updates['Span / Height of Lift'] = combine([['Span', rfqValue(span, 'm')], ['HOL', rfqValue(hol, 'm')]]);
    }
    if (reset || bay !== calcBay) {
      updates['Bay Length'] = rfqValue(bay, 'm');
      if (isEot) updates['Bay Length / Location'] = combine([['Bay', rfqValue(bay, 'm')], ['Location', specValues.Location || '']]);
    }
    if (reset || qty !== calcQty) updates.Qty = rfqValue(qty);
    if (reset || hoistMake !== calcHoistMake) {
      updates['Hoist Make'] = make;
      if (isHoist) updates.Make = make;
    }
    if (isHoist && (reset || flangeWidth !== calcFlangeWidth)) updates['Flange Width (Beam)'] = flangeWidth;

    if (reset) {
      const fromRfq = Object.entries(specValues).filter(([, value]) => value !== '');
      setSpecs([
        ...template.map((spec) => ({ ...spec, value: technicalValue(specValues[spec.key] || updates[spec.key] || '') })),
        ...fromRfq.filter(([key]) => !template.some((spec) => spec.key === key))
          .map(([key, value]) => ({ key, value: technicalValue(value) }))
      ]);
      setItems([]);
    } else {
      setSpecs((previous) => previous.map((spec) =>
        Object.hasOwn(updates, spec.key) ? { ...spec, value: updates[spec.key] } : spec));
    }

    if (!calculatePrice || !isEot || ![cap, span, hol, qty].every((value) => Number(value) > 0)
      || !['Carlstahl', 'Malgudi'].includes(hoistMake)) return null;
    const result = calculateEotCosting({
      isDoubleGirder: type.includes('DGEOT'),
      capacity: cap, span, hol, bayLength: bay, qty, hoistMake,
      gantrySection: calcGantry, railSection: calcRail, busbarMake: calcBusbar,
      includeGantry: calcIncludeGantry, includeRailBusbar: calcIncludeRailBusbar,
      includeLoadCell: calcLoadCell, includeRrc: calcRrc, includeAntiCollision: calcAntiCollision,
      profitMarginPct: calcProfitPct, customSheet: rateSheets.EOT_SHARED
    });
    setItems(result.lineItems);
    return result;
  };

  const handleProductChange = (newType) => {
    if (newType === productType) return;
    setProductType(newType);
    setSubject(CRANE_TEMPLATES[newType].defaultSubject);
    setCalcAntiCollision(newType.includes('DGEOT'));
    const linkedRfq = selectedLeadIdx === '' ? null : leads[Number(selectedLeadIdx)];
    const rfqMatchesProduct = linkedRfq && matchProductType(linkedRfq['Product Type']) === newType;
    const rfq = rfqMatchesProduct ? readQuotationRfq(linkedRfq) : null;
    const inputs = rfq?.inputs ?? emptyRfqInputs();
    setRfqInputs(inputs);
    syncProductSpecsAndItems({ ...inputs, type: newType, reset: true, rotation: rfq?.rotation, specValues: rfq?.specValues });
  };

  const updateRfqValue = (key, raw, numeric = true) => {
    const value = numeric && raw !== '' ? Number(raw) : raw;
    setRfqInputs({ ...rfqInputs, [key]: value });
    syncProductSpecsAndItems({ [key]: value });
  };

  const handleRunCostingCalculator = () => {
    const isDG = productType.includes('DGEOT');
    const result = syncProductSpecsAndItems({
      type: productType,
      cap: calcCap,
      span: calcSpan,
      hol: calcHol,
      bay: calcBay,
      qty: calcQty,
      hoistMake: calcHoistMake,
      calculatePrice: true
    });
    if (result) {
      setSubject(`Offer for supply of ${isDG ? 'DG' : 'SG'} EOT Crane of ${calcCap}T Capacity`);
      setStatusMessage({
        type: 'info',
        text: `Calculated ${isDG ? 'DGEOT' : 'SGEOT'} (${calcCap}T x ${calcSpan}m): Unit Crane Price ${formatINR(result.craneUnitSellingPrice)} | Est. Weight ${result.craneWeightTon}T | Wheel Load ${result.wheelLoadTon}T`
      });
    } else if (isEotSelected) {
      setStatusMessage({ type: 'info', text: 'Enter capacity, span, height of lift, quantity and hoist make to calculate a price.' });
    } else {
      setSubject(`Offer for supply of ${productType} of ${rfqValue(calcCap, 'T')} Capacity`);
      setStatusMessage({
        type: 'info',
        text: `Updated ${productType} (${calcCap}T, ${calcHol}m HOL) technical specifications & price schedule.`
      });
    }
  };

  const syncLeadTrackerStatus = async (nextStatus, quoteNo) => {
    const sr = String(leadRef || '').replace(/^LEAD-/i, '').trim();
    const ref = /^[0-9]+$/.test(sr) ? sr : '';
    const linkedLead = leadsSource === 'live' ? leads.find((lead) =>
      ref ? getLeadSr(lead) === ref : String(lead['Quotation No'] || '').trim() === quoteNo
    ) : null;
    const currentStatus = String(linkedLead?.['Inquiry Status'] || '').trim().toUpperCase();
    const advancedStatus = /\b(?:WON|WIN|LOST|LOSS|CLOSED|PO RECEIVED)\b/.test(currentStatus);
    if (advancedStatus || (nextStatus === 'QUOTATION REQ.' && currentStatus === 'QUOTATION SHARED')) return true;

    const statusFields = { 'Inquiry Status': nextStatus, 'Quotation No': quoteNo };
    const leadId = linkedLead?.id || ref;
    const url = leadId
      ? `${hubApi}/leads/${encodeURIComponent(leadId)}?year=${encodeURIComponent(linkedLead?.FY || 'all')}`
      : `${hubApi}/leads`;
    const body = leadId ? statusFields : {
      ...statusFields,
      'Company Name': customerName.trim(),
      'Contact Person': contactPerson,
      Location: customerLocation,
      State: customerState,
      Phone: customerPhone,
      Email: customerEmail,
      'Product Type': productType,
      'Capacity / Specs': `SWL: ${rfqValue(calcCap, 'T')} | HOL: ${rfqValue(calcHol, 'm')}`,
      'Lead Owner': leadOwner || 'SALES TEAM',
      'Expected Order Value': grandTotal
    };

    try {
      const response = await fetch(url, {
        method: leadId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!response.ok) return false;
      const { lead } = await response.json();
      if (!lead) return false;
      if (lead.Sr) setLeadRef(`LEAD-${lead.Sr}`);
      setLeads((previous) => previous.some((entry) => entry.id === lead.id)
        ? previous.map((entry) => entry.id === lead.id ? lead : entry)
        : [lead, ...previous]);
      return true;
    } catch {
      return false;
    }
  };

  const applyLeadData = (lead) => {
    const srVal = getLeadSr(lead) || 'HUB';
    setLeadRef(`LEAD-${srVal}`);
    setLeadOwner(String(lead['Lead Owner'] || lead['Owner'] || lead['Sales Person'] || '').trim());
    const compName = lead['Company Name'] || lead['Company'] || '';
    setCustomerName(compName);
    setContactPerson(lead['Contact Person'] || '');
    setCustomerLocation(lead['Location'] || '');
    setCustomerAddress(lead['Company Address'] || lead['Address'] || '');
    const st = lead['State'] || lead['States'] || lead['Others'] || 'Maharashtra';
    setCustomerState(st);
    setCustomerEmail(lead['Email'] || '');
    setCustomerPhone(lead['Phone'] || '');
    setRfqDate(lead['Date'] ? String(lead['Date']).slice(0, 10) : '');
    setGstType(detectGstType(st));

    const matchedProduct = matchProductType(lead['Product Type']);
    const tpl = CRANE_TEMPLATES[matchedProduct];
    setProductType(matchedProduct);

    setHoistCapacitySearch('');
    const { inputs, rotation, specValues } = readQuotationRfq(lead);
    setRfqInputs(inputs);
    setAdditionalTechnicalSheets([]);
    setPrimaryTechnicalImage('');
    setShowDiagramInOffer(false);
    setCalcAntiCollision(matchedProduct.includes('DGEOT'));
    setSubject(tpl.defaultSubject);
    syncProductSpecsAndItems({ ...inputs, type: matchedProduct, reset: true, rotation, specValues });
  };

  const handleSelectLead = (idxStr) => {
    setSelectedLeadIdx(idxStr);
    if (idxStr === '') {
      const inputs = emptyRfqInputs();
      setLeadRef('');
      setRfqInputs(inputs);
      syncProductSpecsAndItems({ ...inputs, reset: true });
      return;
    }
    const lead = leads[Number(idxStr)];
    if (lead) {
      applyLeadData(lead);
      setStatusMessage({
        type: 'info',
        text: `Loaded RFQ lead "${lead['Company Name']}" from Malgudi BI Hub.`
      });
    }
  };

  const handleSpecChange = (idx, field, value) => {
    const updated = [...specs];
    updated[idx] = { ...updated[idx], [field]: value };
    setSpecs(updated);
  };

  const addSpecRow = () => setSpecs([...specs, { key: 'Additional Spec', value: '' }]);
  const removeSpecRow = (idx) => setSpecs(specs.filter((_, i) => i !== idx));

  const handleItemChange = (idx, field, value) => {
    const updated = [...items];
    updated[idx] = {
      ...updated[idx],
      [field]: field === 'quantity' || field === 'unitPrice' ? Number(value) : value
    };
    setItems(updated);
  };

  const addItemRow = () =>
    setItems([
      ...items,
      { itemName: 'Optional Accessory', description: '', quantity: 1, unit: 'NOS', unitPrice: 0 }
    ]);
  const removeItemRow = (idx) => setItems(items.filter((_, i) => i !== idx));

  const addAreaSection = () =>
    setAreaSections([
      ...areaSections,
      {
        areaName: `Bay / Area ${areaSections.length + 1}`,
        rows: [
          {
            description: 'Design, manufacturing and supply of Equipment',
            qty: 1,
            span: '',
            liftHeight: '',
            bayLength: '',
            unitPrice: 0
          }
        ]
      }
    ]);

  const removeAreaSection = (areaIdx) =>
    setAreaSections(areaSections.filter((_, i) => i !== areaIdx));

  const updateAreaName = (areaIdx, name) => {
    const next = [...areaSections];
    next[areaIdx] = { ...next[areaIdx], areaName: name };
    setAreaSections(next);
  };

  const addAreaRow = (areaIdx) => {
    const next = [...areaSections];
    next[areaIdx] = {
      ...next[areaIdx],
      rows: [
        ...next[areaIdx].rows,
        { description: '', qty: 1, span: '', liftHeight: '', bayLength: '', unitPrice: 0 }
      ]
    };
    setAreaSections(next);
  };

  const updateAreaRow = (areaIdx, rowIdx, field, val) => {
    const next = [...areaSections];
    const rows = [...next[areaIdx].rows];
    rows[rowIdx] = {
      ...rows[rowIdx],
      [field]: field === 'qty' || field === 'unitPrice' ? Number(val) : val
    };
    next[areaIdx] = { ...next[areaIdx], rows };
    setAreaSections(next);
  };

  const removeAreaRow = (areaIdx, rowIdx) => {
    const next = [...areaSections];
    next[areaIdx] = {
      ...next[areaIdx],
      rows: next[areaIdx].rows.filter((_, i) => i !== rowIdx)
    };
    setAreaSections(next);
  };

  const handleCommercialExcelUpload = async (file) => {
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

      const cleanNum = (v) => {
        if (typeof v === 'number') return v;
        const s = String(v || '').replace(/[₹,\s]/g, '');
        const n = parseFloat(s);
        return isNaN(n) ? 0 : n;
      };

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
        const hasDescCol = row.some((c) => /option|description|item|particular/i.test(c));
        const hasPriceCol = row.some((c) => /unit\s*price|rate|total\s*price|amount/i.test(c));
        if (hasDescCol && hasPriceCol) {
          colMap = {
            sl: row.findIndex((c) => /^sl|sr/i.test(c)),
            desc: row.findIndex((c) => /option|description|item|particular/i.test(c)),
            qty: row.findIndex((c) => /qty|quantity/i.test(c)),
            span: row.findIndex((c) => /span/i.test(c)),
            lift: row.findIndex((c) => /lift|hol|height/i.test(c)),
            bay: row.findIndex((c) => /bay/i.test(c)),
            rate: row.findIndex((c) => /unit\s*price|rate/i.test(c)),
            total: row.findIndex((c) => /total/i.test(c))
          };
          const areaTitle = lastTitleCandidate || `Bay / Area ${parsedSections.length + 1}`;
          currentSection = { areaName: areaTitle, rows: [] };
          parsedSections.push(currentSection);
          lastTitleCandidate = '';
          continue;
        }

        if (/project\s*cost|grand\s*total|sub\s*total/i.test(joined)) {
          currentSection = null;
          lastTitleCandidate = '';
          continue;
        }

        // Single-cell or short banner row before a header = Area Name
        if (!currentSection && nonEmpty.length <= 2 && !/^\d+$/.test(nonEmpty[0])) {
          lastTitleCandidate = nonEmpty.join(' ');
          continue;
        }

        if (currentSection && colMap) {
          const desc = colMap.desc >= 0 ? row[colMap.desc] : '';
          const qty = colMap.qty >= 0 ? (cleanNum(row[colMap.qty]) || 1) : 1;
          const unitPrice = colMap.rate >= 0 ? cleanNum(row[colMap.rate]) : 0;
          const totalVal = colMap.total >= 0 ? cleanNum(row[colMap.total]) : 0;
          if (desc && (unitPrice > 0 || totalVal > 0 || qty > 0)) {
            const finalRate = unitPrice > 0 ? unitPrice : (qty > 0 ? Math.round(totalVal / qty) : totalVal);
            currentSection.rows.push({
              description: desc,
              qty,
              span: colMap.span >= 0 ? row[colMap.span] : '',
              liftHeight: colMap.lift >= 0 ? row[colMap.lift] : '',
              bayLength: colMap.bay >= 0 ? row[colMap.bay] : '',
              unitPrice: finalRate
            });
          }
        }
      }

      const validSections = parsedSections.filter((s) => s.rows.length > 0);
      if (validSections.length > 0) {
        setPriceMode('multi');
        setAreaSections(validSections);
        const totalRows = validSections.reduce((s, sec) => s + sec.rows.length, 0);
        setStatusMessage({
          type: 'info',
          text: `✅ Imported ${validSections.length} Area/Bay section(s) with ${totalRows} line items from "${file.name}".`
        });
      } else {
        setStatusMessage({
          type: 'danger',
          text: `Could not detect a commercial table in "${file.name}". Ensure columns include Description/Option and Unit Price/Rate.`
        });
      }
    } catch (err) {
      setStatusMessage({ type: 'danger', text: `Excel import error: ${err.message}` });
    }
  };

  const effectiveItems =
    priceMode === 'multi'
      ? areaSections.flatMap((sec) =>
          sec.rows.map((r) => ({
            itemName: `[${sec.areaName}] ${r.description}`,
            description: [
              r.span ? `Span: ${r.span}` : '',
              r.liftHeight ? `HOL: ${r.liftHeight}` : '',
              r.bayLength ? `Bay: ${r.bayLength}` : ''
            ]
              .filter(Boolean)
              .join(' | '),
            quantity: r.qty || 1,
            unit: 'NOS',
            unitPrice: r.unitPrice || 0
          }))
        )
      : items;

  const subtotal = effectiveItems.reduce((sum, item) => sum + (item.quantity || 0) * (item.unitPrice || 0), 0);
  const taxableAmount = subtotal + (Number(packingForwarding) || 0);
  const gstAmount = Math.round(taxableAmount * ((Number(gstRate) || 0) / 100));
  const grandTotal = taxableAmount + gstAmount;

  const companySuggestions = useMemo(() => {
    const q = customerName.trim().toLowerCase();
    const map = new Map();
    const addEntry = (name, entry) => {
      const clean = String(name || '').trim();
      if (!clean) return;
      const key = clean.toUpperCase();
      if (!map.has(key)) {
        map.set(key, { name: clean, ...entry });
      }
    };
    savedQuotes.forEach((sq) =>
      addEntry(sq.customerName, {
        contactPerson: sq.contactPerson || '',
        location: sq.customerLocation || '',
        address: sq.customerAddress || '',
        state: sq.customerState || 'Maharashtra',
        phone: sq.customerPhone || '',
        email: sq.customerEmail || '',
        source: 'Saved Quote'
      })
    );
    salesCompanies.forEach((sc) =>
      addEntry(
        sc['Party Name'] || sc['Customer Name'] || sc['Company Name'] || sc['Ledger Name'] || sc.customerName,
        {
          contactPerson: sc['Contact Person'] || '',
          location: sc['City'] || sc['Location'] || '',
          address: sc['Company Address'] || sc['Address'] || '',
          state: sc['State'] || 'Maharashtra',
          phone: sc['Phone'] || sc['Mobile'] || '',
          email: sc['Email'] || '',
          source: 'Sales Invoice'
        }
      )
    );
    leads.forEach((ld) =>
      addEntry(ld['Company Name'] || ld['Company'], {
        contactPerson: ld['Contact Person'] || '',
        location: ld['Location'] || '',
        state: ld['State'] || ld['States'] || 'Maharashtra',
        phone: ld['Phone'] || '',
        email: ld['Email'] || '',
        source: `BI Hub #${getLeadSr(ld) || 'Lead'}`
      })
    );
    const all = Array.from(map.values());
    if (!q) return all.slice(0, 8);
    return all.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 10);
  }, [customerName, leads, salesCompanies, savedQuotes]);

  const matchingSavedQuotesForRevise = useMemo(() => {
    const q = reviseSearch.trim().toLowerCase();
    const combined = [...savedQuotes, ...sharedLeadQuotes];
    if (!q) return combined.slice(0, 12);
    return combined
      .filter(
        (sq) =>
          String(sq.quoteNumber || '').toLowerCase().includes(q) ||
          String(sq.customerName || '').toLowerCase().includes(q) ||
          String(sq.productType || '').toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [reviseSearch, savedQuotes, sharedLeadQuotes]);

  const handleSelectReviseQuote = (q) => {
    setQuoteMode('revise');
    setSavedQuoteRecord(null);
    setCustomerName(q.customerName || '');
    setContactPerson(q.contactPerson || '');
    setCustomerLocation(q.customerLocation || '');
    setCustomerAddress(q.customerAddress || '');
    setCustomerState(q.customerState || 'Maharashtra');
    setCustomerPhone(q.customerPhone || '');
    setCustomerEmail(q.customerEmail || '');
    setLeadRef(q.leadRef || '');
    setProductType(resolveSavedProduct(q) || 'Single Girder EOT (SGEOT)');
    setSubject(q.subject || '');
    setValidityDays(q.validityDays || 30);
    setPackingForwarding(q.packingForwarding || 0);
    setGstRate(q.gstRate || 18);
    setGstType(q.gstType || 'CGST+SGST');
    if (q.supplierScope) setSupplierScope(q.supplierScope);
    if (q.customerScope) setCustomerScope(q.customerScope);
    restoreCommercialTerms(q.commercialTerms);
    loadTechnicalSheets(q);
    if (Array.isArray(q.items) && q.items.length > 0) {
      setItems(
        q.items.map((it) => ({
          itemName: it.itemName,
          description: it.description || '',
          quantity: it.quantity || 1,
          unit: it.unit || 'NOS',
          unitPrice: it.unitPrice || 0
        }))
      );
    }

    // Increment revision R1 -> R2 -> R3 on the existing quote number
    const rawNo = String(q.quoteNumber || '');
    const seqMatch = rawNo.match(/^(\d+)/);
    const revMatch = rawNo.match(/-R(\d+)/i);
    const baseSeq = seqMatch ? Number(seqMatch[1]) : nextSeqNo;
    const nextRev = revMatch ? Number(revMatch[1]) + 1 : 1;
    setRevNo(nextRev);
    setIsQuoteNoEdited(false);
    setCustomQuoteNumber(
      formatMalgudiQuoteNo({
        seqNo: baseSeq,
        revNo: nextRev,
        customerName: q.customerName,
        productType: q.productType,
        capacity: parseTechnicalSheets(q.technicalSpecsJson).rfqInputs?.cap ?? '',
        dateStr: rfqDate
      })
    );
    setStatusMessage({
      type: 'info',
      text: `Loaded existing quotation ${rawNo} for Revision R${nextRev}.`
    });
  };

  const handlePrintWithQuoteTitle = () => {
    const prevTitle = document.title;
    document.title = previewData.quoteNumber || 'Malgudi-Quotation';
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 800);
  };

  const openShareModal = () => {
    const subjLine = `Offer for supply of ${previewData.productType}-- ${previewData.quoteNumber}`;
    setMailTo(previewData.customerEmail || '');
    setMailCc('ravikumar@malgudicranes.com, mallesh@malgudicranes.com');

    const bccList = ['sales@malgudicranes.com'];
    const ownerNorm = String(leadOwner || '').toUpperCase();
    if (/SALES[_\s-]*1/.test(ownerNorm)) {
      bccList.push('sales1@malgudicranes.com');
    }
    if (/SALES[_\s-]*2/.test(ownerNorm)) {
      bccList.push('sales2@malgudicranes.com');
    }
    setMailBcc(bccList.join(', '));
    setMailSubject(subjLine);
    setMailBody(
      `Dear Sir,\n` +
      `Greetings from Malgudi Cranes and Equipment’s…!!\n\n` +
      `Please find attached ${subjLine} as per your requirement .\n` +
      `We hope above offer is in line with your requirement. If you have any query, please let us know.\n\n` +
      `Looking forward to your positive response and valuable inquiries.\n` +
      `Thank you!!\n\n` +
      `Best Regards,\n` +
      `SALES DEPARTMENT\n` +
      `📞 +918956947817\n` +
      `🌐 www.malgudicranes.com | sales@malgudicranes.com\n` +
      `📍 Plot No. 238, Sector No. 7, PCNTDA, Bhosari, Pune – 411026\n` +
      `MALGUDI CRANES AND EQUIPMENTS PVT LTD.\n` +
      `#Build to Lift, Design to Last | CRANE MANUFACTURER AND MATERIAL HANDLING SOLUTIONS`
    );
    setShowShareModal(true);
  };

  const buildHtmlEmailBody = (subj) => {
    const escapedSubj = String(subj || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `
      <div style="font-family: Calibri, Arial, sans-serif; font-size: 14px; color: #111827; line-height: 1.55;">
        <p style="margin:0 0 8px 0;">Dear Sir,<br/>Greetings from Malgudi Cranes and Equipment’s…!!</p>
        <p style="margin:0 0 8px 0;">
          Please find attached <strong><em><u>${escapedSubj}</u></em></strong> as per your requirement .<br/>
          We hope above offer is in line with your requirement. If you have any query, please let us know.
        </p>
        <p style="margin:0 0 12px 0;">Looking forward to your positive response and valuable inquiries.<br/>Thank you!!</p>
        <div style="margin-top:12px; font-size:12.5px;">
          <strong>Best Regards,<br/>SALES DEPARTMENT</strong><br/>
          📞 +918956947817<br/>
          🌐 <a href="http://www.malgudicranes.com/">www.malgudicranes.com</a> | <a href="mailto:sales@malgudicranes.com">sales@malgudicranes.com</a><br/>
          📍 <a href="https://maps.app.goo.gl/YmgMWGVcCCAo13AY7">Plot No. 238, Sector No. 7, PCNTDA, Bhosari, Pune – 411026</a><br/>
          <strong style="font-size:14px;">MALGUDI CRANES AND EQUIPMENTS PVT LTD.</strong><br/>
          <span style="color:#6d28d9; font-style:italic;">#Build to Lift, Design to Last</span> | <span style="color:#6d28d9;">CRANE MANUFACTURER AND MATERIAL HANDLING SOLUTIONS</span>
        </div>
      </div>
    `;
  };

  const buildQuotationPdf = (element, filename) => {
    const printable = element.cloneNode(true);
    printable.classList.add('quotation-pdf');
    printable.querySelectorAll('.no-print').forEach((control) => control.remove());
    fitTechnicalAnnexures(element, printable);
    return html2pdf().set({
      margin: 10,
      filename,
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true },
      pagebreak: {
        mode: ['legacy'],
        before: '.print-page-bordered + .print-page-bordered',
        avoid: '.print-table tr, .print-annexure-images figure, .print-terms-signoff'
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).from(printable);
  };

  const handleLaunchEmailDraft = async () => {
    setIsPreparingEmail(true);
    try {
      const quote = savedQuoteRecord || await handleSaveQuotation();
      if (!quote) return;

      const fileName = `${quote.quoteNumber || 'Malgudi-Quotation'}.pdf`;
      let pdfBase64 = '';
      if (printSheetRef.current) {
        pdfBase64 = await buildQuotationPdf(printSheetRef.current, fileName)
          .outputPdf('datauristring');
      }

      if (pdfBase64) {
        try {
          const res = await fetch('http://localhost:8080/api/quotations/open-outlook-draft', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: mailTo.trim(),
              cc: mailCc.trim(),
              bcc: mailBcc.trim(),
              subject: mailSubject,
              htmlBody: buildHtmlEmailBody(mailSubject),
              fileName,
              pdfBase64
            })
          });
          if (res.ok) {
            setStatusMessage({ type: 'info', text: 'Outlook draft opened. After sending, click Mark as Shared.' });
            return;
          }
        } catch {}
      }

      // Fallback if Outlook COM backend endpoint is unavailable: download PDF + open mailto
      if (printSheetRef.current) {
        await buildQuotationPdf(printSheetRef.current, fileName)
          .save();
      }
      const params = new URLSearchParams();
      if (mailCc.trim()) params.set('cc', mailCc.trim());
      if (mailBcc.trim()) params.set('bcc', mailBcc.trim());
      params.set('subject', mailSubject);
      params.set('body', mailBody);
      const toAddr = encodeURIComponent(mailTo.trim());
      window.location.href = `mailto:${toAddr}?${params.toString().replace(/\+/g, '%20')}`;
    } finally {
      setIsPreparingEmail(false);
    }
  };

  const isHoistSelected = productType.includes('Wire Rope Hoist') || productType.includes('Chain Hoist');
  const isEotSelected = productType.includes('SGEOT') || productType.includes('DGEOT');
  const hasRfqSpan = !isHoistSelected && productType !== 'Goods Lift';
  const hasRfqBay = hasRfqSpan && productType !== 'Jib Crane';

  const matchingReferences = useMemo(() => {
    if (!isEotSelected) return [];
    return findMatchingQuotations(
      {
        productType,
        capacity: calcCap,
        span: calcSpan,
        hol: calcHol,
        hoistMake: calcHoistMake
      },
      savedQuotes
    );
  }, [isEotSelected, productType, calcCap, calcSpan, calcHol, calcHoistMake, savedQuotes]);

  const handleApplyReferenceQuote = (refQuote) => {
    const isDG = productType.includes('DGEOT');
    const computed = calculateEotCosting({
      isDoubleGirder: isDG,
      capacity: refQuote.capacity || calcCap,
      span: refQuote.span || calcSpan,
      hol: refQuote.hol || calcHol,
      bayLength: calcBay,
      qty: calcQty,
      hoistMake: refQuote.hoistMake || calcHoistMake,
      gantrySection: calcGantry,
      railSection: calcRail,
      busbarMake: calcBusbar,
      includeGantry: calcIncludeGantry,
      includeRailBusbar: calcIncludeRailBusbar,
      includeLoadCell: calcLoadCell,
      includeRrc: calcRrc,
      includeAntiCollision: calcAntiCollision,
      profitMarginPct: calcProfitPct,
      customSheet: rateSheets.EOT_SHARED
    });

    if (refQuote.items && refQuote.items.length > 0) {
      setItems(
        refQuote.items.map((it) => ({
          itemName: it.itemName,
          description: it.description || '',
          quantity: it.quantity || 1,
          unit: it.unit || 'NOS',
          unitPrice: it.unitPrice || 0
        }))
      );
      if (refQuote.technicalSpecsJson) {
        try {
          setSpecs(parseTechnicalSheets(refQuote.technicalSpecsJson).specs ?? computed.specs);
        } catch {
          setSpecs(computed.specs);
        }
      }
    } else {
      const updatedItems = [...computed.lineItems];
      if (updatedItems.length > 0) {
        updatedItems[0] = { ...updatedItems[0], unitPrice: refQuote.craneUnitPrice };
      }
      setItems(updatedItems);
      setSpecs(computed.specs);
    }

    setCalcCap(refQuote.capacity || calcCap);
    setCalcSpan(refQuote.span || calcSpan);
    setCalcHol(refQuote.hol || calcHol);
    setSubject(`Offer for supply of ${isDG ? 'DG' : 'SG'} EOT Crane of ${refQuote.capacity || calcCap}T Capacity (Ref: ${refQuote.refNo})`);
    setStatusMessage({
      type: 'info',
      text: `Applied reference pricing from ${refQuote.refNo} (${refQuote.customer}) — Crane Unit Rate: ${formatINR(refQuote.craneUnitPrice)}`
    });
  };

  const goNextStep = () => {
    if (step === 1 && !customerName.trim()) {
      setStatusMessage({ type: 'danger', text: 'Step 1: Please enter or select a Customer / Company Name before proceeding.' });
      return;
    }
    setStatusMessage({ type: '', text: '' });
    setStep((s) => Math.min(4, s + 1));
  };

  const navigateToStep = (targetStep) => {
    setStatusMessage({ type: '', text: '' });
    if (targetStep < 4) {
      // Clear locked saved record when reversing back to edit so Step 4 PDF reflects live edits
      setSavedQuoteRecord(null);
    }
    setStep(targetStep);
  };

  const goPrevStep = () => {
    navigateToStep(Math.max(1, step - 1));
  };

  const handleSaveQuotation = async () => {
    if (isSaving) return;
    if (!customerName.trim()) {
      setStatusMessage({ type: 'danger', text: 'Please enter a Customer Name in Step 1.' });
      return;
    }

    setIsSaving(true);
    setStatusMessage({ type: '', text: '' });

    const normalize = (value) => String(value ?? '').trim().toLowerCase();
    const reference = customQuoteNumber.trim() || String(nextSeqNo);
    const suffix = normalize(reference).replace(/^\d+-/, '');
    const existing = savedQuotes.find((quote) => normalize(quote.quoteNumber) === normalize(reference))
      || (quoteMode === 'new' && !isQuoteNoEdited && savedQuotes.find((quote) =>
        quote.status === 'DRAFT'
        && normalize(quote.customerName) === normalize(customerName)
        && resolveSavedProduct(quote) === productType
        && normalize(quote.leadRef) === normalize(leadRef)
        && normalize(quote.quoteNumber).replace(/^\d+-/, '') === suffix
      ));
    const existingIsLocal = existing && (existing.savedLocally === true || Number(existing.id) >= 1_000_000_000_000);
    const storageKey = `erp_quotes_${userSession.companyId}`;

    const replaceSaved = (records, quote) => {
      const matchingId = records.some((entry) => entry.id === quote.id);
      return matchingId ? records.map((entry) => entry.id === quote.id ? quote : entry) : [quote, ...records];
    };

    const payload = {
      companyId: userSession.companyId,
      quoteNumber: existing?.quoteNumber || reference,
      leadRef,
      customerName: customerName.trim(),
      contactPerson,
      customerLocation,
      customerState,
      customerAddress: customerAddress.trim(),
      customerEmail,
      customerPhone,
      productType,
      subject,
      technicalSpecsJson: serializeTechnicalSheets(),
      validityDays: Number(validityDays) || 30,
      packingForwarding: Number(packingForwarding) || 0,
      gstRate: Number(gstRate) || 18,
      gstType,
      supplierScope,
      customerScope,
      commercialTerms,
      status: existing?.status || 'DRAFT',
      createdBy: preparedBy || userSession.name,
      items: effectiveItems.map((it) => ({
        itemName: it.itemName,
        description: it.description,
        quantity: Number(it.quantity) || 1,
        unit: it.unit || 'NOS',
        unitPrice: Number(it.unitPrice) || 0
      }))
    };

    try {
      let saved;
      let saveLocation;
      if (!existingIsLocal) {
        let response;
        try {
          response = await fetch('http://localhost:8080/api/quotations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
        } catch {
          if (existing) throw new Error('Reconnect to the ERP backend to update this quotation.');
        }
        if (response) {
          if (!response.ok) throw new Error('The ERP backend could not save this quotation.');
          saved = await response.json();
          saveLocation = 'to the database';
        }
      }

      if (!saved) {
        const cached = JSON.parse(localStorage.getItem(storageKey) || '[]');
        const local = existing || cached.find((quote) => normalize(quote.quoteNumber) === normalize(payload.quoteNumber));
        saved = {
          ...payload,
          id: local?.id ?? (window.crypto.randomUUID?.() || Date.now()),
          savedLocally: true,
          quoteDate: local?.quoteDate || new Date().toISOString().slice(0, 10),
          status: local?.status || payload.status,
          subtotal,
          gstAmount,
          grandTotal,
          items: payload.items.map((it) => ({ ...it, lineTotal: it.quantity * it.unitPrice })),
          company: { code: userSession.companyCode, name: userSession.companyName }
        };
        localStorage.setItem(storageKey, JSON.stringify(replaceSaved(cached, saved)));
        saveLocation = 'in this browser';
      }
      setSavedQuotes((records) => replaceSaved(records, saved));
      setSavedQuoteRecord(saved);
      setCustomQuoteNumber(saved.quoteNumber);
      setIsQuoteNoEdited(true);
      await reportDraftSaved(saved, saveLocation);
      return saved;
    } catch (error) {
      setStatusMessage({ type: 'danger', text: error.message || 'Could not save quotation.' });
    } finally {
      setIsSaving(false);
    }
  };

  const reportDraftSaved = async (quote, location) => {
    const synced = quote.status === 'SENT' || await syncLeadTrackerStatus('QUOTATION REQ.', quote.quoteNumber);
    setStatusMessage({ type: synced ? 'info' : 'danger', text: synced
      ? `Quotation ${quote.quoteNumber} saved ${location}.`
      : `Quotation ${quote.quoteNumber} saved ${location}, but the BI Hub status could not be synced.` });
    setStep(4);
  };

  const markQuotationShared = async () => {
    if (isSaving) return;
    const quote = savedQuoteRecord || await handleSaveQuotation();
    if (!quote) return;
    setIsSaving(true);
    try {
      const synced = await syncLeadTrackerStatus('QUOTATION SHARED', quote.quoteNumber);
      if (!synced) throw new Error('The BI Hub status could not be updated.');

      let updated = quote;
      if (quote.status !== 'SENT') {
        if (quote.savedLocally || Number(quote.id) >= 1_000_000_000_000) {
          const key = `erp_quotes_${userSession.companyId}`;
          const cached = JSON.parse(localStorage.getItem(key) || '[]');
          updated = { ...quote, status: 'SENT' };
          localStorage.setItem(key, JSON.stringify(cached.map((entry) => entry.id === quote.id ? updated : entry)));
        } else {
          const response = await fetch(`http://localhost:8080/api/quotations/${encodeURIComponent(quote.id)}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'SENT' })
          });
          if (!response.ok) throw new Error('The BI Hub was updated, but the ERP record could not be marked sent.');
          updated = await response.json();
        }
      }
      setSavedQuoteRecord(updated);
      setSavedQuotes((quotes) => quotes.map((entry) => entry.id === updated.id ? updated : entry));
      setShowShareModal(false);
      setStatusMessage({ type: 'info', text: `Quotation ${updated.quoteNumber} marked as shared.` });
    } catch (error) {
      setStatusMessage({ type: 'danger', text: error.message || 'Could not mark quotation as shared.' });
    } finally {
      setIsSaving(false);
    }
  };

  const openSavedQuoteInStep4 = (quote) => {
    setHoistCapacitySearch('');
    // Hydrate live builder fields so reversing back from PDF view preserves all details for editing
    setCustomerName(quote.customerName || '');
    setContactPerson(quote.contactPerson || '');
    setCustomerLocation(quote.customerLocation || '');
    setCustomerAddress(quote.customerAddress || '');
    setCustomerState(quote.customerState || 'Maharashtra');
    setCustomerPhone(quote.customerPhone || '');
    setCustomerEmail(quote.customerEmail || '');
    setLeadRef(quote.leadRef || '');
    if (quote.productType) setProductType(resolveSavedProduct(quote));
    if (quote.subject) setSubject(quote.subject);
    if (quote.quoteNumber) {
      setCustomQuoteNumber(quote.quoteNumber);
      setIsQuoteNoEdited(true);
    }
    if (quote.validityDays) setValidityDays(quote.validityDays);
    if (quote.packingForwarding !== undefined) setPackingForwarding(quote.packingForwarding);
    if (quote.gstRate) setGstRate(quote.gstRate);
    if (quote.gstType) setGstType(quote.gstType);
    if (quote.supplierScope) setSupplierScope(quote.supplierScope);
    if (quote.customerScope) setCustomerScope(quote.customerScope);
    restoreCommercialTerms(quote.commercialTerms);
    if (quote.createdBy) setPreparedBy(quote.createdBy);
    loadTechnicalSheets(quote);
    setPriceMode('single');
    if (Array.isArray(quote.items)) {
      setItems(
        quote.items.map((it) => ({
          itemName: it.itemName,
          description: it.description || '',
          quantity: it.quantity || 1,
          unit: it.unit || 'NOS',
          unitPrice: it.unitPrice || 0
        }))
      );
    }
    else setItems([]);
    setSavedQuoteRecord(quote);
    setSubTab('builder');
    setStep(4);
  };

  const startNewQuotation = () => {
    setRfqDate('');
    setValidityDays(30);
    restoreCommercialTerms(DEFAULT_COMMERCIAL_TERMS);
    setHoistCapacitySearch('');
    setSavedQuoteRecord(null);
    setQuoteMode('new');
    setRevNo(0);
    setIsQuoteNoEdited(false);
    const inputs = emptyRfqInputs();
    setRfqInputs(inputs);
    syncProductSpecsAndItems({ ...inputs, reset: true });
    setAdditionalTechnicalSheets([]);
    setPrimaryTechnicalImage('');
    setShowDiagramInOffer(false);
    setSelectedLeadIdx('');
    setCustomerName('');
    setContactPerson('');
    setCustomerLocation('');
    setCustomerAddress('');
    setCustomerPhone('');
    setCustomerEmail('');
    setLeadRef('');
    setStep(1);
    setSubTab('builder');
    setStatusMessage({ type: '', text: '' });
  };

  const parseTechnicalSheets = (json) => {
    try {
      const value = JSON.parse(json || 'null');
      if (Array.isArray(value)) return { specs: value, additionalSheets: [] };
      if (Array.isArray(value?.specs) && Array.isArray(value.additionalSheets)) return value;
    } catch {}
    return { specs: null, additionalSheets: [] };
  };

  const resolveSavedProduct = (quote) => {
    if (quote.productType === 'KBK Light Crane System') return 'KBK / LCS Crane';
    if (quote.productType !== 'LCS Crane / Goods Lift') return quote.productType;

    const { specs: savedSpecs } = parseTechnicalSheets(quote.technicalSpecsJson);
    const craneSpecs = savedSpecs?.some((spec) => spec.key === 'Type of Crane' || spec.group);
    return craneSpecs ? 'KBK / LCS Crane' : 'Goods Lift';
  };

  const loadTechnicalSheets = (quote) => {
    const technical = parseTechnicalSheets(quote.technicalSpecsJson);
    const template = CRANE_TEMPLATES[resolveSavedProduct(quote)] || CRANE_TEMPLATES['Single Girder EOT (SGEOT)'];
    setSpecs(technical.specs ?? template.specs.map((spec) => ({ ...spec, value: '' })));
    setRfqInputs({ ...emptyRfqInputs(), ...technical.rfqInputs });
    setAdditionalTechnicalSheets(technical.additionalSheets.map((sheet) => ({
      ...sheet, editorId: ++technicalSheetSequence.current
    })));
    setPrimaryTechnicalImage(technical.primaryTechnicalImage || '');
    setRfqDate(technical.rfqDate || '');
    setShowDiagramInOffer(technical.showDiagramInOffer === true);
  };

  const serializeTechnicalSheets = () => JSON.stringify({
    specs,
    additionalSheets: additionalTechnicalSheets,
    primaryTechnicalImage,
    rfqDate,
    showDiagramInOffer,
    rfqInputs
  });

  const jibRotation = specs.find((spec) => spec.key === 'Rotation Drive')?.value || '';
  const jibCrossTravel = specs.find((spec) => spec.key === 'Hoist Cross Travel')?.value || '';

  const applyJibTemplate = (rotation) => {
    const current = new Map(specs.map(({ key, value }) => [key, value]));
    const template = buildJibCraneSpecs({ rotation });
    const legacyKeys = {
      'Crane Capacity (SWL)': 'Safe Working Load (SWL)',
      'Span / Arm Length': 'Span / Outreach Radius',
      'Lifting Height': 'Height of Lift (HOL)'
    };
    setSpecs([
      ...template.map((spec) => ({
        ...spec,
        value: spec.key === 'Rotation Drive' ? rotation : current.get(spec.key) ?? current.get(legacyKeys[spec.key]) ?? ''
      })),
      ...specs.filter((spec) => !template.some(({ key }) => key === spec.key)
        && !Object.values(legacyKeys).includes(spec.key)
        && !(rotation === 'Manual' && spec.group === 'Motor Specification - Rotation'))
    ]);
  };

  const setJibCrossTravel = (value) => {
    setSpecs((previous) => previous.some((spec) => spec.key === 'Hoist Cross Travel')
      ? previous.map((spec) => spec.key === 'Hoist Cross Travel' ? { ...spec, value } : spec)
      : [...previous, { key: 'Hoist Cross Travel', value }]);
  };

  const addTechnicalSheet = () => {
    const template = CRANE_TEMPLATES[productType] || CRANE_TEMPLATES['Single Girder EOT (SGEOT)'];
    addTechnicalSheets({
      title: '',
      kind: isModularCrane(productType) ? 'modular' : undefined,
      specs: (productType === 'Jib Crane' ? buildJibCraneSpecs({ rotation: jibRotation }) : template.specs)
        .map((spec) => ({ ...spec, value: '' }))
    });
  };

  const selectedHoistMake = hoistSheetMake || (['Carlstahl', 'Malgudi'].includes(calcHoistMake) ? calcHoistMake : '');
  const hoistCapacity = parseHoistCapacityTonnes(hoistCapacitySearch.trim() || calcCap);
  const hasInvalidHoistCapacity = Boolean(hoistCapacitySearch.trim()) && !(hoistCapacity > 0);
  const hoistOptions = getQuotationHoistOptions({
    make: selectedHoistMake,
    capacity: hoistCapacity,
    lift: calcHol,
    flangeWidth: calcFlangeWidth
  });
  const selectedHoist = hoistOptions.find((option) => option.id === hoistSheetType) || hoistOptions[0];
  const canIncludeHoistPrice = priceMode === 'single' && selectedHoist?.rate != null && Number(calcQty) > 0;

  const addHoistTechnicalSheet = () => {
    if (!selectedHoist) return;
    addTechnicalSheets({
      title: selectedHoist.title,
      kind: 'hoist',
      specs: selectedHoist.specs
    });
    if (includeHoistPrice && canIncludeHoistPrice) {
      const description = selectedHoist.specs
        .filter(({ key }) => ['Make', 'Model No.', 'Load Capacity (SWL)', 'Height of Clear Lift', 'Mounting'].includes(key))
        .map(({ value }) => value)
        .join(' | ');
      setItems((previous) => [...previous, {
        itemName: `Supply of ${selectedHoist.title}`,
        description,
        quantity: Number(calcQty),
        unit: 'NOS',
        unitPrice: selectedHoist.rate
      }]);
    }
  };

  const updateTechnicalSheet = (index, update) => {
    setAdditionalTechnicalSheets((sheets) => sheets.map((sheet, i) => i === index ? update(sheet) : sheet));
  };

  // Live preview object for Step 4 (either saved DB record or live draft from Steps 1-3)
  const previewData = savedQuoteRecord || {
    quoteNumber: customQuoteNumber || `${nextSeqNo}`,
    quoteDate: new Date().toISOString().slice(0, 10),
    validityDays,
    leadRef,
    customerName: customerName || 'Customer Name',
    contactPerson,
    customerLocation,
    customerState,
    customerAddress: customerAddress.trim(),
    customerPhone,
    customerEmail,
    productType,
    subject,
    technicalSpecsJson: serializeTechnicalSheets(),
    items: effectiveItems.map((it) => ({ ...it, lineTotal: (it.quantity || 0) * (it.unitPrice || 0) })),
    priceMode,
    areaSections,
    subtotal,
    packingForwarding,
    gstType,
    gstRate,
    gstAmount,
    grandTotal,
    supplierScope,
    customerScope,
    commercialTerms,
    createdBy: preparedBy || userSession.name
  };

  const printCommercialItems = (previewData.items || []).map((item) => {
    const section = (item.itemName || '').match(/^\[([^\]]+)\]\s+(.+)$/s);
    return { ...item, area: section?.[1], printName: section?.[2] ?? item.itemName };
  });

  const previewTechnical = parseTechnicalSheets(previewData.technicalSpecsJson);
  const formatAnnexureDate = (value) => {
    const dateOnly = /^\d{4}-\d{2}-\d{2}/.exec(String(value || ''))?.[0];
    const date = dateOnly ? new Date(dateOnly + 'T00:00:00Z') : null;
    return date && !Number.isNaN(date.getTime())
      ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)
      : '';
  };
  const customerKey = (name) => String(name || '').trim().toLowerCase();
  const enquiryReference = String(previewData.leadRef || '').trim().match(/^(?:LEAD-)?(\d+)$/i)?.[1];
  const matchingEnquiries = enquiryReference && leadsSource === 'live'
    ? leads.filter((lead) => getLeadSr(lead) === enquiryReference
      && customerKey(lead['Company Name'] || lead['Company']) === customerKey(previewData.customerName))
    : [];
  const recordedEnquiryDate = matchingEnquiries.length === 1 ? matchingEnquiries[0].Date : '';
  const enquiryDate = formatAnnexureDate(previewTechnical.rfqDate) || formatAnnexureDate(recordedEnquiryDate);
  const previewTechnicalSheets = [
    { title: previewData.productType, specs: previewTechnical.specs ?? [], image: previewTechnical.primaryTechnicalImage },
    ...previewTechnical.additionalSheets
  ];
  const modularRequirements = isModularCrane(resolveSavedProduct(previewData))
    ? [previewTechnicalSheets[0], ...previewTechnicalSheets.slice(1).filter((sheet) => sheet.kind === 'modular')]
    : [];
  const printTechnicalSheets = modularRequirements.length > 1
    ? [
        { title: previewData.productType, requirements: modularRequirements },
        ...previewTechnicalSheets.slice(1).filter((sheet) => sheet.kind !== 'modular')
      ]
    : previewTechnicalSheets;

  const renderTechnicalTable = (sheet) => {
    const requirements = sheet.requirements ?? [sheet];
    // Index repeated parameter names separately so user-added rows stay editable and printable.
    const indexed = requirements.map((requirement) => {
      const counts = new Map();
      return new Map(requirement.specs.map((spec) => {
        const count = (counts.get(spec.key) || 0) + 1;
        counts.set(spec.key, count);
        return [JSON.stringify([spec.key, count]), spec];
      }));
    });
    const parameters = new Map(indexed.flatMap((rows) => Array.from(rows)));
    const rows = Array.from(parameters).sort(([, a], [, b]) => Number(Boolean(a.group)) - Number(Boolean(b.group)));
    return (
      <table className="print-table print-table-compact">
        {sheet.requirements && (
          <thead>
            <tr>
              <th scope="col">Technical Specifications</th>
              {requirements.map((requirement, index) => (
                <th scope="col" key={index}>
                  {index > 0 && requirement.title.trim() ? requirement.title : `Requirement ${index + 1}`}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map(([key, spec], index) => (
            <React.Fragment key={key}>
              {spec.group && spec.group !== rows[index - 1]?.[1].group && (
                <tr className="technical-scope-row">
                  <th colSpan={requirements.length + 1} scope="rowgroup">{spec.group}</th>
                </tr>
              )}
              <tr>
                <td style={{ width: '38%', fontWeight: 600 }}>{spec.key}</td>
                {indexed.map((values, column) => <td key={column}>{technicalValue(values.get(key)?.value)}</td>)}
              </tr>
            </React.Fragment>
          ))}
        </tbody>
      </table>
    );
  };

  const renderCommercialLetterhead = () => (
    <div className="print-letterhead print-letterhead-compact">
      <div className="print-letterhead-brand">
        <img className="print-malgudi-letterhead" src="/malgudi-letterhead.png" alt="Malgudi Cranes and Equipments Pvt. Ltd." />
      </div>
      <div className="print-letterhead-addr" style={{ fontSize: '9.5px' }}>
        <div>Plot No. 238, Sector No. 7, PCNTDA, Bhosari, Pune - 411026 | sales@malgudicranes.com</div>
        <div>REF: <strong>{previewData.quoteNumber}</strong> | Date: {previewData.quoteDate}</div>
      </div>
    </div>
  );

  const isKbkOffer = isModularCrane(resolveSavedProduct(previewData));
  const kbkSubject = CRANE_TEMPLATES['KBK / LCS Crane'].defaultSubject;
  const currentSubject = String(previewData.subject || '').trim();
  const defaultKbkSubject = !currentSubject || /^Offer for supply of KBK \/ LCS Crane(?:\s*\([\s\S]*\))?$/i.test(currentSubject);
  const printedSubject = isKbkOffer
    ? (defaultKbkSubject ? kbkSubject : currentSubject.replace(/^Offer\s+(?:for\s+)?/i, ''))
    : currentSubject;

  const renderQuotationFooter = () => (
    <footer className="quotation-page-footer">
      <div className="quotation-footer-address">
        <span>Plot No. 238, Sector No. 7, PCNTDA, Bhosari, Pune - 411026</span>
        <span>www.malgudicranes.com</span>
      </div>
      <div className="quotation-footer-emails">
        <a href="mailto:mallesh@malgudicranes.com">mallesh@malgudicranes.com</a>
        <a href="mailto:ravikumar@malgudicranes.com">ravikumar@malgudicranes.com</a>
        <a href="mailto:sales@malgudicranes.com">sales@malgudicranes.com</a>
      </div>
    </footer>
  );

  return (
    <div className="quote-module">
      {/* Top Toolbar */}
      <div className="sub-nav no-print">
        <div className="sub-nav-tabs">
          <button
            className={`tab-btn ${subTab === 'builder' ? 'active' : ''}`}
            onClick={() => setSubTab('builder')}
          >
            🏭 Quotation Wizard
          </button>
          <button
            className={`tab-btn ${subTab === 'saved' ? 'active' : ''}`}
            onClick={() => setSubTab('saved')}
          >
            📂 Saved Quotations ({savedQuotes.length})
          </button>
          {savedQuoteRecord && (
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: '12px' }}
              onClick={startNewQuotation}
            >
              + New Quotation
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {subTab === 'builder' && step === 2 && (
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: '12px', padding: '6px 12px' }}
              onClick={() => setShowRatePanel(!showRatePanel)}
            >
              {showRatePanel ? 'Hide Costing Data Sheet ▸' : '◂ Show Costing Data Sheet'}
            </button>
          )}
          <span className="badge-pill">
            {leadsSource === 'live' ? '🟢 BI Hub Connected (Port 3000)' : '🟡 BI Hub Standby Leads'}
          </span>
        </div>
      </div>

      {/* 4-Step ERP Wizard Stepper */}
      {subTab === 'builder' && (
        <div className="wizard-stepper no-print">
          {WIZARD_STEPS.map((ws) => (
            <button
              key={ws.num}
              type="button"
              className={`wizard-step ${step === ws.num ? 'active' : ''} ${step > ws.num ? 'completed' : ''}`}
              onClick={() => {
                if (ws.num > 1 && !customerName.trim() && !savedQuoteRecord) {
                  setStatusMessage({ type: 'danger', text: 'Please enter a Customer Name in Step 1 first.' });
                  return;
                }
                navigateToStep(ws.num);
              }}
            >
              <div className="step-circle">{step > ws.num ? '✓' : ws.num}</div>
              <div className="step-text">
                <div className="step-title">{ws.title}</div>
                <div className="step-sub">{ws.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {statusMessage.text && (
        <div className={`alert-box ${statusMessage.type === 'danger' ? 'alert-danger' : 'alert-info'} no-print`}>
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* ── WIZARD STEP 1: RFQ & CUSTOMER SHEET ── */}
      {subTab === 'builder' && step === 1 && (
        <div className="builder-grid">
          <div className="info-card">
            <div className="card-head-row" style={{ marginBottom: '12px' }}>
              <h3 style={{ margin: 0 }}>Step 1: RFQ Sheet &amp; Customer Details</h3>
              <div className="quote-mode-toggle">
                <button
                  type="button"
                  className={`mode-pill ${quoteMode === 'new' ? 'active' : ''}`}
                  onClick={() => {
                    setQuoteMode('new');
                    setRevNo(0);
                    setIsQuoteNoEdited(false);
                  }}
                >
                  ✨ New Quotation
                </button>
                <button
                  type="button"
                  className={`mode-pill ${quoteMode === 'revise' ? 'active' : ''}`}
                  onClick={() => setQuoteMode('revise')}
                >
                  🔄 Revise Quotation
                </button>
              </div>
            </div>

            {quoteMode === 'revise' && (
              <div className="revise-picker-box">
                <label className="form-label">
                  Search Existing Quotation to Revise (e.g. 610, GAS PROCESSING, DG EOT)
                </label>
                <input
                  className="input-field"
                  value={reviseSearch}
                  onChange={(e) => setReviseSearch(e.target.value)}
                  placeholder="Type quote no. (610-...) or customer name..."
                />
                {matchingSavedQuotesForRevise.length > 0 ? (
                  <div className="revise-results-list">
                    {matchingSavedQuotesForRevise.map((q) => (
                      <button
                        key={q.id || q.quoteNumber}
                        type="button"
                        className="revise-result-item"
                        onClick={() => handleSelectReviseQuote(q)}
                      >
                        <strong>{q.quoteNumber}</strong>
                        <span>{q.customerName} • {q.productType}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
                    No saved quotations match "{reviseSearch}". Save a quotation first or create a new one.
                  </div>
                )}
              </div>
            )}

            {lastSharedQuote && (
              <div className="last-shared-bar">
                <div>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#1d4ed8' }}>📌 LAST QUOTATION SHARED: </span>
                  <strong style={{ fontSize: '12.5px' }}>{lastSharedQuote.quoteNumber}</strong>
                  {lastSharedQuote.customerName && (
                    <span style={{ fontSize: '11.5px', color: '#64748b' }}> ({lastSharedQuote.customerName})</span>
                  )}
                </div>
                {sharedLeadQuotes.length > 0 && (
                  <select
                    className="select-field"
                    style={{ maxWidth: '300px', padding: '5px 8px', fontSize: '11.5px' }}
                    value=""
                    onChange={(e) => {
                      const chosen = [...savedQuotes, ...sharedLeadQuotes].find(
                        (q) => q.quoteNumber === e.target.value
                      );
                      if (chosen) handleSelectReviseQuote(chosen);
                    }}
                  >
                    <option value="">-- Pick Shared Quote Ref ({sharedLeadQuotes.length}) --</option>
                    {sharedLeadQuotes.slice(0, 30).map((sq, idx) => (
                      <option key={idx} value={sq.quoteNumber}>
                        {sq.quoteNumber}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="form-row-2" style={{ marginBottom: '12px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  Quotation No. (Auto starts at 610 — Editable)
                </label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    className="input-field"
                    style={{ fontWeight: 700, color: '#1d4ed8' }}
                    value={customQuoteNumber}
                    onChange={(e) => {
                      setCustomQuoteNumber(e.target.value);
                      setIsQuoteNoEdited(true);
                    }}
                  />
                  {isQuoteNoEdited && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ whiteSpace: 'nowrap', fontSize: '11.5px' }}
                      onClick={() => setIsQuoteNoEdited(false)}
                      title="Reset to auto-generated number"
                    >
                      ↺ Auto
                    </button>
                  )}
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">RFQ / Lead Reference</label>
                <input
                  className="input-field"
                  value={leadRef}
                  onChange={(e) => setLeadRef(e.target.value)}
                  placeholder="e.g. LEAD-2928"
                />
              </div>
            </div>

            {/* Direct SR No. Fetch from Malgudi BI Hub */}
            <div className="sr-fetch-bar">
              <div style={{ flex: 1 }}>
                <label className="form-label">Quick Fetch by RFQ / SR No. (e.g. 2928)</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    className="input-field"
                    value={srSearchInput}
                    onChange={(e) => setSrSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleFetchBySrNo();
                      }
                    }}
                    placeholder="Type SR No. like 2928 or Company Name and press Enter..."
                  />
                  <button
                    type="button"
                    className="submit-btn"
                    style={{ width: 'auto', padding: '10px 18px', whiteSpace: 'nowrap' }}
                    onClick={handleFetchBySrNo}
                  >
                    🔍 Fetch RFQ
                  </button>
                </div>
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Or Select Lead from Malgudi BI Hub ({leads.length} loaded)</label>
                <select
                  className="select-field"
                  value={selectedLeadIdx}
                  onChange={(e) => handleSelectLead(e.target.value)}
                >
                  <option value="">-- Choose a Lead or Enter Manually --</option>
                  {leads.map((lead, idx) => (
                    <option key={idx} value={idx}>
                      #{getLeadSr(lead) || idx + 1} | {lead['Company Name'] || lead['Company']} — {lead['Product Type']} ({lead['Location']})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Equipment / Crane Type</label>
                <select
                  className="select-field"
                  value={productType}
                  onChange={(e) => handleProductChange(e.target.value)}
                >
                  {PRODUCT_TYPES.map((pt) => (
                    <option key={pt} value={pt}>{pt}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row-3">
              <div className="form-group" style={{ position: 'relative' }}>
                <label className="form-label">Customer / Company Name * (Auto-suggests Leads &amp; Sales)</label>
                <input
                  className="input-field"
                  value={customerName}
                  onFocus={() => setShowCompanyPopup(true)}
                  onBlur={() => setTimeout(() => setShowCompanyPopup(false), 180)}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setShowCompanyPopup(true);
                  }}
                  placeholder="Type company name (e.g. ACME, SIDHIGIRI)..."
                />
                {showCompanyPopup && companySuggestions.length > 0 && (
                  <div className="company-autocomplete-popup">
                    {companySuggestions.map((c, i) => (
                      <div
                        key={i}
                        className="company-popup-item"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setCustomerName(c.name);
                          if (c.contactPerson) setContactPerson(c.contactPerson);
                          if (c.location) setCustomerLocation(c.location);
                          setCustomerAddress(c.address || '');
                          if (c.state) {
                            setCustomerState(c.state);
                            setGstType(detectGstType(c.state));
                          }
                          if (c.phone) setCustomerPhone(c.phone);
                          if (c.email) setCustomerEmail(c.email);
                          setShowCompanyPopup(false);
                        }}
                      >
                        <div className="company-popup-title">
                          <strong>{c.name}</strong>
                          <span className="company-source-tag">{c.source}</span>
                        </div>
                        <div className="company-popup-sub">
                          {[c.location, c.state, c.contactPerson, c.phone].filter(Boolean).join(' • ')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Contact Person</label>
                <input
                  className="input-field"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g. Mr. Anil Borule"
                />
              </div>
              <div className="form-group">
                <label className="form-label">City / Location</label>
                <input
                  className="input-field"
                  value={customerLocation}
                  onChange={(e) => setCustomerLocation(e.target.value)}
                  placeholder="e.g. Pune"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="quote-customer-address">Company Address</label>
              <textarea
                id="quote-customer-address"
                className="input-field textarea-field"
                rows={2}
                value={customerAddress}
                onChange={(event) => setCustomerAddress(event.target.value)}
                placeholder="Street address, area and PIN code"
              />
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input
                  className="input-field"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 98819 34727"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Email</label>
                <input
                  type="email"
                  className="input-field"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="e.g. purchase@company.com"
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">State (Auto-sets GST Type)</label>
                <input
                  className="input-field"
                  value={customerState}
                  onChange={(e) => {
                    setCustomerState(e.target.value);
                    setGstType(detectGstType(e.target.value));
                  }}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">RFQ / Enquiry Date</label>
                <input
                  type="date"
                  className="input-field"
                  value={rfqDate}
                  onChange={(e) => setRfqDate(e.target.value)}
                />
              </div>
            </div>

            {/* Standard Editable RFQ Technical Parameters (Synced to Step 2) */}
            <div className="rfq-params-box">
              <div className="rfq-params-header">
                <strong>📐 RFQ Technical Parameters (Editable — Auto-syncs to Step 2)</strong>
                <div>Use the customer requirements. Leave unspecified values blank or enter 0 for N/A.</div>
              </div>
              <div className="form-row-3" style={{ marginBottom: '8px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Capacity / SWL (Ton / MT)</label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    className="input-field"
                    value={calcCap}
                    onChange={(e) => {
                      const val = e.target.value === '' ? '' : Number(e.target.value);
                      setCalcCap(val);
                      syncProductSpecsAndItems({
                        type: productType,
                        cap: val,
                        span: calcSpan,
                        hol: calcHol,
                        bay: calcBay,
                        qty: calcQty,
                        hoistMake: calcHoistMake
                      });
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Height of Lift — HOL (M)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    className="input-field"
                    value={calcHol}
                    onChange={(e) => {
                      const val = e.target.value === '' ? '' : Number(e.target.value);
                      setCalcHol(val);
                      syncProductSpecsAndItems({
                        type: productType,
                        cap: calcCap,
                        span: calcSpan,
                        hol: val,
                        bay: calcBay,
                        qty: calcQty,
                        hoistMake: calcHoistMake
                      });
                    }}
                  />
                </div>
                {hasRfqSpan && (
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Span / Arm Length (M)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      className="input-field"
                      value={calcSpan}
                      onChange={(e) => {
                        const val = e.target.value === '' ? '' : Number(e.target.value);
                        setCalcSpan(val);
                        syncProductSpecsAndItems({
                          type: productType,
                          cap: calcCap,
                          span: val,
                          hol: calcHol,
                          bay: calcBay,
                          qty: calcQty,
                          hoistMake: calcHoistMake,
                          flangeWidth: calcFlangeWidth
                        });
                      }}
                    />
                  </div>
                )}
                {isHoistSelected && (
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Beam Flange Width (mm)</label>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <input
                        className="input-field"
                        value={calcFlangeWidth}
                        onChange={(e) => {
                          const fw = e.target.value;
                          setCalcFlangeWidth(fw);
                          syncProductSpecsAndItems({
                            type: productType,
                            cap: calcCap,
                            span: calcSpan,
                            hol: calcHol,
                            bay: calcBay,
                            qty: calcQty,
                            hoistMake: calcHoistMake,
                            flangeWidth: fw
                          });
                        }}
                        placeholder="e.g. 150 mm or Confirm while PO release"
                      />
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ whiteSpace: 'nowrap', fontSize: '11px' }}
                        onClick={() => {
                          const fw = 'Confirm while PO release';
                          setCalcFlangeWidth(fw);
                          syncProductSpecsAndItems({
                            type: productType,
                            cap: calcCap,
                            span: calcSpan,
                            hol: calcHol,
                            bay: calcBay,
                            qty: calcQty,
                            hoistMake: calcHoistMake,
                            flangeWidth: fw
                          });
                        }}
                      >
                        PO Release
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className={isHoistSelected ? 'form-row-2' : 'form-row-3'} style={{ marginBottom: 0 }}>
                {hasRfqBay && (
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Bay / Travel Length (M)</label>
                    <input
                      type="number"
                      min="0"
                      className="input-field"
                      value={calcBay}
                      onChange={(e) => {
                        const val = e.target.value === '' ? '' : Number(e.target.value);
                        setCalcBay(val);
                        syncProductSpecsAndItems({ bay: val });
                      }}
                    />
                  </div>
                )}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Quantity (Nos)</label>
                  <input
                    type="number"
                    min="0"
                    className="input-field"
                    value={calcQty}
                    onChange={(e) => {
                      const val = e.target.value === '' ? '' : Number(e.target.value);
                      setCalcQty(val);
                      syncProductSpecsAndItems({
                        type: productType,
                        cap: calcCap,
                        span: calcSpan,
                        hol: calcHol,
                        bay: calcBay,
                        qty: val,
                        hoistMake: calcHoistMake,
                        flangeWidth: calcFlangeWidth
                      });
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Hoist Make</label>
                  <select
                    className="select-field"
                    value={calcHoistMake}
                    onChange={(e) => {
                      const mk = e.target.value;
                      setCalcHoistMake(mk);
                      syncProductSpecsAndItems({
                        type: productType,
                        cap: calcCap,
                        span: calcSpan,
                        hol: calcHol,
                        bay: calcBay,
                        qty: calcQty,
                        hoistMake: mk,
                        flangeWidth: calcFlangeWidth
                      });
                    }}
                  >
                    <option value="">Select hoist make</option>
                    {calcHoistMake && !['Carlstahl', 'Malgudi'].includes(calcHoistMake) && (
                      <option value={calcHoistMake}>{calcHoistMake}</option>
                    )}
                    <option value="Carlstahl">Carlstahl Craftsman</option>
                    <option value="Malgudi">Malgudi Heavy Duty</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0, marginTop: '12px' }}>
              <label className="form-label">Quotation Subject Line</label>
              <input
                className="input-field"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div className="wizard-nav-footer">
              <div />
              <button type="button" className="submit-btn" style={{ width: 'auto', padding: '11px 24px' }} onClick={goNextStep}>
                Next: Technical Specs &amp; Costing →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── WIZARD STEP 2: TECHNICAL SPECS & COSTING (WITH RIGHT-SIDE ADMIN DATA SHEET) ── */}
      {subTab === 'builder' && step === 2 && (
        <div className={showRatePanel ? 'builder-with-sidebar' : ''}>
          <div className="builder-grid">
            {isEotSelected && (
              <div className="info-card calc-card">
                <div className="card-head-row">
                  <h3>Step 2A: Engineering Costing Engine ({productType.includes('DGEOT') ? 'DGEOT' : 'SGEOT'})</h3>
                  <button
                    type="button"
                    className="submit-btn"
                    style={{ width: 'auto', padding: '9px 18px', fontSize: '13px' }}
                    onClick={handleRunCostingCalculator}
                  >
                    ⚡ Calculate Price
                  </button>
                </div>

                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Capacity (MT)</label>
                    <select className="select-field" value={calcCap} onChange={(e) => updateRfqValue('cap', e.target.value)}>
                      <option value="">Select capacity</option>
                      {[...new Set([1, 2, 3, 5, 7.5, 10, 15, ...(Number(calcCap) > 0 ? [Number(calcCap)] : [])])].map((c) => (
                        <option key={c} value={c}>{c} MT</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Span (Meters)</label>
                    <input type="number" className="input-field" value={calcSpan} onChange={(e) => updateRfqValue('span', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Height of Lift — HOL (Meters)</label>
                    <input type="number" className="input-field" value={calcHol} onChange={(e) => updateRfqValue('hol', e.target.value)} />
                  </div>
                </div>

                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Bay / Runway Length (Meters)</label>
                    <input type="number" className="input-field" value={calcBay} onChange={(e) => updateRfqValue('bay', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hoist &amp; Wheel Block Make</label>
                    <select className="select-field" value={calcHoistMake} onChange={(e) => updateRfqValue('hoistMake', e.target.value, false)}>
                      <option value="">Select hoist make</option>
                      <option value="Carlstahl">Carl Stahl Craftsman (German)</option>
                      <option value="Malgudi">Malgudi Make (UMH-H-ICB)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">No. of Cranes &amp; Profit %</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <input type="number" className="input-field" value={calcQty} min="1" onChange={(e) => updateRfqValue('qty', e.target.value)} />
                      <input type="number" className="input-field" value={calcProfitPct} onChange={(e) => setCalcProfitPct(e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Gantry Girder Section</label>
                    <select className="select-field" value={calcGantry} onChange={(e) => setCalcGantry(e.target.value)}>
                      {Object.keys(GANTRY_ISMB_RATES).map((g) => (
                        <option key={g} value={g}>{g} (₹{GANTRY_ISMB_RATES[g]}/m)</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Runway Rail</label>
                    <select className="select-field" value={calcRail} onChange={(e) => setCalcRail(e.target.value)}>
                      {Object.keys(RAIL_RATES).map((r) => (
                        <option key={r} value={r}>{r} (₹{RAIL_RATES[r]}/m)</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">DSL Bus Bar</label>
                    <select className="select-field" value={calcBusbar} onChange={(e) => setCalcBusbar(e.target.value)}>
                      {Object.keys(BUSBAR_RATES).map((b) => (
                        <option key={b} value={b}>{b} (₹{BUSBAR_RATES[b]}/m)</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="calc-checks">
                  <label><input type="checkbox" checked={calcIncludeRailBusbar} onChange={(e) => setCalcIncludeRailBusbar(e.target.checked)} /> Include Rail &amp; Busbar</label>
                  <label><input type="checkbox" checked={calcIncludeGantry} onChange={(e) => setCalcIncludeGantry(e.target.checked)} /> Include Gantry Girder</label>
                  <label><input type="checkbox" checked={calcLoadCell} onChange={(e) => setCalcLoadCell(e.target.checked)} /> Load Cell</label>
                  <label><input type="checkbox" checked={calcRrc} onChange={(e) => setCalcRrc(e.target.checked)} /> Radio Remote</label>
                  <label><input type="checkbox" checked={calcAntiCollision} onChange={(e) => setCalcAntiCollision(e.target.checked)} /> Anti-Collision</label>
                </div>

                {matchingReferences.length > 0 && (
                  <div className="ref-matches-box">
                    <div className="ref-matches-title">
                      📚 Matching Earlier Quotations (for {calcCap}T | {calcSpan}m Span | {calcHol}m HOL)
                    </div>
                    <div className="ref-matches-grid">
                      {matchingReferences.map((m, idx) => (
                        <div key={idx} className={`ref-match-card ${m.isExact ? 'exact' : ''}`}>
                          <div className="ref-match-top">
                            <span className={`match-badge ${m.isExact ? 'exact' : ''}`}>
                              {m.isExact ? `🎯 ${m.matchScore}% Exact` : `📊 ${m.matchScore}% Match`}
                            </span>
                            <span className="ref-source">{m.source}</span>
                          </div>
                          <div className="ref-customer">{m.customer}</div>
                          <div className="ref-meta">
                            {m.refNo} • {m.capacity}T | {m.span}m | {m.hol}m HOL
                          </div>
                          <div className="ref-bottom">
                            <strong style={{ color: '#10b981', fontSize: '13.5px' }}>{formatINR(m.craneUnitPrice)}</strong>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ fontSize: '11.5px', padding: '5px 9px' }}
                              onClick={() => handleApplyReferenceQuote(m)}
                            >
                              📋 Reuse Price
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="info-card">
              <div className="card-head-row">
                <h3>Step 2B: ANNEXURE-1 Technical Specifications ({productType})</h3>
                <button type="button" className="btn-secondary" onClick={addSpecRow}>
                  + Add Parameter
                </button>
              </div>
              <label className="form-label">
                <input type="checkbox" checked={showDiagramInOffer} onChange={(event) => setShowDiagramInOffer(event.target.checked)} />
                {' '}Include engineering schematic in quotation
              </label>
              {productType === 'Jib Crane' && (
                <div className="form-row-2">
                  <label className="form-group">
                    <span className="form-label">Jib Rotation Template</span>
                    <select className="select-field"
                      value={['Manual', 'Motorized'].includes(jibRotation) ? jibRotation : ''}
                      onChange={(event) => applyJibTemplate(event.target.value)}>
                      <option value="" disabled>Select a standard template</option>
                      <option value="Manual">Manual rotation</option>
                      <option value="Motorized">Motorized rotation</option>
                    </select>
                  </label>
                  <label className="form-group">
                    <span className="form-label">Hoist Cross Travel</span>
                    <select className="select-field" value={['Manual', 'Motorized', 'N/A'].includes(jibCrossTravel) ? jibCrossTravel : ''}
                      onChange={(event) => setJibCrossTravel(event.target.value)}>
                      <option value="" disabled>Select cross travel</option>
                      <option value="Motorized">Motorized</option>
                      <option value="Manual">Manual</option>
                      <option value="N/A">N/A</option>
                    </select>
                  </label>
                </div>
              )}
              {showDiagramInOffer && (
                <EquipmentDiagram
                  productType={productType}
                  capacity={calcCap}
                  span={calcSpan}
                  hol={calcHol}
                  hoistMake={calcHoistMake}
                />
              )}
              <div className="spec-table">
                {specs.map((spec, idx) => (
                  <div key={idx} className="spec-row">
                    <input
                      className="input-field"
                      value={spec.key}
                      onChange={(e) => handleSpecChange(idx, 'key', e.target.value)}
                    />
                    <input
                      className="input-field"
                      value={spec.value}
                      onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                      onBlur={(e) => {
                        if (isTechnicalZero(e.target.value)) handleSpecChange(idx, 'value', 'N/A');
                      }}
                    />
                    <button type="button" className="btn-icon-del" onClick={() => removeSpecRow(idx)}>✕</button>
                  </div>
                ))}
              </div>

              <TechnicalAnnexureImage src={primaryTechnicalImage} onChange={setPrimaryTechnicalImage} />

              <div className="card-head-row">
                <label className="form-group">
                  <span className="form-label">Hoist Make</span>
                  <select className="select-field" value={selectedHoistMake} onChange={(event) => {
                    setHoistSheetMake(event.target.value);
                    setHoistSheetType('');
                    setIncludeHoistPrice(false);
                  }}>
                    <option value="">Select hoist make</option>
                    <option value="Carlstahl">Carl Stahl Craftsman</option>
                    <option value="Malgudi">Malgudi Make</option>
                  </select>
                </label>
                <label className="form-group">
                  <span className="form-label">Search hoist capacity</span>
                  <input className="input-field" value={hoistCapacitySearch}
                    placeholder={calcCap > 0 ? `${calcCap} T from RFQ` : 'e.g. 1T or 1000 kg'}
                    aria-invalid={hasInvalidHoistCapacity}
                    onChange={(event) => {
                      setHoistCapacitySearch(event.target.value);
                      setHoistSheetType('');
                      setIncludeHoistPrice(false);
                    }}/>
                </label>
                <label className="form-group">
                  <span className="form-label">Hoist model{hoistCapacity > 0 ? ` for ${hoistCapacity} T` : ''}</span>
                  <select className="select-field" value={selectedHoist?.id || ''} disabled={!selectedHoist}
                    onChange={(event) => {
                      setHoistSheetType(event.target.value);
                      setIncludeHoistPrice(false);
                    }}>
                    {!selectedHoist && <option value="">{hasInvalidHoistCapacity ? 'Enter a valid capacity' : !(hoistCapacity > 0) ? 'Enter a capacity' : !selectedHoistMake ? 'Select hoist make' : 'No catalog match for this capacity'}</option>}
                    {hoistOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label} | {option.rate == null ? 'Rate to confirm' : formatINR(option.rate)}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="btn-secondary" disabled={!selectedHoist} onClick={addHoistTechnicalSheet}>
                  + Add Hoist Technical Sheet
                </button>
              </div>
              {canIncludeHoistPrice && (
                <label className="form-label">
                  <input type="checkbox" checked={includeHoistPrice} onChange={(event) => setIncludeHoistPrice(event.target.checked)} />
                  {' '}Also add the hoist rate to the price schedule
                </label>
              )}

              <HoistExcelImport onImport={addTechnicalSheets} />

              {additionalTechnicalSheets.map((sheet, index) => (
                <section className="info-card" key={sheet.editorId}>
                  <div className="card-head-row">
                    <h4>Technical Sheet {index + 2}</h4>
                    <button type="button" className="btn-secondary" onClick={() =>
                      setAdditionalTechnicalSheets((sheets) => sheets.filter((_, i) => i !== index))
                    }>Remove Sheet</button>
                  </div>
                  <label className="form-group">
                    <span className="form-label">Requirement name</span>
                    <input className="input-field" value={sheet.title} onChange={(event) => {
                      const title = event.target.value;
                      updateTechnicalSheet(index, (current) => ({ ...current, title }));
                    }} />
                  </label>
                  <div className="spec-table">
                    {sheet.specs.map((spec, row) => (
                      <div className="spec-row" key={row}>
                        {['key', 'value'].map((field) => (
                          <input key={field} className="input-field"
                            aria-label={field === 'key' ? 'Parameter' : 'Value'}
                            value={spec[field]} onBlur={(event) => {
                              if (field === 'value' && isTechnicalZero(event.target.value)) {
                                updateTechnicalSheet(index, (current) => ({
                                  ...current,
                                  specs: current.specs.map((entry, i) => i === row ? { ...entry, value: 'N/A' } : entry)
                                }));
                              }
                            }} onChange={(event) => {
                              const value = event.target.value;
                              updateTechnicalSheet(index, (current) => ({
                                ...current,
                                specs: current.specs.map((entry, i) => i === row ? { ...entry, [field]: value } : entry)
                              }));
                            }}
                          />
                        ))}
                        <button type="button" className="btn-icon-del" aria-label="Remove parameter" onClick={() =>
                          updateTechnicalSheet(index, (current) => ({
                            ...current, specs: current.specs.filter((_, i) => i !== row)
                          }))
                        }>×</button>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="btn-secondary" onClick={() =>
                    updateTechnicalSheet(index, (current) => ({
                      ...current, specs: [...current.specs, { key: 'Additional Spec', value: '' }]
                    }))
                  }>+ Add Parameter</button>
                  <TechnicalAnnexureImage src={sheet.image} onChange={(image) =>
                    setAdditionalTechnicalSheets((previous) => previous.map((entry) =>
                      entry.editorId === sheet.editorId ? { ...entry, image } : entry))
                  } />
                </section>
              ))}

              <div className="wizard-nav-footer">
                <button type="button" className="btn-secondary" onClick={addTechnicalSheet}>+ Add Technical Sheet</button>
                <button type="button" className="btn-secondary" onClick={goPrevStep}>
                  ← Back: RFQ Sheet
                </button>
                <button type="button" className="submit-btn" style={{ width: 'auto', padding: '11px 24px' }} onClick={goNextStep}>
                  Next: Price Schedule &amp; Terms →
                </button>
              </div>
            </div>
          </div>

          {showRatePanel && (
            <RateSheetPanel
              userSession={userSession}
              activeProductType={productType}
              rateSheets={rateSheets}
              onUpdateRateSheet={handleUpdateRateSheet}
              onApplyNonEotSheet={handleApplyNonEotSheet}
            />
          )}
        </div>
      )}

      {/* ── WIZARD STEP 3: PRICE SCHEDULE, SCOPE & STC ── */}
      {subTab === 'builder' && step === 3 && (
        <div className="builder-grid">
          <div className="info-card">
            <div className="card-head-row" style={{ flexWrap: 'wrap', gap: '10px' }}>
              <h3 style={{ margin: 0 }}>Step 3A: Commercial Price Schedule &amp; GST</h3>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="quote-mode-toggle">
                  <button
                    type="button"
                    className={`mode-pill ${priceMode === 'single' ? 'active' : ''}`}
                    onClick={() => setPriceMode('single')}
                  >
                    Single Offer
                  </button>
                  <button
                    type="button"
                    className={`mode-pill ${priceMode === 'multi' ? 'active' : ''}`}
                    onClick={() => setPriceMode('multi')}
                  >
                    🏭 Multi-Area / Bay-wise
                  </button>
                </div>
                {priceMode === 'single' ? (
                  <button type="button" className="btn-secondary" onClick={addItemRow}>
                    + Add Line Item
                  </button>
                ) : (
                  <button type="button" className="btn-secondary" onClick={addAreaSection}>
                    + Add Area / Bay Section
                  </button>
                )}
              </div>
            </div>

            {/* Excel Commercial Import + Screenshot Drop/Paste */}
            <div className="image-drop-bar" style={{ marginTop: '10px', marginBottom: '12px' }}>
              <div className="image-drop-zone">
                <div>
                  <strong>📊 Import Commercial Excel (.xlsx / .csv)</strong>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    Auto-parses Multi-Area / Bay-wise sheets (like Ring Rolling / Grinding / Machine Shop)
                  </div>
                </div>
                <label className="btn-secondary" style={{ fontSize: '11.5px', padding: '5px 12px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  Upload Excel
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      handleCommercialExcelUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <div
                className="image-drop-zone"
                tabIndex={0}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  readImageFile(e.dataTransfer.files?.[0], setCommercialScreenshotUrl);
                }}
                onPaste={(e) => handleImagePaste(e, setCommercialScreenshotUrl)}
              >
                <div>
                  <strong>🖼️ Commercial Table Screenshot (Optional)</strong>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    Drag &amp; drop or click &amp; press <strong>Ctrl+V</strong> to attach formatted table image in PDF
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <label className="btn-secondary" style={{ fontSize: '11.5px', padding: '5px 10px', cursor: 'pointer' }}>
                    Upload
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => readImageFile(e.target.files?.[0], setCommercialScreenshotUrl)} />
                  </label>
                  {commercialScreenshotUrl && (
                    <button type="button" className="btn-secondary" style={{ fontSize: '11.5px', padding: '5px 8px' }} onClick={() => setCommercialScreenshotUrl('')}>
                      ✕
                    </button>
                  )}
                </div>
              </div>
            </div>
            {commercialScreenshotUrl && (
              <div style={{ marginBottom: '12px', textAlign: 'center', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px' }}>
                <img src={commercialScreenshotUrl} alt="Commercial Table Preview" style={{ maxHeight: '180px', maxWidth: '100%', objectFit: 'contain' }} />
              </div>
            )}

            {priceMode === 'single' ? (
              <div className="items-table">
                {items.map((item, idx) => (
                  <div key={idx} className="item-row">
                    <input
                      className="input-field"
                      value={item.itemName}
                      onChange={(e) => handleItemChange(idx, 'itemName', e.target.value)}
                    />
                    <input
                      className="input-field"
                      value={item.description}
                      onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                    />
                    <input
                      type="number"
                      className="input-field"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                      min="1"
                    />
                    <input
                      className="input-field"
                      value={item.unit}
                      onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                    />
                    <input
                      type="number"
                      className="input-field"
                      value={item.unitPrice}
                      onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                    />
                    <div className="line-total-cell">
                      {formatINR((item.quantity || 0) * (item.unitPrice || 0))}
                    </div>
                    <button type="button" className="btn-icon-del" onClick={() => removeItemRow(idx)}>✕</button>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '10px' }}>
                {areaSections.map((sec, areaIdx) => {
                  const secTotal = sec.rows.reduce((s, r) => s + (r.qty || 0) * (r.unitPrice || 0), 0);
                  return (
                    <div key={areaIdx} className="area-editor-card">
                      <div className="card-head-row" style={{ marginBottom: '8px' }}>
                        <input
                          className="input-field"
                          style={{ fontWeight: 700, maxWidth: '340px' }}
                          value={sec.areaName}
                          onChange={(e) => updateAreaName(areaIdx, e.target.value)}
                          placeholder="Area / Bay Name (e.g. Ring Rolling Area)"
                        />
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <strong style={{ fontSize: '12.5px', color: '#10b981' }}>
                            Project Cost: {formatINR(secTotal)}
                          </strong>
                          <button type="button" className="btn-secondary" style={{ fontSize: '11.5px' }} onClick={() => addAreaRow(areaIdx)}>
                            + Add Row
                          </button>
                          {areaSections.length > 1 && (
                            <button type="button" className="btn-icon-del" onClick={() => removeAreaSection(areaIdx)} title="Remove Area">✕</button>
                          )}
                        </div>
                      </div>
                      <div style={{ overflowX: 'auto' }}>
                        <table className="area-edit-table">
                          <thead>
                            <tr>
                              <th>SL</th>
                              <th>EOT Crane / Equipment Option</th>
                              <th style={{ width: '65px' }}>Qty</th>
                              <th style={{ width: '80px' }}>Span</th>
                              <th style={{ width: '80px' }}>Lift Ht</th>
                              <th style={{ width: '80px' }}>Bay Len</th>
                              <th style={{ width: '115px' }}>Unit Price (₹)</th>
                              <th style={{ width: '110px' }}>Total (₹)</th>
                              <th style={{ width: '32px' }} />
                            </tr>
                          </thead>
                          <tbody>
                            {sec.rows.map((r, rIdx) => (
                              <tr key={rIdx}>
                                <td>{rIdx + 1}</td>
                                <td>
                                  <input
                                    className="input-field"
                                    value={r.description}
                                    onChange={(e) => updateAreaRow(areaIdx, rIdx, 'description', e.target.value)}
                                    placeholder="Equipment description..."
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    min="1"
                                    className="input-field"
                                    value={r.qty}
                                    onChange={(e) => updateAreaRow(areaIdx, rIdx, 'qty', e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    className="input-field"
                                    value={r.span}
                                    onChange={(e) => updateAreaRow(areaIdx, rIdx, 'span', e.target.value)}
                                    placeholder="6.5m"
                                  />
                                </td>
                                <td>
                                  <input
                                    className="input-field"
                                    value={r.liftHeight}
                                    onChange={(e) => updateAreaRow(areaIdx, rIdx, 'liftHeight', e.target.value)}
                                    placeholder="6m"
                                  />
                                </td>
                                <td>
                                  <input
                                    className="input-field"
                                    value={r.bayLength}
                                    onChange={(e) => updateAreaRow(areaIdx, rIdx, 'bayLength', e.target.value)}
                                    placeholder="13.00"
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    className="input-field"
                                    value={r.unitPrice}
                                    onChange={(e) => updateAreaRow(areaIdx, rIdx, 'unitPrice', e.target.value)}
                                  />
                                </td>
                                <td style={{ fontWeight: 600, textAlign: 'right' }}>
                                  {formatINR((r.qty || 0) * (r.unitPrice || 0))}
                                </td>
                                <td>
                                  <button type="button" className="btn-icon-del" onClick={() => removeAreaRow(areaIdx, rIdx)}>✕</button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="totals-panel">
              <div className="totals-inputs">
                <div className="form-group">
                  <label className="form-label">Packing &amp; Forwarding (₹)</label>
                  <input type="number" className="input-field" value={packingForwarding} onChange={(e) => setPackingForwarding(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">GST Type</label>
                  <select className="select-field" value={gstType} onChange={(e) => setGstType(e.target.value)}>
                    <option value="CGST+SGST">CGST + SGST (Maharashtra)</option>
                    <option value="IGST">IGST (Out of State)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GST % &amp; Validity</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <input type="number" className="input-field" value={gstRate} onChange={(e) => setGstRate(e.target.value)} />
                    <input type="number" className="input-field" value={validityDays} onChange={(e) => setValidityDays(e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="totals-summary">
                <div className="summary-line">
                  <span>Basic Project Cost:</span>
                  <strong>{formatINR(subtotal)}</strong>
                </div>
                <div className="summary-line">
                  <span>Packing &amp; Forwarding:</span>
                  <strong>{formatINR(packingForwarding)}</strong>
                </div>
                <div className="summary-line">
                  <span>{gstType} ({gstRate}%):</span>
                  <strong>{formatINR(gstAmount)}</strong>
                </div>
                <div className="summary-line grand">
                  <span>Grand Total (Incl. GST):</span>
                  <strong>{formatINR(grandTotal)}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="info-card">
            <h3>Step 3B: Payment Terms, Delivery, Signatories &amp; ANNEXURE-STC</h3>

            <div className="form-row-2" style={{ marginBottom: '12px' }}>
              <div className="form-group">
                <label className="form-label">Payment Terms Preset (Multi-Option)</label>
                <select
                  className="select-field"
                  value={paymentTerm}
                  onChange={(e) => setPaymentTerm(e.target.value)}
                >
                  <option value="30% Advance with PO, 60% on stage-wise inspection, 10% against Proforma Invoice.">
                    30% Advance with PO, 60% Stage Inspection, 10% Proforma
                  </option>
                  <option value="40% Advance with PO, 50% before dispatch, 10% after commissioning.">
                    40% Advance, 50% Before Dispatch, 10% Commissioning
                  </option>
                  <option value="50% Advance with PO, 50% against Proforma Invoice before dispatch.">
                    50% Advance with PO, 50% Before Dispatch
                  </option>
                  <option value={DEFAULT_PAYMENT_TERM}>
                    100% Against Proforma Invoice Prior to Dispatch
                  </option>
                  <option value="100% within 30 days from date of delivery.">
                    100% Credit (30 Days from Delivery)
                  </option>
                </select>
                <input
                  className="input-field"
                  style={{ marginTop: '6px' }}
                  value={paymentTerm}
                  onChange={(e) => setPaymentTerm(e.target.value)}
                  placeholder="Edit payment terms..."
                />
              </div>

              <div className="form-group">
                <label className="form-label">Delivery Period / Days (Preset &amp; Editable)</label>
                <select
                  className="select-field"
                  value={deliveryTerm}
                  onChange={(e) => setDeliveryTerm(e.target.value)}
                >
                  <option value="2 to 3 weeks (15–21 days) from date of firm PO.">
                    2 to 3 weeks (15–21 Days) — Standard Hoist
                  </option>
                  <option value="4 to 6 weeks (30–45 days) from date of firm PO / GA approval.">
                    4 to 6 weeks (30–45 Days) — Custom Hoist / Jib
                  </option>
                  <option value="6 to 8 weeks from date of firm PO / GA approval.">
                    6 to 8 weeks (45–60 Days) — SGEOT / Gantry
                  </option>
                  <option value="8 to 12 weeks from date of firm PO / GA approval.">
                    8 to 12 weeks (60–90 Days) — DGEOT Heavy Crane
                  </option>
                </select>
                <input
                  className="input-field"
                  style={{ marginTop: '6px' }}
                  value={deliveryTerm}
                  onChange={(e) => setDeliveryTerm(e.target.value)}
                  placeholder="e.g. 4 weeks (30 days) from PO..."
                />
              </div>
            </div>

            <div className="form-row-3" style={{ marginBottom: '12px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Prepared By (Editable)</label>
                <input
                  className="input-field"
                  value={preparedBy}
                  onChange={(e) => setPreparedBy(e.target.value)}
                  placeholder="e.g. SSV / Aditya Sharma"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Technical Approved By</label>
                <input
                  className="input-field"
                  value={techApprovedBy}
                  onChange={(e) => setTechApprovedBy(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Quotation Approved By</label>
                <input
                  className="input-field"
                  value={quoteApprovedBy}
                  onChange={(e) => setQuoteApprovedBy(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Malgudi Scope</label>
                <textarea className="input-field textarea-field" rows={4} value={supplierScope} onChange={(e) => setSupplierScope(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Customer Scope (Note)</label>
                <textarea className="input-field textarea-field" rows={4} value={customerScope} onChange={(e) => setCustomerScope(e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">General Terms &amp; Conditions (ANNEXURE-STC)</label>
              <textarea className="input-field textarea-field" rows={5} value={commercialTerms} onChange={(e) => setCommercialTerms(e.target.value)} />
            </div>

            <div className="wizard-nav-footer">
              <button type="button" className="btn-secondary" onClick={goPrevStep}>
                ← Back: Technical &amp; Costing
              </button>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn-secondary" disabled={isSaving} onClick={handleSaveQuotation}>
                  💾 Save Draft
                </button>
                <button type="button" className="submit-btn" style={{ width: 'auto', padding: '11px 24px' }} onClick={goNextStep}>
                  Next: Final Full Quotation →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── WIZARD STEP 4: FINAL FULL QUOTATION (SAVE + PRINT/PDF) ── */}
      {subTab === 'builder' && step === 4 && (
        <div>
          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeIntroPage}
                  onChange={(e) => setIncludeIntroPage(e.target.checked)}
                />
                Include Intro Page (Page 1)
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeProductGalleryPage}
                  onChange={(e) => setIncludeProductGalleryPage(e.target.checked)}
                />
                Include Product Showcase Page (Page 2)
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={showDiagramInOffer}
                  onChange={(e) => setShowDiagramInOffer(e.target.checked)}
                />
                Show Schematic Diagram
              </label>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button type="button" className="btn-secondary" onClick={() => navigateToStep(3)}>
                ← Edit Commercials
              </button>
              <button type="button" className="btn-secondary" disabled={isSaving} onClick={handleSaveQuotation}>
                {isSaving ? 'Saving...' : '💾 Save Draft'}
              </button>
              <button type="button" className="btn-secondary" onClick={handlePrintWithQuoteTitle}>
                🖨️ Print / Save as PDF
              </button>
              <button type="button" className="submit-btn" style={{ width: 'auto', padding: '10px 20px' }} onClick={openShareModal}>
                📧 Send / Share Quotation
              </button>
            </div>
          </div>

          {showShareModal && (
            <div className="no-print modal-backdrop" onClick={() => setShowShareModal(false)}>
              <div className="share-modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="card-head-row" style={{ marginBottom: '12px' }}>
                  <h3 style={{ margin: 0 }}>📧 Send / Share Quotation via Email</h3>
                  <button type="button" className="btn-secondary" onClick={() => setShowShareModal(false)}>✕ Close</button>
                </div>

                <div className="alert-box alert-info" style={{ marginBottom: '12px', fontSize: '12px' }}>
                  Step 1: Click <strong>Save PDF ({previewData.quoteNumber}.pdf)</strong> below, then click <strong>Open Email Draft</strong> and attach the saved PDF.
                </div>

                <div className="form-group">
                  <label className="form-label">To (Customer Email)</label>
                  <input
                    className="input-field"
                    value={mailTo}
                    onChange={(e) => setMailTo(e.target.value)}
                    placeholder="customer@company.com"
                  />
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">CC (Default: Ravi Sir &amp; Mallesh Sir)</label>
                    <input
                      className="input-field"
                      value={mailCc}
                      onChange={(e) => setMailCc(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      BCC (Default: Sales Mail{leadOwner ? ` + ${leadOwner}` : ''})
                    </label>
                    <input
                      className="input-field"
                      value={mailBcc}
                      onChange={(e) => setMailBcc(e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email Subject (Includes Quotation No.)</label>
                  <input
                    className="input-field"
                    value={mailSubject}
                    onChange={(e) => setMailSubject(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Body</label>
                  <textarea
                    className="input-field textarea-field"
                    rows={10}
                    value={mailBody}
                    onChange={(e) => setMailBody(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      navigator.clipboard?.writeText(mailBody);
                      setStatusMessage({ type: 'info', text: 'Email body copied to clipboard.' });
                    }}
                  >
                    📋 Copy Body
                  </button>
                  <button type="button" className="btn-secondary" onClick={handlePrintWithQuoteTitle}>
                    📄 Save PDF ({previewData.quoteNumber}.pdf)
                  </button>
                  <button
                    type="button"
                    className="submit-btn"
                    style={{ width: 'auto', padding: '10px 20px' }}
                    disabled={isPreparingEmail || isSaving}
                    onClick={handleLaunchEmailDraft}
                  >
                    {isPreparingEmail ? '⏳ Generating PDF & Attaching...' : '✉️ Auto-Attach PDF & Open Outlook Draft'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={isSaving || isPreparingEmail}
                    onClick={markQuotationShared}
                  >
                    Mark as Shared
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Screenshot Drop / Paste / Upload Bar for Showcase & Offer Images */}
          <div className="no-print image-drop-bar">
            <div
              className="image-drop-zone"
              tabIndex={0}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                readImageFile(e.dataTransfer.files?.[0], setProductImageUrl);
              }}
              onPaste={(e) => handleImagePaste(e, setProductImageUrl)}
            >
              <div>
                <strong>🖼️ Main Offer Product Image</strong>
                <div style={{ fontSize: '11px', color: '#64748b' }}>
                  Drag &amp; drop image, click here &amp; press <strong>Ctrl+V</strong> (paste screenshot), or upload
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <label className="btn-secondary" style={{ fontSize: '11.5px', padding: '5px 10px', cursor: 'pointer' }}>
                  Upload
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => readImageFile(e.target.files?.[0], setProductImageUrl)} />
                </label>
                {productImageUrl && (
                  <button type="button" className="btn-secondary" style={{ fontSize: '11.5px', padding: '5px 8px' }} onClick={() => setProductImageUrl('')}>
                    ✕
                  </button>
                )}
              </div>
            </div>

            {includeProductGalleryPage && (
              <div
                className="image-drop-zone"
                tabIndex={0}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  readImageFile(e.dataTransfer.files?.[0], setGalleryImageUrl);
                }}
                onPaste={(e) => handleImagePaste(e, setGalleryImageUrl)}
              >
                <div style={{ flex: 1 }}>
                  <strong>🏭 Product Showcase Page Image</strong>
                  <input
                    className="input-field"
                    style={{ marginTop: '4px', padding: '4px 8px', fontSize: '11.5px' }}
                    value={galleryCaption}
                    onChange={(e) => setGalleryCaption(e.target.value)}
                    placeholder="Edit showcase caption..."
                  />
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <label className="btn-secondary" style={{ fontSize: '11.5px', padding: '5px 10px', cursor: 'pointer' }}>
                    Change
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => readImageFile(e.target.files?.[0], setGalleryImageUrl)} />
                  </label>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '11.5px', padding: '5px 8px' }}
                    onClick={() => setGalleryImageUrl('/malgudi-products-collage.jpg')}
                    title="Reset to default product collage"
                  >
                    ↺
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="print-sheet" ref={printSheetRef}>
            {includeIntroPage && (
              <div className="print-intro-page print-page-bordered">
                <div className="intro-top-bar">
                  <div className="intro-logo-wrap">
                    <img className="print-malgudi-letterhead" src="/malgudi-letterhead.png" alt="Malgudi Cranes and Equipments Pvt. Ltd." />
                  </div>
                  <div className="intro-address">
                    <div>📍 Plot No. 238, Sector No. 7, PCNTDA, Bhosari, PUNE - 411026</div>
                    <div style={{ marginTop: '4px', fontWeight: 600 }}>{previewData.quoteDate}</div>
                  </div>
                </div>

                <div className="intro-company-banner">
                  MALGUDI CRANES AND EQUIPMENTS PRIVATE LTD
                </div>
                <div style={{ fontSize: '11px', color: '#4b5563', marginBottom: '14px' }}>
                  📍 Plot No. 238, Sector No. 7, PCNTDA, Bhosari, PUNE - 411026 | Ph: +91 8956947817 | sales@malgudicranes.com
                </div>

                <h3 className="intro-heading">INTRODUCTION</h3>
                <p className="intro-para">
                  <strong>Malgudi Cranes and Equipments Pvt. Ltd.</strong>, established in 2003 (formerly known as Malgudi Associates), is a trusted name in the field of lifting and material handling solutions. With over two decades of expertise, we have evolved into a precision-driven manufacturer and supplier, committed to delivering safe, reliable, and efficient crane systems tailored to industrial needs.
                </p>

                <div className="intro-two-col">
                  <div>
                    <h4 className="intro-subheading">Our Product Portfolio Includes:</h4>
                    <ul className="intro-list">
                      <li>EOT Cranes (Single / Double Girder)</li>
                      <li>Jib Cranes (Pillar / Wall Mounted)</li>
                      <li>Goliath &amp; Gantry Cranes</li>
                      <li>Underslung Cranes, KBK/LCS Modular Systems, Manipulators</li>
                      <li>Customized Material Handling Solutions</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="intro-subheading">Each of Our Solutions is Backed By:</h4>
                    <ul className="intro-list">
                      <li>✔ Precision engineering and adherence to IS/ISO standards.</li>
                      <li>✔ In-house design &amp; fabrication capabilities.</li>
                      <li>✔ Comprehensive installation, testing, and commissioning support.</li>
                      <li>✔ Commitment to after-sales service and AMC support.</li>
                    </ul>
                  </div>
                </div>

                <p className="intro-para">
                  We assure you of our dedication to quality, safety, and timely delivery, while ensuring value-driven solutions aligned with your operational requirements.
                </p>

                <h3 className="intro-heading" style={{ marginTop: '16px' }}>Our Success Story</h3>
                <p className="intro-para">
                  Founded in 2003 as M/s Malgudi Associates, we began our journey with a vision to serve industries with innovative lifting and material handling systems. In 2023, we transformed into <strong>Malgudi Cranes &amp; Equipment Pvt. Ltd.</strong>, strengthening our presence as a registered MSME (Udyam Reg. No.: <strong>UDYAM-MH-26-0869153</strong>) and expanding our offerings with advanced technologies.
                </p>

                <h4 className="intro-subheading">Over the Years, We Have:</h4>
                <ul className="intro-list">
                  <li>Successfully delivered cranes and hoists across multiple industries.</li>
                  <li>Built long-standing relationships with clients through service reliability.</li>
                  <li>Established a skilled engineering and service team to ensure end-to-end execution.</li>
                  <li>Achieved compliance with statutory registrations (Udyam, GST, PAN, ESIC).</li>
                </ul>

                <p className="intro-quote">
                  Our growth story reflects our dedication to engineering excellence, safety, and customer satisfaction.
                </p>

                {renderQuotationFooter()}
              </div>
            )}

            {includeProductGalleryPage && (
              <div className="print-gallery-page print-page-bordered">
                <div className="print-letterhead print-letterhead-compact">
                  <div className="print-letterhead-brand">
                    <img className="print-malgudi-letterhead" src="/malgudi-letterhead.png" alt="Malgudi Cranes and Equipments Pvt. Ltd." />
                  </div>
                  <div className="print-letterhead-addr" style={{ fontSize: '9.5px' }}>
                    <div>Plot No. 238, Sector No. 7, PCNTDA, Bhosari, Pune - 411026 | sales@malgudicranes.com</div>
                    <div>Offer Ref: <strong>{previewData.quoteNumber}</strong></div>
                  </div>
                </div>

                <h4 style={{ textAlign: 'center', color: '#1e3a8a', margin: '8px 0 6px', fontSize: '14px', letterSpacing: '0.5px' }}>
                  OUR PRODUCTS &amp; MANUFACTURING SHOWCASE
                </h4>
                <p style={{ textAlign: 'center', fontSize: '11px', color: '#475569', margin: '0 0 10px' }}>
                  {galleryCaption}
                </p>

                <div
                  className="print-gallery-img-wrap"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    readImageFile(e.dataTransfer.files?.[0], setGalleryImageUrl);
                  }}
                >
                  {galleryImageUrl && (
                    <img src={galleryImageUrl} alt="Malgudi Products Showcase" className="print-gallery-img" />
                  )}
                </div>

                {renderQuotationFooter()}
              </div>
            )}

            <div className="print-main-offer-page print-page-bordered">
              <div className="print-letterhead">
                <div className="print-letterhead-brand">
                  <img className="print-malgudi-letterhead" src="/malgudi-letterhead.png" alt="Malgudi Cranes and Equipments Pvt. Ltd." />
                </div>
                <div className="print-letterhead-addr">
                  <div style={{ fontWeight: 700, color: '#1e3a8a', fontSize: '12px' }}>MALGUDI CRANES AND EQUIPMENTS PVT. LTD.</div>
                  <div>Plot No. 238, Sector No. 7, PCNTDA, Bhosari, Pune - 411026 | UDYAM-MH-26-0869153</div>
                  <div>Sales Dept: +91 8956947817 | sales@malgudicranes.com</div>
                </div>
              </div>

              <div className="print-quotation-title-banner">
                <div className="print-quotation-heading">QUOTATION</div>
                <div className="print-quotation-ref-bar">
                  <span>REF: <strong>{previewData.quoteNumber}</strong></span>
                  <span>Date: <strong>{previewData.quoteDate}</strong></span>
                  <span>Validity: <strong>{previewData.validityDays} Days</strong></span>
                </div>
              </div>

              <div className="print-customer">
                <div>
                  <strong>To,</strong><br />
                  <strong>{previewData.customerName}</strong><br />
                  {previewData.customerAddress && (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{previewData.customerAddress}</div>
                  )}
                  <div>{[previewData.customerLocation, previewData.customerState].filter(Boolean).join(', ')}</div>
                  {previewData.contactPerson && <>Kind Attn: {previewData.contactPerson}<br /></>}
                  {previewData.customerPhone && (
                    <div>
                      Contact:{' '}
                      <a href={`tel:${String(previewData.customerPhone).replace(/\s+/g, '')}`} style={{ color: '#1d4ed8', textDecoration: 'none' }}>
                        {previewData.customerPhone}
                      </a>
                    </div>
                  )}
                  {previewData.customerEmail && (
                    <div>
                      Email:{' '}
                      <a href={`mailto:${previewData.customerEmail}`} style={{ color: '#1d4ed8', textDecoration: 'underline' }}>
                        {previewData.customerEmail}
                      </a>
                    </div>
                  )}
                  {enquiryDate && (
                    <div style={{ marginTop: '3px', fontSize: '11.5px', color: '#334155' }}>
                      <strong>Enquiry Date:</strong> {enquiryDate}
                    </div>
                  )}
                </div>
              </div>

              <div className="print-subject">
                <strong>Sub:</strong> {printedSubject}
              </div>

              <p style={{ fontSize: '12px', marginBottom: '10px', lineHeight: 1.55 }}>
                Dear Sir,<br />
                {isKbkOffer
                  ? <>We thank you for your enquiry for supply of KBK System and Support Structure.</>
                  : <>We thank you for your enquiry for <strong>{previewData.productType}</strong>.</>} Based on the details of your enquiry, we have considered your specific requirements and are pleased to submit our detailed techno-commercial offer as per the enclosed <strong>ANNEXURE-1 (TD)</strong> &amp; <strong>ANNEXURE-STC</strong>.
              </p>

              {productImageUrl && (
                <div className="print-product-image-box">
                  <div className="print-product-image-caption">
                    Product Visual Reference — {previewData.productType}
                  </div>
                  <img src={productImageUrl} alt={previewData.productType} className="print-product-image" />
                </div>
              )}

              {showDiagramInOffer && (
                <EquipmentDiagram
                  productType={previewData.productType}
                  capacity={parseTechnicalSheets(previewData.technicalSpecsJson).rfqInputs?.cap ?? calcCap}
                  span={calcSpan}
                  hol={calcHol}
                  hoistMake={calcHoistMake}
                  compact
                />
              )}

              <table className="print-table" style={{ marginTop: '10px' }}>
                <thead>
                  <tr>
                    <th style={{ width: '25%' }}>ANNEXURES</th>
                    <th>DESCRIPTION</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>1. TD</strong></td>
                    <td>Detailed offer, covering technical details ({previewData.productType})</td>
                  </tr>
                  <tr>
                    <td><strong>2. PRICE &amp; STC</strong></td>
                    <td>Commercial Price Schedule, Scope of Supply &amp; General Standard Terms and Conditions</td>
                  </tr>
                </tbody>
              </table>

              <p style={{ fontSize: '11.5px', marginTop: '12px', lineHeight: 1.5 }}>
                The above two Annexures form an integral part of our offer. We shall be at your disposal for any technical / commercial clarification and/or information with respect to this offer.
              </p>

              <div className="print-sales-signoff">
                <div>Thank you,</div>
                <div>Yours truly,</div>
                <div className="print-sales-company">Malgudi Cranes and Equipments Private Limited</div>
                <div className="print-sales-dept">SALES DEPARTMENT</div>
                <div>Contact no: <a href="tel:+918956947817" style={{ color: '#0f172a', textDecoration: 'none' }}>+91 8956947817</a></div>
                <div><a href="mailto:sales@malgudicranes.com" style={{ color: '#1d4ed8', textDecoration: 'underline' }}>sales@malgudicranes.com</a></div>
              </div>
              {renderQuotationFooter()}
            </div>

            {printTechnicalSheets.map((sheet, index) => (
            <div key={index} className="print-tech-page print-page-bordered">
              <div className="print-letterhead print-letterhead-compact">
                <div className="print-letterhead-brand">
                  <img className="print-malgudi-letterhead" src="/malgudi-letterhead.png" alt="Malgudi Cranes and Equipments Pvt. Ltd." />
                </div>
                <div className="print-letterhead-addr" style={{ fontSize: '9.5px' }}>
                  <div>Plot No. 238, Sector No. 7, PCNTDA, Bhosari, Pune - 411026 | sales@malgudicranes.com</div>
                  <div>REF: <strong>{previewData.quoteNumber}</strong> | Date: {previewData.quoteDate}</div>
                </div>
              </div>
              <h4 style={{ marginTop: '6px' }}>ANNEXURE – 1{printTechnicalSheets.length > 1 ? `.${index + 1}` : ''} : TECHNICAL SPECIFICATIONS ({sheet.title.trim() || `Technical Sheet ${index + 1}`})</h4>
              {renderTechnicalTable(sheet)}
              <div className="print-annexure-images" style={{
                '--annexure-image-height': (sheet.requirements ?? [sheet]).some((entry) => entry.specs.length > 17) ? '57mm' : '93mm'
              }}>
                {(sheet.requirements ?? [sheet]).map((requirement, imageIndex) => requirement.image && (
                  <figure key={imageIndex}>
                    {sheet.requirements && <figcaption>{imageIndex === 0 ? 'Requirement 1' : requirement.title || `Requirement ${imageIndex + 1}`}</figcaption>}
                    <img src={requirement.image} alt="Technical annexure reference" />
                  </figure>
                ))}
              </div>
              {renderQuotationFooter()}
            </div>
            ))}

            <div className="print-commercial-page print-page-bordered">
              {renderCommercialLetterhead()}
              <h4 style={{ marginTop: '6px' }}>SCOPE &amp; COMMERCIAL PRICE SCHEDULE</h4>
              {commercialScreenshotUrl && (
                <div className="print-product-image-box" style={{ marginBottom: '10px' }}>
                  <img src={commercialScreenshotUrl} alt="Commercial Schedule" style={{ width: '100%', maxHeight: '150mm', objectFit: 'contain' }} />
                </div>
              )}
              {priceMode === 'multi' && Array.isArray(areaSections) && areaSections.length > 0 ? (
                <div>
                  {areaSections.map((sec, aIdx) => {
                    const secTotal = sec.rows.reduce((s, r) => s + (r.qty || 0) * (r.unitPrice || 0), 0);
                    return (
                      <table key={aIdx} className="print-table print-multi-area-table" style={{ marginBottom: '10px' }}>
                        <thead>
                          <tr>
                            <th colSpan="8" style={{ textAlign: 'center', background: '#ffffff', color: '#0f172a', fontWeight: 800, fontSize: '12px' }}>
                              {sec.areaName}
                            </th>
                          </tr>
                          <tr className="print-commercial-heading">
                            <th style={{ width: '5%' }}>SL NO</th>
                            <th>EOT Crane Option</th>
                            <th style={{ width: '7%', textAlign: 'center' }}>Qty (No&apos;s)</th>
                            <th style={{ width: '9%', textAlign: 'center' }}>Span length (mtr)</th>
                            <th style={{ width: '9%', textAlign: 'center' }}>Lift Height (mtr)</th>
                            <th style={{ width: '8%', textAlign: 'center' }}>Bay Length</th>
                            <th style={{ width: '13%', textAlign: 'right' }}>Unit price (Rs.)</th>
                            <th style={{ width: '13%', textAlign: 'right' }}>Total Price (Rs.)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sec.rows.map((r, rIdx) => (
                            <tr key={rIdx}>
                              <td style={{ textAlign: 'center' }}>{rIdx + 1}</td>
                              <td>{r.description}</td>
                              <td style={{ textAlign: 'center', fontWeight: 600 }}>{r.qty}</td>
                              <td style={{ textAlign: 'center' }}>{r.span || '-'}</td>
                              <td style={{ textAlign: 'center' }}>{r.liftHeight || '-'}</td>
                              <td style={{ textAlign: 'center' }}>{r.bayLength || '-'}</td>
                              <td style={{ textAlign: 'right' }}>{formatINR(r.unitPrice)}</td>
                              <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatINR((r.qty || 0) * (r.unitPrice || 0))}</td>
                            </tr>
                          ))}
                          <tr className="print-project-cost" style={{ fontWeight: 700 }}>
                            <td colSpan="7" style={{ textAlign: 'center' }}>PROJECT COST</td>
                            <td style={{ textAlign: 'right' }}>{formatINR(secTotal)}</td>
                          </tr>
                        </tbody>
                      </table>
                    );
                  })}
                  <table className="print-table">
                    <tbody>
                      <tr className="print-project-cost">
                        <td style={{ textAlign: 'right', width: '78%' }}><strong>COMBINED PROJECT COST (Basic Ex-Works)</strong></td>
                        <td style={{ textAlign: 'right' }}><strong>{formatINR(previewData.subtotal)}</strong></td>
                      </tr>
                      {Number(previewData.packingForwarding) > 0 && (
                        <tr>
                          <td style={{ textAlign: 'right' }}>Packing &amp; Forwarding</td>
                          <td style={{ textAlign: 'right' }}>{formatINR(previewData.packingForwarding)}</td>
                        </tr>
                      )}
                      <tr>
                        <td style={{ textAlign: 'right' }}>{previewData.gstType} @ {previewData.gstRate}%</td>
                        <td style={{ textAlign: 'right' }}>{formatINR(previewData.gstAmount)}</td>
                      </tr>
                      <tr style={{ background: '#f3f4f6', fontWeight: 700 }}>
                        <td style={{ textAlign: 'right' }}>GRAND TOTAL (Incl. GST)</td>
                        <td style={{ textAlign: 'right' }}>{formatINR(previewData.grandTotal)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              ) : (
            <table className="print-table">
              <thead>
                <tr className="print-commercial-heading">
                  <th>Sr</th>
                  <th>Description</th>
                  <th>Qty</th>
                  <th>UOM</th>
                  <th style={{ textAlign: 'right' }}>Rate (₹)</th>
                  <th style={{ textAlign: 'right' }}>Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                {printCommercialItems.map((it, idx) => (
                  <React.Fragment key={idx}>
                    {it.area && it.area !== printCommercialItems[idx - 1]?.area && (
                      <tr className="technical-scope-row">
                        <th colSpan="6">{it.area}</th>
                      </tr>
                    )}
                    <tr>
                      <td>{idx + 1}</td>
                      <td>
                        <strong>{it.printName}</strong>
                        {it.description && <div style={{ fontSize: '11px', color: '#4b5563' }}>{it.description}</div>}
                      </td>
                      <td>{it.quantity}</td>
                      <td>{it.unit}</td>
                      <td style={{ textAlign: 'right' }}>{formatINR(it.unitPrice)}</td>
                      <td style={{ textAlign: 'right' }}>{formatINR(it.lineTotal ?? it.quantity * it.unitPrice)}</td>
                    </tr>
                  </React.Fragment>
                ))}
                <tr className="print-project-cost">
                  <td colSpan="5" style={{ textAlign: 'right' }}><strong>PROJECT COST (Basic Ex-Works)</strong></td>
                  <td style={{ textAlign: 'right' }}><strong>{formatINR(previewData.subtotal)}</strong></td>
                </tr>
                {Number(previewData.packingForwarding) > 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'right' }}>Packing &amp; Forwarding</td>
                    <td style={{ textAlign: 'right' }}>{formatINR(previewData.packingForwarding)}</td>
                  </tr>
                )}
                <tr>
                  <td colSpan="5" style={{ textAlign: 'right' }}>
                    {previewData.gstType} @ {previewData.gstRate}%
                  </td>
                  <td style={{ textAlign: 'right' }}>{formatINR(previewData.gstAmount)}</td>
                </tr>
                <tr style={{ background: '#f3f4f6', fontWeight: 700 }}>
                  <td colSpan="5" style={{ textAlign: 'right' }}>GRAND TOTAL (Incl. GST)</td>
                  <td style={{ textAlign: 'right' }}>{formatINR(previewData.grandTotal)}</td>
                </tr>
              </tbody>
            </table>
              )}

            <div className="print-scope-sections">
              <div>
                <h4>OUR SCOPE</h4>
                <pre className="print-pre">{previewData.supplierScope}</pre>
              </div>
              <div>
                <h4>NOTE (CUSTOMER SCOPE)</h4>
                <pre className="print-pre">{previewData.customerScope}</pre>
              </div>
            </div>

              {renderQuotationFooter()}
            </div>
            <div className="print-terms-page print-page-bordered">
              {renderCommercialLetterhead()}
              <h4 className="print-stc-title">Annexure STC</h4>
              <div className="print-stc-customer">{previewData.customerName || 'Customer Name'}</div>
              <dl className="print-stc-details">
                <div>
                  <dt>Customer enquiry date</dt>
                  <dd>{enquiryDate || 'Not recorded'}</dd>
                </div>
                <div>
                  <dt>Offer number</dt>
                  <dd>{previewData.quoteNumber}</dd>
                </div>
              </dl>
              <h4 className="print-stc-terms-heading">General Terms and Conditions</h4>
              <div className="print-terms-copy">
                {formatPaymentTerms(previewData.commercialTerms).split(/\r?\n/).filter((line) => line.trim())
                  .map((line, index) => <p key={index}>{line}</p>)}
              </div>

              <div className="print-terms-signoff">

              <div className="print-mutual-agreement">
                <div><strong>Payment terms to be discussed &amp; mutually agreed between:</strong></div>
                <div style={{ color: '#b91c1c', fontWeight: 700, marginTop: '3px' }}>
                  MALGUDI CRANES AND EQUIPMENTS PRIVATE LIMITED <span style={{ color: '#0f172a', fontWeight: 500 }}>AND</span> {String(previewData.customerName || 'CUSTOMER').toUpperCase()}
                </div>
              </div>

              <div className="print-sales-signoff" style={{ marginTop: '10px' }}>
                <div className="print-sales-company">Malgudi Cranes and Equipments Private Limited</div>
                <div className="print-sales-dept">SALES DEPARTMENT</div>
                <div>Contact no: +91 8956947817 | sales@malgudicranes.com</div>
              </div>

              <div className="print-footer">
                <div><strong>PREPARED BY:</strong> {preparedBy || previewData.createdBy || userSession.name}</div>
                <div><strong>TECHNICAL APPROVED BY:</strong> {techApprovedBy || 'MBK'}</div>
                <div><strong>QUOTATION APPROVED BY:</strong> {quoteApprovedBy || 'MALLESH B K'}</div>
              </div>
              </div>
              {renderQuotationFooter()}
            </div>
          </div>
        </div>
      )}

      {/* ── SAVED QUOTATIONS TAB ── */}
      {subTab === 'saved' && (
        <div className="info-card">
          <h3>📂 Saved Quotations — {userSession.companyName}</h3>
          {savedQuotes.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: '14px' }}>
              No quotations saved yet for this company. Create one from the Quotation Wizard!
            </p>
          ) : (
            <div className="table-scroll">
              <table className="quotes-table">
                <thead>
                  <tr>
                    <th>Offer Ref</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Product</th>
                    <th>Basic Total</th>
                    <th>Grand Total</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {savedQuotes.map((q) => (
                    <tr key={q.id || q.quoteNumber}>
                      <td style={{ fontFamily: 'monospace', color: '#93c5fd' }}>{q.quoteNumber}</td>
                      <td>{q.quoteDate}</td>
                      <td>
                        <strong>{q.customerName}</strong>
                        <div style={{ fontSize: '11px', color: '#9ca3af' }}>{q.customerLocation}</div>
                      </td>
                      <td>{q.productType}</td>
                      <td>{formatINR(q.subtotal)}</td>
                      <td><strong>{formatINR(q.grandTotal)}</strong></td>
                      <td><span className="badge-pill">{q.status}</span></td>
                      <td>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => openSavedQuoteInStep4(q)}
                        >
                          View / Print
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ marginLeft: '6px', color: '#b91c1c' }}
                          disabled={deletingQuote !== null || q.id == null}
                          onClick={() => deleteSavedQuote(q)}
                        >
                          {deletingQuote === q.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
