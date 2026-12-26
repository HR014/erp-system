import { isDirectQuotation, newDirectReference } from './quotationReference';
import {
  mergeTechnicalBayValues,
  parseTechnicalBayMatrix,
} from "../data/technicalBayImport";
import { parseBayCostingSchedule } from "../data/bayCostingImport";
import {
  parseTableTextAndHtml,
  parseCommercialTableRows,
} from "../data/commercialTableParser";
import WorkingCostTable, { eotWorkingRows } from "./WorkingCostTable";
import { fitTechnicalAnnexures, measureBayPages } from "./fitTechnicalAnnexures";
import { getHubApiBase, getHubPort, hubFetch, openHubFile, isErpDemoMode } from "../utils/hubConfig";
import TechnicalAnnexureImage from "./TechnicalAnnexureImage";
import WordDownloadButton from "./WordDownloadButton";
import { HoistImageSync, markSavedHoistSheet } from "./HoistImages";
import { hoistReferenceImage } from "../data/hoistImages";
import { withHoistMounting } from "../data/hoistMounting";
import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import html2pdf from "html2pdf.js";
import * as XLSX from "xlsx";
import RateSheetPanel from "./RateSheetPanel";
import EquipmentDiagram from "./EquipmentDiagram";
import {
  craftsmanChain,
  getQuotationHoistOptions,
  getSavedHoistRates,
  resolveHoistFromSpecs,
  saveCustomHoistRates,
} from "../data/quotationHoists";
import {
  computeKbkCostingSheet,
  DEFAULT_KBK_RATES,
} from "../data/eotCostingMaster";
import {
  generateDgeotTechnicalSheet,
  generateLcsTechnicalSheet,
  generateSgeotTechnicalSheet,
  isTechRefSupportedProduct,
  parseTonCapacity,
  resolveDefaultHoistOption,
} from "../data/technicalSheetRef";
import {
  emptyRfqInputs,
  parseHoistCapacityTonnes,
  readQuotationRfq,
} from "../data/quotationRfq";
import {
  DEFAULT_RATE_SHEETS,
  getModuleKeyForProduct,
  loadStoredRateSheets,
  resolveRateSheets,
} from "../data/rateSheetDefaults";
import {
  PRODUCT_TYPES,
  SERVICE_QUOTATION_FORMATS,
  formatDisplayDate,
  CRANE_TEMPLATES,
  GANTRY_ISMB_RATES,
  RAIL_RATES,
  BUSBAR_RATES,
  calculateEotCosting,
  findMatchingQuotations,
  formatMalgudiQuoteNo,
  buildHoistSpecs,
  isModularCrane,
  DEFAULT_SUPPLIER_SCOPE,
  eotPanelChoice,
  DEFAULT_CUSTOMER_SCOPE,
  DEFAULT_COMMERCIAL_TERMS,
  DEFAULT_PAYMENT_TERM,
  DEFAULT_DELIVERY_TERM,
  formatPaymentTerms,
  readPaymentTerm,
  FALLBACK_LEADS,
  normalizeProductCategory,
  matchesProductFilter,
} from "../data/craneTemplates";
import { getJibDetailsText, getJibCostInputs, findJibItemIndex } from "../data/jibSummary";
import { buildJibSheet, dropGaDetails, missingJibChoices, readJibSheet, refillJibSheet } from "../data/jibSheet";
import JibCostPanel from "./JibCostPanel";
import SparePartsPicker, { loadPriceCatalog, savedMargin } from "./SparePartsPicker";
import { addSpareLines, linesFromHub } from "../data/spareParts";
import MergedRfqCosting from "./MergedRfqCosting";
import { findLinkedLead, isRowOf, leadPatchFromQuotation, mergedInputs, mergedRef, mergedTitle, rfqDifferences, splitQuotationValue } from "../data/mergedRfq";

const eotScopeItems = [
  {
    key: "includeRail",
    label: "Runway Rail",
    pattern: /^(?:supply of )?(?:runway )?rail\b/i,
  },
  {
    key: "includeBusbar",
    label: "DSL Bus Bar",
    pattern: /^(?:supply of )?(?:(?:shrouded|dsl) )?bus\s*bar\b/i,
  },
  {
    key: "includeGantry",
    label: "Gantry Girder",
    pattern:
      /^(?:(?:design, manufactur(?:e|ing) (?:and|&) )?supply of )?gantry girder\b/i,
  },
];

const eotSupplyFromItems = (items = []) =>
  Object.fromEntries(
    eotScopeItems.map(({ key, pattern }) => [
      key,
      items.some((item) => pattern.test(item.itemName || "")),
    ]),
  );

function readSavedAreaSections(items) {
  const sections = new Map();
  for (const item of items) {
    const match = /^\[([^\]]+)\]\s+(.+)$/s.exec(item.itemName || "");
    if (!match) return [];
    const [, areaName, description] = match;
    const detail = String(item.description || "");
    const dimension = (label) =>
      detail
        .match(new RegExp("(?:^|\\|\\s*)" + label + ":\\s*([^|]+)"))?.[1]
        ?.trim() || "";
    if (!sections.has(areaName)) sections.set(areaName, { areaName, rows: [] });
    sections.get(areaName).rows.push({
      description,
      qty: item.quantity,
      uom: item.unit,
      span: dimension("Span"),
      liftHeight: dimension("HOL"),
      bayLength: dimension("Bay"),
      unitPrice: item.unitPrice,
    });
  }
  return [...sections.values()];
}

const isTechnicalZero = (value) =>
  /^[-+]?0+(?:\.0+)?(?:\s*(?:%|mm|cm|m|mtr|meters?|kg|t|ton|mt|nos?\.?|kw|m\/min))?$/i.test(
    String(value ?? "").trim(),
  );

const technicalValue = (value) => (isTechnicalZero(value) ? "N/A" : value);

const rfqValue = (value, unit) =>
  value === "" ? "" : technicalValue(unit ? `${value} ${unit}` : String(value));

const hubApi = getHubApiBase();

const normalizeQuoteNumber = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

// Older browser-only records used timestamps for IDs.
const isLocalQuote = (quote) =>
  quote?.savedLocally === true || Number(quote?.id) >= 1_000_000_000_000;

const formatINR = (num) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(num) || 0);
};

const formatQuoteMoney = (num, currency = "INR", fxRate = 85) => {
  const n = Number(num) || 0;
  if (currency === "USD") {
    const rate = Number(fxRate) > 0 ? Number(fxRate) : 85;
    const usd = n / rate;
    const hasCents = Math.abs(usd - Math.round(usd)) >= 0.005;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: hasCents ? 2 : 0,
    }).format(usd);
  }
  return formatINR(n);
};

const WIZARD_STEPS = [
  { num: 1, title: "RFQ & Customer Sheet", subtitle: "Lead & Equipment" },
  { num: 2, title: "Technical & Costing", subtitle: "Specs & Reference" },
  { num: 3, title: "Commercials & STC", subtitle: "Price, Scope & Terms" },
  { num: 4, title: "Final Quotation", subtitle: "Full Offer & PDF" },
];

export default function QuotationBuilder({
  userSession,
  initialLead,
  initialWorking,
}) {
  const profile = userSession.companyProfile || {};
  const isMalgudi = userSession.companyCode === "MCE-CRANES";
  const rawCompanyName =
    profile.name ||
    userSession.companyName ||
    (isMalgudi ? "Malgudi Cranes and Equipments Pvt. Ltd." : "Company");
  const companyName = isMalgudi
    ? rawCompanyName.replace(/\bmag(?:l?udi|udi)\b/gi, "Malgudi")
    : rawCompanyName;
  const letterhead =
    profile.letterhead || (isMalgudi ? "/malgudi-letterhead.png" : "");
  const companyAddress =
    profile.address ||
    (isMalgudi
      ? "Plot No. 238, Sector No. 7, PCNTDA, Bhosari, Pune - 411026"
      : profile.city);
  const companyEmail =
    profile.email || (isMalgudi ? "sales@malgudicranes.com" : "");
  const companyPhone = isMalgudi ? "+91 89569 47817" : profile.phone || "";
  const companyWebsite =
    profile.website || (isMalgudi ? "www.malgudicranes.com" : "");
  const registration =
    profile.taxRegistration || (isMalgudi ? "UDYAM-MH-26-0869153" : "");
  const companyContact = [companyPhone, companyEmail]
    .filter(Boolean)
    .join(" | ");
  const compactCompanyContact = [companyAddress, companyEmail]
    .filter(Boolean)
    .join(" | ");
  const useDefaultMalgudiRecipients = isMalgudi;
  const companyEmails = isMalgudi
    ? Array.from(
        new Set(
          [
            "mallesh@malgudicranes.com",
            "ravikumar@malgudicranes.com",
            companyEmail,
          ].filter(Boolean),
        ),
      )
    : [companyEmail].filter(Boolean);
  const defaultGallery = isMalgudi ? "/malgudi-products-collage.jpg" : "";
  const [subTab, setSubTab] = useState("builder"); // 'builder' | 'saved'
  const [step, setStep] = useState(1); // 1 | 2 | 3 | 4
  const [leads, setLeads] = useState([]);
  const [leadsSource, setLeadsSource] = useState("loading");
  const [selectedLeadIdx, setSelectedLeadIdx] = useState("");
  const [showLinkedRfqModal, setShowLinkedRfqModal] = useState(false);
  const [srSearchInput, setSrSearchInput] = useState("");

  // Step 1: RFQ & Customer state
  const [quoteMode, setQuoteMode] = useState("new"); // 'new' | 'revise'
  const [revNo, setRevNo] = useState(0);
  const [reviseSearch, setReviseSearch] = useState("");
  const [customQuoteNumber, setCustomQuoteNumber] = useState(() =>
    formatMalgudiQuoteNo({
      seqNo: 610,
      revNo: 0,
      customerName: "CUSTOMER",
      productType: "Single Girder EOT (SGEOT)",
      capacity: 5,
    }),
  );
  const [isQuoteNoEdited, setIsQuoteNoEdited] = useState(false);
  const [salesCompanies, setSalesCompanies] = useState([]);
  const [showCompanyPopup, setShowCompanyPopup] = useState(false);

  const directRef = useRef(null);
  const lastSyncErrorRef = useRef("");
  const [shareModalError, setShareModalError] = useState("");
  const [savedSearch, setSavedSearch] = useState("");
  const [savedStatusFilter, setSavedStatusFilter] = useState("ALL");
  const [savedProductFilter, setSavedProductFilter] = useState("ALL");
  const [savedSourceFilter, setSavedSourceFilter] = useState("ALL");
  const [savedSort, setSavedSort] = useState("DATE_DESC");
  const [uploadMissingModal, setUploadMissingModal] = useState(null);
  const [folderQuotesInfo, setFolderQuotesInfo] = useState({ dir: "", files: [] });
  const [syncingFolder, setSyncingFolder] = useState(false);

  const loadFolderQuotations = async () => {
    try {
      const isSvc = userSession?.role === "ROLE_SERVICE";
      const res = await hubFetch(`${hubApi}/admin/quotation-folders/list?category=${isSvc ? "SERVICE" : "SALES"}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setFolderQuotesInfo({ dir: data.dir || "", files: Array.isArray(data.files) ? data.files : [] });
      }
    } catch {}
  };

  useEffect(() => {
    if (subTab === "saved") loadFolderQuotations();
  }, [subTab, userSession?.role]);

  const syncMissingFromFolder = async (missingFiles) => {
    if (!missingFiles.length || syncingFolder) return;
    setSyncingFolder(true);
    let added = 0;
    try {
      for (const f of missingFiles) {
        const pRes = await hubFetch(`${hubApi}/admin/quotation-folders/parse-file`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: f.fileName, category: isServiceRole ? "SERVICE" : "SALES" }),
        });
        if (!pRes.ok) continue;
        const parsed = await pRes.json();
        const prod = normalizeProductCategory(parsed.productCode, parsed.subject);
        const convertedItems = Array.isArray(parsed.items) && parsed.items.length > 0
          ? parsed.items
          : [{ itemName: `Supply of ${prod}`, description: parsed.quoteNumber, quantity: 1, unit: "NOS", unitPrice: parsed.basicTotal || 0 }];
        const convertedSpecsJson = (Array.isArray(parsed.specs) && parsed.specs.length > 0) || parsed.rfqDate
          ? JSON.stringify({
              specs: parsed.specs || [],
              rfqDate: parsed.rfqDate || "",
              rfqInputs: parsed.rfqInputs || {},
              importedFromPdf: true,
            })
          : undefined;
        const qRes = await fetch("/api/quotations", {
          method: "POST",
          headers: { ...authorization, "Content-Type": "application/json" },
          body: JSON.stringify({
            companyId: userSession.companyId,
            quoteNumber: parsed.quoteNumber,
            customerName: parsed.customerName || "CUSTOMER",
            customerLocation: parsed.customerLocation || "",
            contactPerson: parsed.contactPerson || "",
            customerEmail: parsed.customerEmail || "",
            quotationCategory: isServiceRole || prod === "Service" ? "SERVICE" : "SALES",
            productType: prod,
            quoteDate: parsed.quoteDate || new Date().toISOString().slice(0, 10),
            gstType: "IGST",
            gstRate: 18,
            status: "SENT",
            createdBy: parsed.preparedBy || userSession.name || "Admin",
            subject: parsed.subject || `Offer for supply of ${prod}`,
            ...(convertedSpecsJson ? { technicalSpecsJson: convertedSpecsJson } : {}),
            items: convertedItems,
          }),
        });
        if (qRes.ok) {
          const created = await qRes.json();
          setSavedQuotes((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
          added++;
        }
      }
      setStatusMessage({ type: "info", text: `Synced ${added} quotation(s) from ${folderQuotesInfo.dir || "quotation folder"} into ERP.` });
    } catch (err) {
      setStatusMessage({ type: "danger", text: err.message || "Could not sync missing quotations from folder." });
    } finally {
      setSyncingFolder(false);
    }
  };

  const isSoftwareQuote = (q) => Boolean(q?.technicalSpecsJson && String(q.technicalSpecsJson).trim() && String(q.technicalSpecsJson).trim() !== "[]");

  const getQuoteSeqRevKey = (qNo) => {
    const m = String(qNo || "").trim().match(/^(\d+)(?:-R(\d+))?/i);
    return m ? `${Number(m[1])}-R${m[2] ? Number(m[2]) : 0}` : "";
  };

  const removeDuplicateQuotes = async (duplicates) => {
    if (!duplicates.length || syncingFolder) return;
    if (!window.confirm(`Remove ${duplicates.length} duplicate quotation(s) (keeping the primary ERP record for each quotation number)?`)) return;
    setSyncingFolder(true);
    let removed = 0;
    try {
      for (const q of duplicates) {
        if (!q.id) continue;
        const res = await fetch(`/api/quotations/${q.id}`, { method: "DELETE", headers: authorization });
        if (res.ok) removed++;
      }
      const removedIds = new Set(duplicates.map((t) => t.id));
      setSavedQuotes((prev) => prev.filter((x) => !removedIds.has(x.id)));
      setStatusMessage({ type: "info", text: `Removed ${removed} duplicate quotation(s).` });
    } catch (err) {
      setStatusMessage({ type: "danger", text: err.message || "Could not remove duplicates." });
    } finally {
      setSyncingFolder(false);
    }
  };

  const removeNonSoftwareQuotes = async (targets) => {
    if (!targets.length || syncingFolder) return;
    if (!window.confirm(`Remove ${targets.length} manual / folder-synced quotation(s) from ERP Saved Quotations and keep only ERP software-generated quotations?`)) return;
    setSyncingFolder(true);
    let removed = 0;
    try {
      for (const q of targets) {
        if (!q.id) continue;
        const res = await fetch(`/api/quotations/${q.id}`, { method: "DELETE", headers: authorization });
        if (res.ok) removed++;
      }
      const removedIds = new Set(targets.map((t) => t.id));
      setSavedQuotes((prev) => prev.filter((x) => !removedIds.has(x.id)));
      setStatusMessage({ type: "info", text: `Removed ${removed} non-software quotation(s). Only ERP software-generated quotations kept.` });
    } catch (err) {
      setStatusMessage({ type: "danger", text: err.message || "Could not remove non-software quotations." });
    } finally {
      setSyncingFolder(false);
    }
  };
  const [leadRef, setLeadRef] = useState("");
  const [serviceLeadId, setServiceLeadId] = useState("");
  const [serviceFormat, setServiceFormat] = useState("CUSTOM");
  const [showSparesPicker, setShowSparesPicker] = useState(false);
  const hubSparesTaken = useRef(false);
  const hubSparesNeedLead = useRef(new URLSearchParams(window.location.search).has("serviceLead"));
  const [leadOwner, setLeadOwner] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [customerLocation, setCustomerLocation] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerState, setCustomerState] = useState("Maharashtra");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [rfqDate, setRfqDate] = useState("");

  const [productType, setProductType] = useState("Single Girder EOT (SGEOT)");
  const [subject, setSubject] = useState(
    CRANE_TEMPLATES["Single Girder EOT (SGEOT)"].defaultSubject,
  );
  const [specs, setSpecs] = useState(() =>
    CRANE_TEMPLATES["Single Girder EOT (SGEOT)"].specs.map((spec) => ({
      ...spec,
      value: "",
    })),
  );
  const [additionalTechnicalSheets, setAdditionalTechnicalSheets] = useState(
    [],
  );
  const [trackerUpdateRef, setTrackerUpdateRef] = useState("");
  const [costingRfqRef, setCostingRfqRef] = useState(""); // "" = main RFQ
  const [primaryTechnicalBay, setPrimaryTechnicalBay] = useState("");
  const [primaryTechnicalTab, setPrimaryTechnicalTab] = useState("");
  const [primaryTechnicalImage, setPrimaryTechnicalImage] = useState("");
  const [primaryTechnicalExtraImages, setPrimaryTechnicalExtraImages] = useState([]);
  const [includeKbkReferencePhoto, setIncludeKbkReferencePhoto] =
    useState(false);
  const [kbkReferenceImage, setKbkReferenceImage] = useState(
    "/kbk-installation-reference.png",
  );
  const [includeKbkSupportPhoto, setIncludeKbkSupportPhoto] = useState(false);
  const [kbkSupportImage, setKbkSupportImage] = useState(
    "/lcs-support-structure.png",
  );
  const technicalSheetSequence = useRef(0);
  const addTechnicalSheets = (sheet) => {
    const editorId = ++technicalSheetSequence.current;
    setAdditionalTechnicalSheets((previous) => [
      ...previous,
      {
        ...(sheet.kind === "hoist" ? { image: hoistReferenceImage(sheet.specs) } : {}),
        ...sheet,
        editorId,
      },
    ]);
  };
  const [hoistSheetMake, setHoistSheetMake] = useState("");
  const [hoistSheetType, setHoistSheetType] = useState("");
  const [hoistCapacitySearch, setHoistCapacitySearch] = useState("");
  const [includeHoistPrice, setIncludeHoistPrice] = useState(false);
  const [items, setItems] = useState([]);
  const [kbkCosting, setKbkCosting] = useState(null);

  // Step 2: Engineering Costing Calculator State (SGEOT & DGEOT)
  const [calcCap, setCalcCap] = useState("");
  const [calcSpan, setCalcSpan] = useState("");
  const [calcHol, setCalcHol] = useState("");
  const [calcBay, setCalcBay] = useState("");
  const [calcQty, setCalcQty] = useState("");
  const [calcHoistMake, setCalcHoistMake] = useState("");
  const [calcFlangeWidth, setCalcFlangeWidth] = useState("");
  const [calcGantry, setCalcGantry] = useState("ISMB 350");
  const [calcRail, setCalcRail] = useState("50x40 Square Bar");
  const [calcBusbar, setCalcBusbar] = useState(
    "Silver Line (125A GI Shrouded)",
  );
  const [calcIncludeGantry, setCalcIncludeGantry] = useState(false);
  const [eotSupply, setEotSupply] = useState({
    includeRail: true,
    includeBusbar: true,
  });
  const [eotPlateOverrides, setEotPlateOverrides] = useState({});
  const generatedEotItems = useRef(null);
  const [scopeOptions, setScopeOptions] = useState({});
  const [hasCalculatedScope, setHasCalculatedScope] = useState(false);
  const [calcLoadCell, setCalcLoadCell] = useState(false);
  const [calcRrc, setCalcRrc] = useState(false);
  const [calcAntiCollision, setCalcAntiCollision] = useState(false);
  const [calcProfitPct, setCalcProfitPct] = useState(30);
  const [skipTechnicalSheet, setSkipTechnicalSheet] = useState(false);

  // Step 3: Commercials & Terms
  const [validityDays, setValidityDays] = useState(30);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [markupPercent, setMarkupPercent] = useState(0);
  const [packingForwarding, setPackingForwarding] = useState(0);
  const [gstRate, setGstRate] = useState(18);
  const [gstType, setGstType] = useState("CGST+SGST");
  const [quoteCurrency, setQuoteCurrency] = useState("INR");
  const [usdExchangeRate, setUsdExchangeRate] = useState(85);
  const [paymentTerm, setPaymentTerm] = useState(DEFAULT_PAYMENT_TERM);
  const [deliveryTerm, setDeliveryTerm] = useState(DEFAULT_DELIVERY_TERM);
  const [preparedBy, setPreparedBy] = useState(userSession?.name || "");
  const [techApprovedBy, setTechApprovedBy] = useState(isMalgudi ? "MBK" : "");
  const [quoteApprovedBy, setQuoteApprovedBy] = useState(
    isMalgudi ? "MALLESH B K" : "",
  );
  const [supplierScope, setSupplierScope] = useState(DEFAULT_SUPPLIER_SCOPE);
  const [customerScope, setCustomerScope] = useState(DEFAULT_CUSTOMER_SCOPE);
  const [commercialTerms, setCommercialTerms] = useState(
    DEFAULT_COMMERCIAL_TERMS,
  );

  // Saved & Preview state
  const [savedQuotes, setSavedQuotes] = useState([]);
  const [deletingQuote, setDeletingQuote] = useState(null);
  const [savedQuoteRecord, setSavedQuoteRecord] = useState(null);
  const [includeIntroPage, setIncludeIntroPage] = useState(true);
  const [includeProductGalleryPage, setIncludeProductGalleryPage] = useState(
    Boolean(defaultGallery),
  );
  const [galleryImageUrl, setGalleryImageUrl] = useState(defaultGallery);
  const [galleryCaption, setGalleryCaption] = useState(
    isMalgudi
      ? "Our Manufacturing Portfolio — EOT Cranes (Single & Double Girder), Goliath / Gantry Cranes, Jib Cranes, Electric Wire Rope & Chain Hoists, Monorail / LCS Systems & Manipulators"
      : "",
  );
  const [productImageUrl, setProductImageUrl] = useState("");
  const [commercialScreenshotUrl, setCommercialScreenshotUrl] = useState("");
  const [commercialColumnsMode, setCommercialColumnsMode] = useState("full"); // 'full' | 'simple'
  const [customColumns, setCustomColumns] = useState([]); // [{ id, label }]
  const [showAddColumnBar, setShowAddColumnBar] = useState(false);
  const [newColumnLabel, setNewColumnLabel] = useState("");
  const [showTechPasteBox, setShowTechPasteBox] = useState(false);
  const [showHoistTechPasteBox, setShowHoistTechPasteBox] = useState(false);
  const [showEotCostingDetails, setShowEotCostingDetails] = useState(true);
  const [showCommPasteBox, setShowCommPasteBox] = useState(false);
  const [showScopePasteBox, setShowScopePasteBox] = useState(false);
  const [workingModal, setWorkingModal] = useState(null);
  // Approximate jib price, worked out by the BI Hub from past quotations
  const [jibCost, setJibCost] = useState({ data: null, error: "", loading: false });
  const [showDiagramInOffer, setShowDiagramInOffer] = useState(false);
  const SIGNATURE_STORAGE_KEY = "erp_quotation_signature_image";
  const [signatureImageUrl, setSignatureImageUrl] = useState(() => {
    try {
      return localStorage.getItem("erp_quotation_signature_image") || "";
    } catch {
      return "";
    }
  });
  const [signatureAllPages, setSignatureAllPages] = useState(false);
  const [signaturePages, setSignaturePages] = useState({});
  const [salesSignoffAllPages, setSalesSignoffAllPages] = useState(false);
  const [salesSignoffPages, setSalesSignoffPages] = useState({});
  const signatureInputRef = useRef(null);
  const pendingSignaturePageRef = useRef(null);
  const [showTechRefPanel, setShowTechRefPanel] = useState(true);
  const [showSecondRfqPicker, setShowSecondRfqPicker] = useState(false);
  const [techRefOptions, setTechRefOptions] = useState({
    hoistOption: "",
    dutyClass: "M5",
    location: "Indoor",
    control: "Pendant push button",
    servicePlatform: "Maintenance short platform",
    painting: "Yellow RAL 1028",
    loadCell: "NA",
    rrc: "NA",
    antiCollision: "NA",
    mounting: "Pillar",
    arms: "Single",
    crossTravel: "Manual",
    slewing: "Manual",
    rotationDeg: 270,
    columnHeight: "",
    pillarType: "Round",
    bridges: 1,
    hoistsPerBridge: 1,
    girderOverride: "",
    motorisedLt: "No",
    headroomType: "Normal headroom",
  });
  const [priceMode, setPriceMode] = useState("single"); // 'single' | 'multi'
  const [areaSections, setAreaSections] = useState([
    {
      areaName: "Bay / Area 1",
      rows: [
        {
          description: "Design, manufacturing and supply of EOT Crane / Hoist",
          qty: 1,
          span: "6.5m",
          liftHeight: "6m",
          bayLength: "13.00",
          unitPrice: 450000,
        },
        {
          description: "Installation & Commissioning (I&C)",
          qty: 1,
          span: "",
          liftHeight: "",
          bayLength: "",
          unitPrice: 45000,
        },
      ],
    },
  ]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [mailTo, setMailTo] = useState("");
  const [mailCc, setMailCc] = useState("");
  const [mailBcc, setMailBcc] = useState("");
  const [mailSubject, setMailSubject] = useState("");
  const [mailBody, setMailBody] = useState("");
  const [isPreparingEmail, setIsPreparingEmail] = useState(false);
  const printSheetRef = useRef(null);
  const [bayPageSizes, setBayPageSizes] = useState([]);
  useEffect(() => {
    if (step === 4 && printSheetRef.current) {
      fitTechnicalAnnexures(printSheetRef.current);
    }
  }, [step, specs, items, commercialTerms, supplierScope, customerScope, signaturePages, signatureAllPages, salesSignoffPages, salesSignoffAllPages, bayPageSizes]);

  useEffect(() => {
    const prepare = () => {
      if (printSheetRef.current) fitTechnicalAnnexures(printSheetRef.current);
    };
    window.addEventListener("beforeprint", prepare);
    return () => window.removeEventListener("beforeprint", prepare);
  }, []);
  const [showRatePanel, setShowRatePanel] = useState(true);
  const [rateSheets, setRateSheets] = useState(() =>
    resolveRateSheets(loadStoredRateSheets()),
  );
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchHubLeads();
    fetchSalesCompanies();
    fetchSavedQuotes();
    fetchRateSheets();
  }, [userSession.companyId]);

  useEffect(() => {
    if (!initialWorking) return;
    setSavedQuoteRecord(null);
    setSubTab("builder");
    setCustomerName(initialWorking.customerName || "");
    if (initialWorking.leadMeta) {
      setLeadRef(initialWorking.leadMeta.leadRef || "");
      setContactPerson(initialWorking.leadMeta.contactPerson || "");
      setCustomerLocation(initialWorking.leadMeta.location || "");
      setCustomerState(initialWorking.leadMeta.state || "Maharashtra");
      setCustomerPhone(initialWorking.leadMeta.phone || "");
      setCustomerEmail(initialWorking.leadMeta.email || "");
      if (initialWorking.leadMeta.leadOwner)
        setLeadOwner(initialWorking.leadMeta.leadOwner);
      if (initialWorking.leadMeta.rfqDate)
        setRfqDate(initialWorking.leadMeta.rfqDate);
    } else {
      setLeadRef(initialWorking.mode === "direct" ? "DIRECT" : "");
    }
    if (initialWorking.productType) {
      setProductType(initialWorking.productType);
      // dgeot-visual.png shows a double girder Goliath crane, so DGEOT gets no default image.
      if (initialWorking.productType === "Single Girder EOT (SGEOT)") {
        setPrimaryTechnicalImage("/sgeot-visual.jpg");
      }
    }
    if (initialWorking.capacity !== undefined)
      setCalcCap(initialWorking.capacity);
    if (initialWorking.span) setCalcSpan(initialWorking.span);
    if (initialWorking.hol) setCalcHol(initialWorking.hol);
    if (initialWorking.bayLength) setCalcBay(initialWorking.bayLength);
    if (initialWorking.qty) setCalcQty(initialWorking.qty);
    if (initialWorking.hoistMake) setCalcHoistMake(initialWorking.hoistMake);
    if (initialWorking.eotSupply) {
      const { includeRail, includeBusbar, includeGantry } =
        initialWorking.eotSupply;
      setEotSupply({ includeRail, includeBusbar });
      setCalcIncludeGantry(includeGantry === true);
    }
    if (initialWorking.gantrySection) {
      setCalcGantry(
        GANTRY_ISMB_RATES[initialWorking.gantrySection]
          ? initialWorking.gantrySection
          : "ISMB 300",
      );
    }
    if (initialWorking.railSection) {
      const matchedRail = Object.keys(RAIL_RATES).find((k) =>
        k.toLowerCase().replace(/\s+/g, "").includes(initialWorking.railSection.toLowerCase().replace(/\s+/g, "")),
      );
      if (matchedRail) setCalcRail(matchedRail);
    }
    if (initialWorking.busbarMake) {
      const matchedBusbar = Object.keys(BUSBAR_RATES).find((k) =>
        k.toLowerCase().includes(initialWorking.busbarMake.toLowerCase()),
      );
      if (matchedBusbar) setCalcBusbar(matchedBusbar);
    }
    if (initialWorking.eotMarginPct !== undefined && initialWorking.eotMarginPct !== "") {
      setCalcProfitPct(Number(initialWorking.eotMarginPct) || 35);
    }
    setEotPlateOverrides({});
    if (initialWorking.mode !== "direct" && initialWorking.workingRef && !initialWorking.leadMeta)
      setLeadRef(initialWorking.workingRef);
    if (
      initialWorking.priceMode === "multi" &&
      Array.isArray(initialWorking.areaSections)
    ) {
      setPriceMode("multi");
      setAreaSections(initialWorking.areaSections);
    } else {
      setPriceMode("single");
    setCustomColumns([]);
    setShowAddColumnBar(false);
    setNewColumnLabel("");
    }
    if (Array.isArray(initialWorking.specs) && initialWorking.specs.length > 0)
      setSpecs(initialWorking.specs);
    if (Array.isArray(initialWorking.items) && initialWorking.items.length > 0)
      setItems(initialWorking.items);
    if (initialWorking.subject) setSubject(initialWorking.subject);
    setIsQuoteNoEdited(false);
    setStep(1);
    setStatusMessage({
      type: "info",
      text: `✅ Loaded ${initialWorking.productType} (${initialWorking.capacity}T x ${initialWorking.span}m) working from Costing Engine.`,
    });
  }, [initialWorking]);

  const sharedLeadQuotes = useMemo(() => {
    const out = [];
    leads.forEach((ld) => {
      if (
        String(ld["Inquiry Status"] || "")
          .trim()
          .toUpperCase() === "QUOTATION REQ."
      )
        return;
      const qNo = String(
        ld["Quotation No"] ||
          ld["QUOTATION NO"] ||
          ld["Quote No"] ||
          ld["Quotation_No"] ||
          ld["QuotationNo"] ||
          "",
      ).trim();
      if (qNo && qNo !== "-" && qNo.toLowerCase() !== "na") {
        out.push({
          id: `hub-${qNo}`,
          quoteNumber: qNo,
          customerName: ld["Company Name"] || ld["Company"] || "",
          contactPerson: ld["Contact Person"] || "",
          customerLocation: ld["Location"] || "",
          customerAddress: ld["Company Address"] || ld["Address"] || "",
          customerState: ld["State"] || ld["States"] || "Maharashtra",
          customerPhone: ld["Phone"] || "",
          customerEmail: ld["Email"] || "",
          productType: ld["Product Type"] || "",
          subject: `Offer for supply of ${ld["Product Type"] || "Equipment"}`,
          leadRef: `LEAD-${ld["Sr"] || ld["Sr No"] || ld["SR NO"] || ""}`,
          source: "BI Hub Shared",
        });
      }
    });
    return out;
  }, [leads]);

  const lastSharedQuote = useMemo(() => {
    const all = [
      ...savedQuotes.filter((quote) => quote.status === "SENT"),
      ...sharedLeadQuotes,
    ];
    let best = null;
    let bestNum = -1;
    all.filter(q => !isDirectQuotation(q)).forEach((q) => {
      const m = String(q.quoteNumber || "").match(/^(\d+)/);
      const n = m ? Number(m[1]) : 0;
      if (n >= bestNum && n < 100000) {
        bestNum = n;
        best = q;
      }
    });
    return best;
  }, [savedQuotes, sharedLeadQuotes]);

  const isServiceRole = userSession?.role === "ROLE_SERVICE";
  useEffect(() => {
    if (isServiceRole && productType !== "Service" && quoteMode === "new") {
      setProductType("Service");
    }
  }, [isServiceRole, productType, quoteMode]);
  const isServiceQuoteRecord = (q) =>
    String(q?.quotationCategory || "").toUpperCase() === "SERVICE" ||
    /^services?$/i.test(String(q?.productType || "").trim());

  const nextSalesSeqNo = useMemo(() => {
    let maxSeq = 609;
    [...savedQuotes, ...sharedLeadQuotes]
      .filter((q) => !isDirectQuotation(q) && !isServiceQuoteRecord(q))
      .forEach((q) => {
        const m = String(q.quoteNumber || "").match(/^(\d+)/);
        if (m) {
          const n = Number(m[1]);
          if (n >= maxSeq && n < 100000) maxSeq = n;
        }
      });
    return maxSeq + 1;
  }, [savedQuotes, sharedLeadQuotes]);

  const nextServiceSeqNo = useMemo(() => {
    let maxSeq = 301;
    [...savedQuotes, ...sharedLeadQuotes]
      .filter((q) => !isDirectQuotation(q) && isServiceQuoteRecord(q))
      .forEach((q) => {
        const m = String(q.quoteNumber || "").match(/^(\d+)/);
        if (m) {
          const n = Number(m[1]);
          if (n >= maxSeq && n < 600) maxSeq = n;
        }
      });
    return maxSeq + 1;
  }, [savedQuotes, sharedLeadQuotes]);

  const nextSeqNo = productType === "Service" || isServiceRole ? nextServiceSeqNo : nextSalesSeqNo;

  // Keep Validity, Delivery Terms & Payment Terms synced into 10-point ANNEXURE-STC text
  useEffect(() => {
    setCommercialTerms((prev) => {
      const lines = String(prev || "").split("\n");
      const replaceLine = (matcher, nextLine) => {
        const idx = lines.findIndex((l) => matcher.test(l));
        if (idx !== -1) lines[idx] = nextLine;
      };
      replaceLine(
        /validity:/i,
        `1. Validity: The offer is valid for ${validityDays} days from the date of receipt.`,
      );
      replaceLine(/delivery terms:/i, `2. Delivery terms: ${deliveryTerm}`);
      return formatPaymentTerms(lines.join("\n"), paymentTerm);
    });
  }, [validityDays, deliveryTerm, paymentTerm]);

  const restoreCommercialTerms = (terms) => {
    const source = terms || DEFAULT_COMMERCIAL_TERMS;
    const delivery = source
      .match(/^[\t ]*(?:\d+[.)][\t ]*)?Delivery terms:[\t ]*([^\r\n]*)/im)?.[1]
      ?.trim();
    setDeliveryTerm(delivery || DEFAULT_DELIVERY_TERM);
    setPaymentTerm(readPaymentTerm(source) || DEFAULT_PAYMENT_TERM);
    setCommercialTerms(formatPaymentTerms(source));
  };

  const readImageFile = (file, setter) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const updateSignatureImage = (dataUrl) => {
    const clean = String(dataUrl || "");
    setSignatureImageUrl(clean);
    try {
      if (clean) {
        localStorage.setItem(SIGNATURE_STORAGE_KEY, clean);
      } else {
        localStorage.removeItem(SIGNATURE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
    if (clean && pendingSignaturePageRef.current) {
      const targetPage = pendingSignaturePageRef.current;
      pendingSignaturePageRef.current = null;
      setSignaturePages((prev) => ({ ...prev, [targetPage]: true }));
    }
  };

  // A sign-off saved on a later price page moves to the last one when the bays now need fewer pages.
  const getSavedPageFlag = (saved, pageKey) => {
    if (Object.prototype.hasOwnProperty.call(saved, pageKey)) return Boolean(saved[pageKey]);
    const page = Number(pageKey.match(/^commercial-bay-(\d+)$/)?.[1] ?? -1);
    if (page < 0 || page !== bayPageSizes.length - 1) return undefined;
    const isLater = (key) => Number(key.match(/^commercial-bay-(\d+)$/)?.[1] ?? -1) > page;
    return Object.keys(saved).some((key) => isLater(key) && saved[key]) || undefined;
  };

  const isSignatureOnPage = (pageKey) => {
    if (!signatureImageUrl || !pageKey) return false;
    return getSavedPageFlag(signaturePages, pageKey) ?? Boolean(signatureAllPages);
  };

  const handlePageSignatureClick = (pageKey) => {
    if (!signatureImageUrl) {
      pendingSignaturePageRef.current = pageKey;
      signatureInputRef.current?.click();
      return;
    }
    setSignaturePages((prev) => ({
      ...prev,
      [pageKey]: !isSignatureOnPage(pageKey),
    }));
  };

  const isSalesSignoffOnPage = (pageKey) => {
    if (!pageKey) return false;
    return getSavedPageFlag(salesSignoffPages, pageKey) ?? Boolean(salesSignoffAllPages);
  };

  const handlePageSalesSignoffClick = (pageKey) => {
    setSalesSignoffPages((prev) => ({
      ...prev,
      [pageKey]: !isSalesSignoffOnPage(pageKey),
    }));
  };

  const handleImagePaste = (e, setter) => {
    const itemsList = e.clipboardData?.items || [];
    for (let i = 0; i < itemsList.length; i += 1) {
      if (itemsList[i].type.startsWith("image/")) {
        const file = itemsList[i].getAsFile();
        readImageFile(file, setter);
        e.preventDefault();
        break;
      }
    }
  };

  useEffect(() => {
    if (isQuoteNoEdited) return;
    if (quoteMode === 'new' && isDirectQuotation({ leadRef })) {
      directRef.current ??= newDirectReference();
      setCustomQuoteNumber(directRef.current);
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    if (quoteMode === "new") {
      setCustomQuoteNumber(
        formatMalgudiQuoteNo({
          seqNo: nextSeqNo,
          revNo: 0,
          customerName,
          productType,
          capacity: calcCap,
          dateStr: todayIso,
          serviceFormat: productType === "Service" ? serviceFormat : "",
        }),
      );
    } else if (quoteMode === "revise" && revNo > 0) {
      const seqMatch = String(customQuoteNumber || "").match(/^(\d+)/);
      const baseSeq = seqMatch ? Number(seqMatch[1]) : nextSeqNo;
      setCustomQuoteNumber(
        formatMalgudiQuoteNo({
          seqNo: baseSeq,
          revNo,
          customerName,
          productType,
          capacity: calcCap,
          dateStr: todayIso,
          serviceFormat: productType === "Service" ? serviceFormat : "",
        }),
      );
    }
  }, [
    quoteMode, leadRef,
    nextSeqNo,
    revNo,
    customerName,
    productType,
    serviceFormat,
    calcCap,
    isQuoteNoEdited,
  ]);

  useEffect(() => {
    if (initialLead && initialLead.customerName) {
      applyLeadData({
        Sr: initialLead.leadRef || "HUB",
        "Company Name": initialLead.customerName,
        "Contact Person": initialLead.contactPerson || "",
        Location: initialLead.location || "",
        State: initialLead.state || "",
        "Product Type": initialLead.productType || "Single Girder EOT (SGEOT)",
        Remarks: initialLead.remarks || "",
        "Expected Order Value": initialLead.expectedValue || 0,
      });
    }
  }, [initialLead]);

  const fetchRateSheets = async () => {
    try {
      const res = await fetch("/api/rates");
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && list.length > 0) {
          const merged = loadStoredRateSheets();
          list.forEach((item) => {
            try {
              if (item.moduleKey === "HOIST_CUSTOM_PRICES") {
                const parsedRates = JSON.parse(item.ratesJson || "{}");
                saveCustomHoistRates(parsedRates);
              } else {
                merged[item.moduleKey] = JSON.parse(item.ratesJson);
              }
            } catch {}
          });
          setRateSheets(resolveRateSheets(merged));
          localStorage.setItem("erp_rate_sheets", JSON.stringify(merged));
        }
      }
    } catch {}
  };

  const handleUpdateRateSheet = (moduleKey, updatedSheet) => {
    setRateSheets((prev) => ({ ...prev, [moduleKey]: updatedSheet }));
  };

  const handleApplyNonEotSheet = (moduleKey, sheet, activeHoistsList = null) => {
    const isWire = moduleKey === "WIRE_ROPE_HOIST";
    const isHoistMod =
      moduleKey === "WIRE_ROPE_HOIST" || moduleKey === "CHAIN_HOIST";
    const cap = parseHoistCapacityTonnes(calcCap) || (isWire ? 1 : 0.25);
    const hol = Number(calcHol) || (isWire ? 6 : 4);
    const qty = Math.max(1, Number(calcQty) || 1);
    const make = ["Carlstahl", "Malgudi"].includes(calcHoistMake)
      ? calcHoistMake
      : "Malgudi";
    const capText = cap < 1 ? `${Math.round(cap * 1000)} Kg` : `${cap}T`;
    if (isHoistMod && Array.isArray(activeHoistsList) && activeHoistsList.length > 0) {
      const hoistItems = activeHoistsList.map((h) => ({
        itemName: `Supply of ${h.title || productType} (${h.capText || capText}, ${h.hol || hol}m HOL)`,
        description: [
          `Make: ${(h.make || make) === "Carlstahl" ? "Carl Stahl Craftsman" : "Malgudi"}`,
          h.mounting ? `Mounting: ${h.mounting}` : "",
        ]
          .filter(Boolean)
          .join(" | "),
        quantity: Math.max(1, Number(h.qty) || qty),
        unit: "NOS",
        unitPrice: Number(h.unitRate) || 0,
      }));
      const extraRows = sheet.rows
        .filter((r) => r.id !== "hoistBase" && (Number(r.rate) || 0) > 0)
        .filter((r) =>
          moduleKey === "CHAIN_HOIST"
            ? r.id !== "cTrack" && r.id !== "hoistPanel"
            : r.id !== "trolleyDrive" && r.id !== "cTrack",
        )
        .map((r) => ({
          itemName: r.name,
          description: "",
          quantity: /panel|pendant/i.test(r.name) ? qty : 1,
          unit: r.unit.replace("₹/", "").toUpperCase(),
          unitPrice: Number(r.rate) || 0,
        }));
      setItems([...hoistItems, ...extraRows]);
      setPriceMode("single");
    setCustomColumns([]);
    setShowAddColumnBar(false);
    setNewColumnLabel("");
      setStatusMessage({
        type: "info",
        text: `Applied ${hoistItems.length} hoist costing model(s) from ${sheet.title} to Commercial Price Schedule.`,
      });
      return;
    }
    const pickedHoist = isHoistMod
      ? (() => {
          if (selectedHoist && ((isWire && selectedHoist.id?.startsWith("wire-rope")) || (!isWire && !selectedHoist.id?.startsWith("wire-rope")))) {
            return selectedHoist;
          }
          const list = getQuotationHoistOptions({
            make,
            capacity: cap,
            lift: hol,
            flangeWidth: calcFlangeWidth,
          }).filter((o) =>
            isWire
              ? o.id.startsWith("wire-rope")
              : !o.id.startsWith("wire-rope"),
          );
          return list.find((o) => o.rate != null) || list[0];
        })()
      : null;
    const newItems = sheet.rows.map((r) => {
      if (isHoistMod && r.id === "hoistBase") {
        return {
          itemName: `Supply of ${pickedHoist?.title || productType} (${capText}, ${hol}m HOL)`,
          description: `Make: ${make === "Carlstahl" ? "Carl Stahl Craftsman" : "Malgudi"}`,
          quantity: qty,
          unit: "NOS",
          unitPrice: pickedHoist?.rate ?? 0,
        };
      }
      return {
        itemName: r.name,
        description: "",
        quantity: isHoistMod && /panel/i.test(r.name) ? qty : 1,
        unit: r.unit.replace("₹/", "").toUpperCase(),
        unitPrice: Number(r.rate) || 0,
      };
    });
    setItems(newItems);
    setPriceMode("single");
    setCustomColumns([]);
    setShowAddColumnBar(false);
    setNewColumnLabel("");
    setStatusMessage({
      type: "info",
      text: `Applied ${sheet.title} rates to Commercial Price Schedule.`,
    });
  };

  const fetchSalesCompanies = async () => {
    try {
      const res = await hubFetch(`${hubApi}/sales`);
      if (res.ok) {
        const json = await res.json();
        const rows = Array.isArray(json) ? json : json.data || [];
        setSalesCompanies(rows);
      }
    } catch {}
  };

  useEffect(() => {
    const url = new URL(window.location.href);
    const id = url.searchParams.get("serviceLead");
    if (!id || leadsSource === "loading") return;
    const index = leads.findIndex(row => String(row.id || row.Sr) === id && /^services?$/i.test(row["Product Type"]));
    if (leadsSource !== "live" || index < 0) {
      setStatusMessage({type:"danger",text:"Service RFQ unavailable. Check the BI Hub connection and reopen the RFQ from Services."});
      return;
    }
    url.searchParams.delete("serviceLead");
    window.history.replaceState(window.history.state, "", url);
    handleSelectLead(String(index));
    setSubTab("builder");
    setStep(1);
  }, [leadsSource, leads]);

  // Parts chosen in the BI Hub (Services > Spare Parts) become priced lines of a service quotation.
  useEffect(() => {
    const url = new URL(window.location.href);
    const spares = url.searchParams.get("spares");
    // A linked RFQ is filled in first, because that resets the price lines.
    if (!spares || hubSparesTaken.current) return;
    if (hubSparesNeedLead.current && selectedLeadIdx === "") return;
    if (productType !== "Service") {
      handleProductChange("Service");
      return;
    }
    hubSparesTaken.current = true;
    loadPriceCatalog()
      .then(({ items: catalog }) => {
        const { lines, missing } = linesFromHub(spares, catalog, savedMargin());
        const linkedScope = String(leads[Number(selectedLeadIdx)]?.["Capacity / Specs"] || "");
        const sparesOnly = selectedLeadIdx === "" || /^spares?\b/i.test(linkedScope);
        if (selectedLeadIdx === "") {
          const format = SERVICE_QUOTATION_FORMATS.SPARES;
          setServiceFormat("SPARES");
          setSubject(format.subject);
          setSupplierScope(format.supplierScope);
          setCustomerScope(format.customerScope);
          setPaymentTerm(format.paymentTerm);
          setDeliveryTerm(format.deliveryTerm);
        }
        setItems((rows) => addSpareLines(rows, lines, sparesOnly && lines.length > 0));
        url.searchParams.delete("spares");
        window.history.replaceState(window.history.state, "", url);
        setSubTab("builder");
        setStep(1);
        setStatusMessage(missing.length
          ? { type: "danger", text: `${lines.length} parts added. Not found, please add again: ${missing.join(", ")}` }
          : { type: "info", text: `${lines.length} parts from the BI Hub are in the price schedule at website prices plus ${Number(savedMargin()) || 0}% margin. Check the rates before sharing.` });
      })
      .catch((err) => {
        hubSparesTaken.current = false;
        setStatusMessage({ type: "danger", text: `The parts chosen in the BI Hub were not added. ${err.message}` });
      });
  }, [leadsSource, leads, productType, selectedLeadIdx]);

  const fetchHubLeads = async () => {
    try {
      const res = await hubFetch(`${hubApi}/leads?${new URLSearchParams(window.location.search).has("serviceLead") ? "year=all&limit=100000" : "limit=5000"}`);
      if (res.ok) {
        const json = await res.json();
        if (json.data && json.data.length > 0) {
          setLeads(json.data);
          setLeadsSource("live");
          return;
        }
      }
      throw new Error("BI Hub offline");
    } catch {
      setLeads(FALLBACK_LEADS);
      setLeadsSource("fallback");
    }
  };

  const getLeadSr = (lead) => {
    return String(
      lead["Sr"] ??
        lead["Sr No"] ??
        lead["SR NO"] ??
        lead["Sr no"] ??
        lead["Sr. No."] ??
        lead["sr"] ??
        "",
    ).trim();
  };

  const handleFetchBySrNo = () => {
    const query = srSearchInput.trim();
    if (!query) {
      setStatusMessage({
        type: "danger",
        text: "Please enter an SR No. (e.g. 2928) to fetch from Malgudi BI Hub.",
      });
      return;
    }

    // First look for exact SR No match
    let idx = leads.findIndex(
      (l) => getLeadSr(l).toLowerCase() === query.toLowerCase(),
    );
    // Fallback: search by company name if not a matching SR No
    if (idx === -1) {
      idx = leads.findIndex((l) =>
        String(l["Company Name"] || l["Company"] || "")
          .toLowerCase()
          .includes(query.toLowerCase()),
      );
    }

    if (idx !== -1) {
      setSelectedLeadIdx(String(idx));
      applyLeadData(leads[idx]);
      setStatusMessage({
        type: "info",
        text: `✅ Fetched RFQ #${getLeadSr(leads[idx]) || query} — ${leads[idx]["Company Name"] || leads[idx]["Company"]} (${leads[idx]["Product Type"]})`,
      });
    } else {
      setStatusMessage({
        type: "danger",
        text: `No lead found with SR No. "${query}" in Malgudi BI Hub (${leads.length} leads loaded).`,
      });
    }
  };

  const authorization = { Authorization: "Bearer " + userSession.token };

  const readCachedQuotes = () => {
    try {
      const records = JSON.parse(
        localStorage.getItem("erp_quotes_" + userSession.companyId) || "[]",
      );
      return Array.isArray(records) ? records : [];
    } catch {
      return [];
    }
  };

  const fetchSavedQuotes = async () => {
    try {
      const res = await fetch("/api/quotations", { headers: authorization });
      if (res.ok) {
        const serverQuotes = await res.json();
        const serverReferences = new Set(
          serverQuotes.map((quote) => normalizeQuoteNumber(quote.quoteNumber)),
        );
        const serverSeqRevKeys = new Set(
          serverQuotes.map((quote) => getQuoteSeqRevKey(quote.quoteNumber)).filter(Boolean),
        );
        const allCached = readCachedQuotes();
        const pendingLocal = allCached.filter((quote) => {
          if (!isLocalQuote(quote)) return false;
          const k = getQuoteSeqRevKey(quote.quoteNumber);
          return !serverReferences.has(normalizeQuoteNumber(quote.quoteNumber)) && (!k || !serverSeqRevKeys.has(k));
        });
        const migrated = [];
        const stillLocal = [];
        for (const lq of pendingLocal) {
          try {
            const upRes = await fetch("/api/quotations", {
              method: "POST",
              headers: { ...authorization, "Content-Type": "application/json" },
              body: JSON.stringify({
                companyId: userSession.companyId,
                quoteNumber: lq.quoteNumber,
                leadRef: lq.leadRef || "",
                customerName: lq.customerName || "CUSTOMER",
                contactPerson: lq.contactPerson || "",
                customerLocation: lq.customerLocation || "",
                customerState: lq.customerState || "",
                customerAddress: lq.customerAddress || "",
                customerEmail: lq.customerEmail || "",
                customerPhone: lq.customerPhone || "",
                quotationCategory: lq.quotationCategory || "SALES",
                productType: lq.productType || "Single Girder EOT (SGEOT)",
                quoteDate: lq.quoteDate || new Date().toISOString().slice(0, 10),
                subject: lq.subject || "",
                technicalSpecsJson: lq.technicalSpecsJson || undefined,
                validityDays: Number(lq.validityDays) || 30,
                discountPercent: Number(lq.discountPercent) || 0,
                discountAmount: Number(lq.discountAmount) || 0,
                markupPercent: Number(lq.markupPercent) || 0,
                packingForwarding: Number(lq.packingForwarding) || 0,
                gstRate: Number(lq.gstRate) || 18,
                gstType: lq.gstType || "IGST",
                supplierScope: lq.supplierScope || "",
                customerScope: lq.customerScope || "",
                commercialTerms: lq.commercialTerms || "",
                status: lq.status || "DRAFT",
                createdBy: lq.createdBy || userSession.name || "Admin",
                items: Array.isArray(lq.items) && lq.items.length
                  ? lq.items.map((it) => ({
                      itemName: it.itemName || "Item",
                      description: it.description || "",
                      quantity: Number(it.quantity) || 1,
                      unit: it.unit || "NOS",
                      unitPrice: Number(it.unitPrice) || 0,
                    }))
                  : [{ itemName: `Supply of ${lq.productType || "Equipment"}`, description: lq.quoteNumber || "", quantity: 1, unit: "NOS", unitPrice: Number(lq.subtotal) || 0 }],
              }),
            });
            if (upRes.ok) {
              migrated.push(await upRes.json());
            } else {
              stillLocal.push(lq);
            }
          } catch {
            stillLocal.push(lq);
          }
        }
        // Clean up migrated/already-on-server local quotes from localStorage
        const storageKey = "erp_quotes_" + userSession.companyId;
        try {
          localStorage.setItem(storageKey, JSON.stringify(stillLocal));
        } catch {}
        const combined = [...serverQuotes, ...migrated, ...stillLocal].sort((first, second) =>
          String(second.quoteDate || "").localeCompare(String(first.quoteDate || "")),
        );
        setSavedQuotes(combined);
        return;
      }
    } catch {
      setSavedQuotes(readCachedQuotes());
    }
  };

  const deleteSavedQuote = async (quote) => {
    if (deletingQuote || quote.id == null) return;
    const label = `${quote.quoteNumber} (${quote.status}, ${quote.customerName}, ${quote.quoteDate})`;
    if (!window.confirm(`Permanently delete quotation ${label}?`)) return;

    setDeletingQuote(quote.id);
    const storageKey = `erp_quotes_${userSession.companyId}`;
    const isLocal = isLocalQuote(quote);
    try {
      if (!isLocal) {
        const url = `/api/quotations/${encodeURIComponent(quote.id)}`;
        const response = await fetch(url, {
          method: "DELETE",
          headers: authorization,
        });
        if (!response.ok) throw new Error("Quotation delete failed");
      }

      try {
        const cached = JSON.parse(localStorage.getItem(storageKey) || "[]");
        const remaining = cached.filter((record) => record.id !== quote.id);
        if (remaining.length !== cached.length)
          localStorage.setItem(storageKey, JSON.stringify(remaining));
      } catch (error) {
        if (isLocal) throw error;
        setStatusMessage({
          type: "danger",
          text: "Quotation deleted from the database, but the offline copy could not be cleared.",
        });
        setSavedQuotes((quotes) =>
          quotes.filter((record) => record.id !== quote.id),
        );
        return;
      }
      setSavedQuotes((quotes) =>
        quotes.filter((record) => record.id !== quote.id),
      );
      setSavedQuoteRecord((record) =>
        record?.id === quote.id ? null : record,
      );
      setStatusMessage({
        type: "info",
        text: `Quotation ${quote.quoteNumber} deleted.`,
      });
    } catch {
      setStatusMessage({
        type: "danger",
        text: isLocal
          ? "Could not delete this quotation from browser storage."
          : "Could not delete this quotation. Check the ERP backend connection and try again.",
      });
    } finally {
      setDeletingQuote(null);
    }
  };

  const detectGstType = (stateName) => {
    const s = (stateName || "").toLowerCase();
    if (s.includes("maharashtra") || s.includes("pune")) return "CGST+SGST";
    return "IGST";
  };

  const matchProductType = (raw) => {
    if (/^services?$/i.test(String(raw || "").trim())) return "Service";
    const t = (raw || "").toLowerCase();
    if (
      t.includes("kbk") ||
      /\blcs\b/.test(t) ||
      t.includes("light crane system")
    )
      return "LCS Crane";
    if (/\bgoods\s+lift\b/.test(t)) return "Goods Lift";
    if (t.includes("dgeot") || t.includes("double"))
      return "Double Girder EOT (DGEOT)";
    if (t.includes("eot") || t.includes("sgeot"))
      return "Single Girder EOT (SGEOT)";
    if (t.includes("jib")) return "Jib Crane";
    if (t.includes("gantry") || t.includes("goliath"))
      return "Gantry / Goliath Crane";
    if (t.includes("underslung") || t.includes("uc")) return "Underslung Crane";
    if (t.includes("chain")) return "Electric Chain Hoist";
    if (t.includes("hoist")) return "Electric Wire Rope Hoist";
    if (/\blift\b/.test(t)) return "Goods Lift";
    return "Single Girder EOT (SGEOT)";
  };

  // Subject line for a product and capacity, worded like the Capacity field's own update.
  // The EOT templates' default subjects name 5T / 10T; editing the subject reads its
  // capacity back into the form, so a lead must never get a template's capacity here.
  const capacitySubject = (type, cap) => {
    const tons = Number(cap);
    if (/DGEOT|SGEOT/.test(type)) {
      const crane = `Offer for supply of ${type.includes("DGEOT") ? "DG" : "SG"} EOT Crane`;
      return tons > 0 ? `${crane} of ${tons}T Capacity` : crane;
    }
    if (tons > 0 && !isModularCrane(type) && type !== "Service") {
      return `Offer for supply of ${type} of ${tons}T Capacity`;
    }
    return CRANE_TEMPLATES[type]?.defaultSubject || `Offer for supply of ${type}`;
  };

  const rfqInputs = {
    cap: calcCap,
    span: calcSpan,
    hol: calcHol,
    bay: calcBay,
    qty: calcQty,
    hoistMake: calcHoistMake,
    flangeWidth: calcFlangeWidth,
  };

  const setRfqInputs = ({
    cap,
    span,
    hol,
    bay,
    qty,
    hoistMake,
    flangeWidth,
  }) => {
    setCalcCap(cap);
    setCalcSpan(span);
    setCalcHol(hol);
    setCalcBay(bay);
    setCalcQty(qty);
    setCalcHoistMake(hoistMake);
    setCalcFlangeWidth(flangeWidth);
  };

  const buildTechRefResult = ({
    type = productType,
    cap = calcCap,
    span = calcSpan,
    hol = calcHol,
    bay = calcBay,
    qty = calcQty,
    hoistMake = calcHoistMake,
    rotation = "",
    options = techRefOptions,
    loadCell = calcLoadCell,
    rrc = calcRrc,
    antiCollision = calcAntiCollision,
  } = {}) => {
    if (!isTechRefSupportedProduct(type)) return null;
    const capTon = parseTonCapacity(cap);
    const optMatchesMake =
      !options.hoistOption ||
      !hoistMake ||
      (hoistMake === "Malgudi" && /^(MAL-|CUSTOM)/.test(options.hoistOption)) ||
      (hoistMake === "Carlstahl" && /^CS-/.test(options.hoistOption));
    const effectiveHoistOpt =
      (optMatchesMake ? options.hoistOption : "") ||
      resolveDefaultHoistOption(type, capTon || (type.includes("DGEOT") ? 10 : 5), hoistMake);
    if (type === "Single Girder EOT (SGEOT)") {
      return generateSgeotTechnicalSheet({
        capacity: cap,
        span,
        hol,
        bayLength: bay,
        qty,
        hoistOption: effectiveHoistOpt,
        dutyClass: options.dutyClass,
        location: options.location,
        control: rrc ? "Radio remote control" : options.control,
        servicePlatform: options.servicePlatform,
        painting: options.painting,
        loadCell: loadCell ? "Included" : options.loadCell,
        rrc: rrc ? "Included" : options.rrc,
        antiCollision: antiCollision ? "Included" : options.antiCollision,
      });
    }
    if (type === "Double Girder EOT (DGEOT)") {
      return generateDgeotTechnicalSheet({
        capacity: cap,
        span,
        hol,
        bayLength: bay,
        qty,
        hoistOption: effectiveHoistOpt,
        dutyClass: options.dutyClass,
        location: options.location,
        control: rrc ? "Radio remote control" : options.control,
        servicePlatform: options.servicePlatform,
        painting: options.painting,
        loadCell: loadCell ? "Included" : options.loadCell,
        rrc: rrc ? "Included" : options.rrc,
        antiCollision: antiCollision ? "Included" : options.antiCollision,
      });
    }
    // LCS Crane / KBK / LCS Crane
    return generateLcsTechnicalSheet({
      capacity: cap,
      span,
      bayLength: bay,
      hol,
      bridges: options.bridges,
      hoistsPerBridge: options.hoistsPerBridge,
      girderOverride: options.girderOverride,
      motorisedLt: options.motorisedLt,
      headroomType: options.headroomType,
      qty,
    });
  };

  const refreshTechnicalSheetFromTable = () => {
    if (!isTechRefSupportedProduct(productType)) return;
    const specMap = new Map(
      specs.map((s) => [String(s.key || "").trim().toLowerCase(), String(s.value || "").trim()]),
    );
    const getSpec = (...keys) => {
      for (const k of keys) {
        const val = specMap.get(k.toLowerCase());
        if (val !== undefined && val !== "") return val;
      }
      return "";
    };
    const parseNum = (str) => {
      const m = String(str || "").match(/([0-9]+(?:\.[0-9]+)?)/);
      return m ? Number(m[1]) : 0;
    };

    const rawCap = getSpec("Capacity", "Crane Capacity (SWL)");
    const nextCapTon = rawCap ? parseTonCapacity(rawCap) : parseTonCapacity(calcCap);
    const rawSpan = getSpec("Span", "Span (CT)", "Span / Outreach");
    const nextSpan = rawSpan ? parseNum(rawSpan) : calcSpan;
    const rawHol = getSpec("Height of Lift", "Height of Clear Lift");
    const nextHol = rawHol ? parseNum(rawHol) : calcHol;
    const rawBay = getSpec("Bay Length", "Runway Length (LT)");
    const nextBay = rawBay ? (/existing/i.test(rawBay) ? 0 : parseNum(rawBay)) : calcBay;
    const rawQty = getSpec("Qty");
    const nextQty = rawQty ? parseNum(rawQty) || 1 : calcQty;

    const dutyRaw = getSpec("Class X Duty");
    const dutyMatch = dutyRaw.match(/\b(M[3-8])\b/i);
    const typeRaw = getSpec("Type", "Type of Crane");
    const hoistMakeRaw = getSpec("Hoist Make");
    let nextHoistOpt = techRefOptions.hoistOption;
    if (/malgudi/i.test(hoistMakeRaw)) {
      nextHoistOpt = productType.includes("DGEOT") ? "MAL-CRAB" : "MAL-SG";
    }

    const ctRaw = getSpec("No. of CT", "Number of CT");
    const hoistsRaw = getSpec("Hoists per Bridge");
    const ltRaw = getSpec("Long Travel");
    const ctTravelRaw = getSpec("Cross Travel");
    const slewRaw = getSpec("Rotation (Slewing)");
    const rotRaw = getSpec("Rotation");
    const colRaw = getSpec("Column Height");

    const nextOptions = {
      ...techRefOptions,
      ...(dutyMatch ? { dutyClass: dutyMatch[1].toUpperCase() } : {}),
      ...(nextHoistOpt ? { hoistOption: nextHoistOpt } : {}),
      ...(getSpec("Location") ? { location: getSpec("Location") } : {}),
      ...(getSpec("Control") ? { control: getSpec("Control") } : {}),
      ...(getSpec("Service Platforms") ? { servicePlatform: getSpec("Service Platforms") } : {}),
      ...(getSpec("Painting (Std.)", "Painting") ? { painting: getSpec("Painting (Std.)", "Painting") } : {}),
      ...(getSpec("Load Cell with Display") ? { loadCell: getSpec("Load Cell with Display") } : {}),
      ...(getSpec("Radio Remote Controller") ? { rrc: getSpec("Radio Remote Controller") } : {}),
      ...(getSpec("Anti-Collision") ? { antiCollision: getSpec("Anti-Collision") } : {}),
      ...(ctTravelRaw ? { crossTravel: /motor/i.test(ctTravelRaw) ? "Motorized" : "Manual" } : {}),
      ...(slewRaw ? { slewing: /motor|power/i.test(slewRaw) ? "Power" : "Manual" } : {}),
      ...(rotRaw ? { rotationDeg: parseNum(rotRaw) || techRefOptions.rotationDeg } : {}),
      ...(colRaw && !/na/i.test(colRaw) ? { columnHeight: parseNum(colRaw) || techRefOptions.columnHeight } : {}),
      ...(ctRaw ? { bridges: Math.max(1, parseNum(ctRaw) || 1) } : {}),
      ...(hoistsRaw ? { hoistsPerBridge: Math.max(1, parseNum(hoistsRaw) || 1) } : {}),
      ...(ltRaw ? { motorisedLt: /motor/i.test(ltRaw) ? "Yes" : "No" } : {}),
      ...(getSpec("Headroom") && /low|normal/i.test(getSpec("Headroom")) ? { headroomType: getSpec("Headroom") } : {}),
      ...(typeRaw && /double/i.test(typeRaw) ? { girderOverride: "DG" } : typeRaw && /single/i.test(typeRaw) ? { girderOverride: "SG" } : {}),
    };

    if (nextCapTon > 0) setCalcCap(nextCapTon);
    if (nextSpan > 0) setCalcSpan(nextSpan);
    if (nextHol > 0) setCalcHol(nextHol);
    if (nextBay >= 0 && rawBay) setCalcBay(nextBay);
    if (nextQty > 0) setCalcQty(nextQty);
    setTechRefOptions(nextOptions);

    const updated = buildTechRefResult({
      cap: nextCapTon || calcCap,
      span: nextSpan || calcSpan,
      hol: nextHol || calcHol,
      bay: rawBay ? nextBay : calcBay,
      qty: nextQty || calcQty,
      options: nextOptions,
    });
    if (updated) {
      const finalSpecs = isEotSelected
        ? specsWithEotScope(updated.specs, items)
        : updated.specs;
      setSpecs(finalSpecs.map((s) => ({ ...s })));
      setStatusMessage({
        type: "info",
        text: `🔄 Refreshed ${productType} technical sheet & design checks (${updated.overall.label}).`,
      });
    }
  };

  const jibInputsFromRfq = ({ inputs, rotation, specValues = {} }) => ({
    ...inputs,
    rotation,
    mount: specValues.Mounting,
    angle: specValues["Rotation Angle"],
    crossTravel: specValues["Hoist Cross Travel"],
    control: specValues.Operation,
    location: specValues.Location,
  });
  // Refills the standard jib sheet after a value changes, keeping what was typed by hand.
  const refillJib = (previous, change = {}, values = rfqInputs) => {
    const current = { ...values, ...readJibSheet(previous) };
    return refillJibSheet(
      previous,
      buildJibSheet(current, craftsmanChain),
      buildJibSheet({ ...current, ...change }, craftsmanChain),
    );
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
    rotation = "",
    specValues = {},
  }) => {
    const isEot = /DGEOT|SGEOT/.test(type);
    const isHoist = /Wire Rope Hoist|Chain Hoist/.test(type);
    if (!isHoist && isTechRefSupportedProduct(type)) {
      const refResult = buildTechRefResult({
        type,
        cap,
        span,
        hol,
        bay,
        qty,
        hoistMake,
        rotation,
      });
      if (refResult) {
        if (reset) {
          const canonKey = (k) => {
            const s = String(k || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
            if (["type", "typeofcrane", "cranetype"].includes(s)) return "type";
            if (["capacity", "cranecapacityswl", "safeworkingloadswl", "loadcapacityswl", "ratedcapacity"].includes(s)) return "capacity";
            if (["span", "spanct", "spanwidth", "spanarmlength", "spanoutreach"].includes(s)) return "span";
            if (["heightoflift", "heightoflifthol", "liftingheight", "height", "heightofclearlift"].includes(s)) return "hol";
            if (["baylength", "runwaylengthlt"].includes(s)) return "bay";
            if (["noofct", "numberofct"].includes(s)) return "ctcount";
            if (["hoistsperbridge", "numberofhoists", "hoistnos"].includes(s)) return "hoistnos";
            if (["ltdrive", "longtravel"].includes(s)) return "lt";
            return s;
          };
          const existingCanon = new Set(refResult.specs.map((spec) => canonKey(spec.key)));
          const fromRfq = Object.entries(specValues).filter(
            ([, value]) => value !== "",
          );
          setSpecs([
            ...refResult.specs.map((spec) => ({
              ...spec,
              value: technicalValue(specValues[spec.key] || spec.value || ""),
            })),
            ...fromRfq
              .filter(([key]) => !existingCanon.has(canonKey(key)))
              .map(([key, value]) => ({ key, value: technicalValue(value) })),
          ]);
          setItems([]);
          setKbkCosting(null);
          setIncludeKbkReferencePhoto(false);
        } else {
          const refMap = new Map(refResult.specs.map((s) => [s.key, s.value]));
          setSpecs((previous) =>
            previous.map((spec) =>
              refMap.has(spec.key)
                ? { ...spec, value: refMap.get(spec.key) }
                : spec,
            ),
          );
        }
        if (
          !calculatePrice ||
          !isEot ||
          ![cap, span, hol, qty].every((value) => Number(value) > 0) ||
          !["Carlstahl", "Malgudi"].includes(hoistMake)
        )
          return null;
        const result = calculateEotCosting({
          isDoubleGirder: type.includes("DGEOT"),
          capacity: cap,
          span,
          hol,
          bayLength: bay,
          qty,
          hoistMake,
          ...getEotCostingOptions(),
        });
        applyGeneratedEotWorking(result.lineItems);
        return result;
      }
    }
    const make =
      { Carlstahl: "Carl Stahl Craftsman", Malgudi: "Malgudi Make" }[
        hoistMake
      ] || hoistMake;
    const combine = (values) =>
      values
        .filter(([, value]) => value !== "")
        .map(([label, value]) => `${label}: ${value}`)
        .join(" | ");
    const productSpecs =
      isHoist
          ? buildHoistSpecs({ isChainHoist: type.includes("Chain Hoist") })
          : (
              CRANE_TEMPLATES[type] ||
              CRANE_TEMPLATES["Single Girder EOT (SGEOT)"]
            ).specs;
    const template = productSpecs.some((spec) => spec.key === "Qty")
      ? productSpecs
      : [...productSpecs, { key: "Qty", value: "" }];
    const updates = {};
    const asCapacity = rfqValue(cap, "Ton");
    if (reset || cap !== calcCap) {
      for (const key of [
        "Crane Capacity (SWL)",
        "Safe Working Load (SWL)",
        "Load Capacity (SWL)",
        "Rated Capacity",
      ])
        updates[key] = asCapacity;
      if (isEot)
        updates["Crane Type"] = asCapacity
          ? `${type} | SWL: ${asCapacity}`
          : "";
    }
    if (reset || span !== calcSpan) {
      for (const key of [
        "Span / Arm Length",
        "Span / Width",
        "Span + Cantilever",
        "Span / Outreach Radius",
        "Span",
      ])
        updates[key] = rfqValue(span, "m");
    }
    if (reset || hol !== calcHol) {
      for (const key of [
        "Lifting Height",
        "Height of Lift (HOL)",
        "Height of Clear Lift",
        "Height",
        "Travel & Stops",
      ])
        updates[key] = rfqValue(hol, "m");
    }
    if (isEot && (reset || span !== calcSpan || hol !== calcHol)) {
      updates["Span / Height of Lift"] = combine([
        ["Span", rfqValue(span, "m")],
        ["HOL", rfqValue(hol, "m")],
      ]);
    }
    if (reset || bay !== calcBay) {
      updates["Bay Length"] = rfqValue(bay, "m");
      if (isEot)
        updates["Bay Length / Location"] = combine([
          ["Bay", rfqValue(bay, "m")],
          ["Location", specValues.Location || ""],
        ]);
    }
    if (reset || qty !== calcQty) updates.Qty = rfqValue(qty);
    if (reset || hoistMake !== calcHoistMake) {
      updates["Hoist Make"] = make;
      if (isHoist) updates.Make = make;
    }
    if (isHoist && (reset || flangeWidth !== calcFlangeWidth))
      updates["Flange Width (Beam)"] = flangeWidth;

    if (type === "Jib Crane") {
      const inputs = { cap, span, hol, qty, hoistMake };
      if (reset) {
        setSpecs(buildJibSheet(jibInputsFromRfq({ inputs, rotation, specValues }), craftsmanChain));
        setItems([]);
        setKbkCosting(null);
        setIncludeKbkReferencePhoto(false);
      } else {
        setSpecs((previous) =>
          refillJib(previous, inputs).map((spec) =>
            Object.hasOwn(updates, spec.key) ? { ...spec, value: updates[spec.key] } : spec,
          ),
        );
      }
      return null;
    }

    if (reset) {
      const fromRfq = Object.entries(specValues).filter(
        ([, value]) => value !== "",
      );
      setSpecs([
        ...template.map((spec) => ({
          ...spec,
          value: technicalValue(
            specValues[spec.key] || updates[spec.key] || "",
          ),
        })),
        ...fromRfq
          .filter(([key]) => !template.some((spec) => spec.key === key))
          .map(([key, value]) => ({ key, value: technicalValue(value) })),
      ]);
      setItems([]);
      setKbkCosting(null);
      setIncludeKbkReferencePhoto(false);
    } else {
      setSpecs((previous) =>
        previous.map((spec) =>
          Object.hasOwn(updates, spec.key)
            ? { ...spec, value: updates[spec.key] }
            : spec,
        ),
      );
    }

    if (
      !calculatePrice ||
      !isEot ||
      ![cap, span, hol, qty].every((value) => Number(value) > 0) ||
      !["Carlstahl", "Malgudi"].includes(hoistMake)
    )
      return null;
    const result = calculateEotCosting({
      isDoubleGirder: type.includes("DGEOT"),
      capacity: cap,
      span,
      hol,
      bayLength: bay,
      qty,
      hoistMake,
      ...getEotCostingOptions(),
    });
    applyGeneratedEotWorking(result.lineItems);
    return result;
  };

  const resetServiceFields = (next, requirement = "") => {
    if (next !== "Service" && productType !== "Service") return;
    const service = next === "Service";
    if (!service) setServiceLeadId("");
    setPriceMode("single");
    setCustomColumns([]);
    setShowAddColumnBar(false);
    setNewColumnLabel("");
    setCommercialScreenshotUrl("");
    setProductImageUrl("");
    setShowDiagramInOffer(false);
    setSignatureAllPages(false);
    setSignaturePages({});
    setSalesSignoffAllPages(false);
    setSalesSignoffPages({});
    setCommercialColumnsMode("full");
    setSupplierScope(service ? requirement : DEFAULT_SUPPLIER_SCOPE);
    setCustomerScope(service ? "" : DEFAULT_CUSTOMER_SCOPE);
    if (service) {
      setSpecs([]);
      setItems([{...CRANE_TEMPLATES.Service.defaultItems[0], description: requirement}]);
      setRfqInputs(emptyRfqInputs());
      setSubject(requirement ? "Service quotation — " + requirement.split("\n")[0].replace(/^Service — /i, "").slice(0,120) : "Service quotation");
    }
  };

  const handleProductChange = (newType) => {
    if (newType === productType) return;
    setKbkCosting(null);
    setIncludeKbkReferencePhoto(false);
    setPrimaryTechnicalImage("");
    setPrimaryTechnicalExtraImages([]);
    setAdditionalTechnicalSheets([]);
    setPrimaryTechnicalBay("");
    setPrimaryTechnicalTab("");
    setProductType(newType);
    resetComponentScope(newType);
    const linkedRfq =
      selectedLeadIdx === "" ? null : leads[Number(selectedLeadIdx)];
    const rfqMatchesProduct =
      linkedRfq && matchProductType(linkedRfq["Product Type"]) === newType;
    const rfq = rfqMatchesProduct ? readQuotationRfq(linkedRfq) : null;
    const inputs = rfq?.inputs ?? emptyRfqInputs();
    setSubject(capacitySubject(newType, inputs.cap));
    setRfqInputs(inputs);
    syncProductSpecsAndItems({
      ...inputs,
      type: newType,
      reset: true,
      rotation: rfq?.rotation,
      specValues: rfq?.specValues,
    });
    if (newType === "Single Girder EOT (SGEOT)") {
      setPrimaryTechnicalImage("/sgeot-visual.jpg");
    } else if (newType === "Jib Crane") {
      setPrimaryTechnicalImage((rfq?.rotation && /motor/i.test(rfq.rotation)) ? "/jib-motorized.png" : "/jib-manual.png");
    }
    if (productImageUrl === "/jib-manual.png" || productImageUrl === "/jib-motorized.png") {
      setProductImageUrl("");
    }
    resetServiceFields(newType, rfqMatchesProduct ? linkedRfq["Capacity / Specs"] : "");
  };

  const updateRfqValue = (key, raw, numeric = true) => {
    const value = numeric && raw !== "" ? Number(raw) : raw;
    setRfqInputs({ ...rfqInputs, [key]: value });
    syncProductSpecsAndItems({ [key]: value });
  };

  function resetComponentScope(type, saved = {}) {
    setScopeOptions(saved.options || {});
    setHasCalculatedScope(saved.applied === true);
    setCalcLoadCell(saved.loadCell ?? false);
    setCalcRrc(saved.rrc ?? false);
    setCalcAntiCollision(saved.antiCollision ?? type?.includes("DGEOT") ?? false);
    setCalcProfitPct(saved.profitMarginPct ?? 30);
  }

  const selectedPanel = eotPanelChoice(productType.includes("DGEOT"), calcCap, scopeOptions.panelChoice);
  const includedComponents = {
    vfdPanelSg: selectedPanel === "vfdPanelSg",
    vfdPanelDg: selectedPanel === "vfdPanelDg",
    limitsPendant: scopeOptions.limitsPendant ?? true,
    festoonCable: scopeOptions.festoonCable ?? true,
    currentCollector: scopeOptions.currentCollector ?? true,
    loadCell: calcLoadCell,
    rrc: calcRrc,
    antiCollision: calcAntiCollision,
    icSgeot: scopeOptions.installation ?? true,
    icDgeot: scopeOptions.installation ?? true,
    transportSite: scopeOptions.transportSite ?? true,
  };
  function toggleComponent(id, checked) {
    if (id === "loadCell") return setCalcLoadCell(checked);
    if (id === "rrc") return setCalcRrc(checked);
    if (id === "antiCollision") return setCalcAntiCollision(checked);
    const key = id === "icSgeot" || id === "icDgeot" ? "installation" : id;
    setScopeOptions(prev => ({ ...prev, [key]: checked }));
  }

  function getEotCostingOptions() {
    return {
      gantrySection: calcGantry,
      railSection: calcRail,
      busbarMake: calcBusbar,
      includeGantry: calcIncludeGantry,
      ...eotSupply,
      ...scopeOptions,
      plateOverrides: eotPlateOverrides,
      includeLoadCell: calcLoadCell,
      includeRrc: calcRrc,
      includeAntiCollision: calcAntiCollision,
      profitMarginPct: calcProfitPct,
      customSheet: rateSheets[getModuleKeyForProduct(productType)],
    };
  }

  const mergedRefs = additionalTechnicalSheets.map(mergedRef).filter(Boolean);
  const isMergedRow = (item) => mergedRefs.some((ref) => isRowOf(item, ref));
  const mergedRows = items.filter(isMergedRow);

  function specsWithEotScope(current, lineItems, ownSections) {
    const scope = eotSupplyFromItems(lineItems.filter((item) => !isMergedRow(item)));
    const sections = ownSections || {
      includeRail: calcRail,
      includeBusbar: calcBusbar,
      includeGantry: calcGantry,
    };
    const recBusbar =
      current.find((row) => row.key === "Busbar")?.value || "";
    const rows = eotScopeItems.map(({ key, label }) => {
      if (scope[key]) {
        return { key: label, value: sections[key] };
      }
      if (key === "includeBusbar" && recBusbar) {
        return { key: label, value: `Excluded from our supply (Rec: ${recBusbar})` };
      }
      return { key: label, value: "Excluded from our supply" };
    });
    const dropKeys = new Set([
      ...rows.map(({ key }) => key),
      "Rail (recommended)",
      "Busbar",
    ]);
    return [
      ...current.filter((row) => !dropKeys.has(row.key)),
      ...rows,
    ];
  }

  function applyGeneratedEotWorking(lineItems) {
    setHasCalculatedScope(true);
    // Rows of other RFQs in this quotation stay as they are.
    const next = [...lineItems.filter((item) => !isMergedRow(item)), ...mergedRows];
    generatedEotItems.current = next;
    setItems(next);
    setSpecs((current) => specsWithEotScope(current, next));
  }

  // Replaces only the price rows of one merged RFQ.
  function replaceMergedRows(ref, rows) {
    const base = pendingEotWorking ? pendingEotWorking.lineItems : items;
    const next = [...base.filter((item) => !isRowOf(item, ref)), ...rows];
    if (isEotSelected && (!items.length || items === generatedEotItems.current)) {
      generatedEotItems.current = next;
    }
    setItems(next);
  }

  const getMergedCalc = (sheet) => ({
    rail: calcRail,
    busbar: calcBusbar,
    gantry: calcGantry,
    includeRail: false,
    includeBusbar: false,
    includeGantry: false,
    profitPct: calcProfitPct,
    loadCell: false,
    rrc: false,
    antiCollision: false,
    installation: scopeOptions.installation ?? true,
    transportSite: scopeOptions.transportSite ?? true,
    ...mergedInputs(sheet),
  });

  const computeMergedCosting = (calc) => {
    if (
      !(Number(calc.cap) >= 1) ||
      ![calc.span, calc.hol, calc.qty].every((value) => Number(value) > 0) ||
      !["Carlstahl", "Malgudi"].includes(calc.hoistMake)
    )
      return null;
    return calculateEotCosting({
      ...scopeOptions,
      isDoubleGirder: calc.type.includes("DGEOT"),
      capacity: calc.cap,
      span: calc.span,
      hol: calc.hol,
      bayLength: calc.bay,
      qty: calc.qty,
      hoistMake: calc.hoistMake,
      gantrySection: calc.gantry,
      railSection: calc.rail,
      busbarMake: calc.busbar,
      includeGantry: calc.includeGantry,
      includeRail: calc.includeRail,
      includeBusbar: calc.includeBusbar,
      includeLoadCell: calc.loadCell,
      includeRrc: calc.rrc,
      includeAntiCollision: calc.antiCollision,
      installation: calc.installation,
      transportSite: calc.transportSite,
      profitMarginPct: calc.profitPct,
      customSheet: rateSheets[getModuleKeyForProduct(calc.type)],
    });
  };

  const buildMergedSpecs = (calc) => {
    const result = buildTechRefResult({
      ...calc,
      options: { ...techRefOptions, hoistOption: "" },
    });
    if (!result) return [];
    // Rail, bus bar or gantry priced once in the main RFQ still belong to this crane's sheet.
    const rail = calc.includeRail || (isEotSelected && eotSupply.includeRail);
    const busbar = calc.includeBusbar || (isEotSelected && eotSupply.includeBusbar);
    const gantry = calc.includeGantry || (isEotSelected && calcIncludeGantry);
    return specsWithEotScope(
      result.specs,
      [
        rail && { itemName: "Supply of Runway Rail" },
        busbar && { itemName: "Supply of Bus Bar" },
        gantry && { itemName: "Supply of Gantry Girder" },
      ].filter(Boolean),
      {
        includeRail: calc.includeRail ? calc.rail : calcRail,
        includeBusbar: calc.includeBusbar ? calc.busbar : calcBusbar,
        includeGantry: calc.includeGantry ? calc.gantry : calcGantry,
      },
    );
  };

  const updateMergedRfq = (ref, patch) =>
    setAdditionalTechnicalSheets((sheets) =>
      sheets.map((sheet) => {
        if (mergedRef(sheet) !== ref) return sheet;
        const calc = { ...getMergedCalc(sheet), ...patch };
        const fresh = new Map(buildMergedSpecs(calc).map((row) => [row.key, row]));
        const kept = (sheet.specs || []).map((row) =>
          fresh.has(row.key) ? { ...row, value: fresh.get(row.key).value } : row,
        );
        const keptKeys = new Set(kept.map((row) => row.key));
        return {
          ...sheet,
          rfqRef: ref,
          calc,
          qty: Number(calc.qty) > 0 ? Number(calc.qty) : 1,
          title: /^(Single|Double) Girder EOT \((SG|DG)EOT\)/.test(sheet.title || "")
            ? mergedTitle(calc.type, calc.cap, ref)
            : sheet.title,
          specs: [...kept, ...[...fresh.values()].filter((row) => !keptKeys.has(row.key))],
        };
      }),
    );

  const mergedCraneRow = (title, ref, calc, unitPrice) => ({
    itemName: `Supply of ${title.endsWith(`(${ref})`) ? title : `${title} (${ref})`}`,
    description: [
      calc.cap ? `SWL: ${calc.cap}T` : "",
      calc.span ? `Span: ${calc.span}m` : "",
      calc.hol ? `HOL: ${calc.hol}m` : "",
      Number(calc.bay) > 0 ? `Bay: ${calc.bay}m` : "",
    ]
      .filter(Boolean)
      .join(" | "),
    quantity: Number(calc.qty) > 0 ? Number(calc.qty) : 1,
    unit: "NOS",
    unitPrice: unitPrice || 0,
  });

  const mergedPriceRows = (sheet, calc, costing) => {
    const ref = mergedRef(sheet);
    const [, ...others] = costing.lineItems;
    return [
      mergedCraneRow(sheet.title || calc.type, ref, calc, costing.craneUnitSellingPrice),
      ...others.map((item) => ({ ...item, itemName: `${item.itemName} (${ref})` })),
    ];
  };

  const calculateMergedRfq = (sheet) => {
    const ref = mergedRef(sheet);
    const calc = getMergedCalc(sheet);
    const costing = computeMergedCosting(calc);
    if (!costing) return;
    updateMergedRfq(ref, {});
    updateTechnicalSheet(additionalTechnicalSheets.indexOf(sheet), (current) => ({
      ...current,
      rate: costing.craneUnitSellingPrice,
    }));
    if (priceMode === "single") replaceMergedRows(ref, mergedPriceRows(sheet, calc, costing));
    setStatusMessage({
      type: "info",
      text:
        priceMode === "single"
          ? `Price updated for ${ref}. The other RFQ rows are unchanged.`
          : `${ref} technical sheet updated. Update its bay price in Step 3.`,
    });
  };

  // Lead numbers of every RFQ in this quotation. Older saves kept only the first one in the reference box.
  const getLeadNumbers = () => [
    ...new Set(
      [...String(leadRef || "").split(/[,;]+/), ...mergedRefs]
        .map((ref) => ref.trim().replace(/^LEAD-/i, ""))
        .filter((ref) => /^[0-9]+$/.test(ref)),
    ),
  ];

  const linkedRefs = String(leadRef || "").split(",").map((ref) => ref.trim()).filter(Boolean);
  const mainLead = findLinkedLead(leads, linkedRefs[0], customerName, getLeadSr);
  const compareWithLead = (lead, current) => {
    if (!lead || matchProductType(lead["Product Type"]) === "Service") return [];
    return rfqDifferences(
      current,
      { ...readQuotationRfq(lead).inputs, type: matchProductType(lead["Product Type"]) },
      Boolean(lead.rfqDetails?.[lead.rfqDetails.equipType]),
    );
  };
  const mainRfqDifferences = compareWithLead(mainLead, { ...rfqInputs, type: productType });
  const useMainRfqValues = () => {
    const patch = Object.fromEntries(
      mainRfqDifferences
        .filter(({ key, missing }) => !missing && key !== "type")
        .map(({ key, value }) => [key, value]),
    );
    setRfqInputs({ ...rfqInputs, ...patch });
    if ("hoistMake" in patch) setTechRefOptions((prev) => ({ ...prev, hoistOption: "" }));
    syncProductSpecsAndItems(patch);
  };

  const updateLeadTracker = async (ref, lead, differences) => {
    const changes = differences.filter(({ canSend }) => canSend);
    setTrackerUpdateRef(ref);
    try {
      const response = await hubFetch(
        `${hubApi}/leads/${encodeURIComponent(lead.id || getLeadSr(lead))}?year=${encodeURIComponent(lead.FY || "all")}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(leadPatchFromQuotation(lead, changes)),
        },
      );
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.lead) throw new Error(body.error || `BI Hub HTTP ${response.status}`);
      setLeads((previous) => previous.map((entry) => (entry === lead || (lead.id && entry.id === lead.id) ? body.lead : entry)));
      setStatusMessage({
        type: "info",
        text: `✅ ${ref} updated in the lead tracker: ${changes.map(({ label, quote }) => `${label} ${quote}`).join(", ")}.`,
      });
    } catch (error) {
      setStatusMessage({ type: "danger", text: `${ref} was not updated in the lead tracker. ${error.message}` });
    } finally {
      setTrackerUpdateRef("");
    }
  };

  const renderRfqDifferences = (ref, lead, differences, onUse) => {
    if (!differences.length) return null;
    const canUse = differences.some(({ key, missing }) => !missing && (key !== "type" || ref !== linkedRefs[0]));
    return (
      <div role="status" style={{
        display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 12px", margin: "8px 0",
        padding: "8px 10px", borderRadius: "8px", border: "1px solid #fcd34d", background: "#fef3c7",
        color: "#92400e", fontSize: "12.5px",
      }}>
        <span>
          <strong>{ref} is different in the lead tracker:</strong>{" "}
          {differences
            .map(({ label, rfq, quote, missing }) => `${label} ${missing ? "blank" : rfq} (here ${quote.trim() || "blank"})`)
            .join(" · ")}
        </span>
        {differences.some(({ canSend }) => canSend) && (
          <button type="button" className="btn-secondary" style={{ fontSize: "12px", padding: "4px 10px" }}
            disabled={Boolean(trackerUpdateRef)} onClick={() => updateLeadTracker(ref, lead, differences)}>
            {trackerUpdateRef === ref ? "Updating..." : "Update lead tracker"}
          </button>
        )}
        {canUse && (
          <button type="button" className="btn-secondary" style={{ fontSize: "12px", padding: "4px 10px" }} onClick={onUse}>
            Use RFQ values here
          </button>
        )}
      </div>
    );
  };

  const renderMainRfqDifferences = () =>
    renderRfqDifferences(linkedRefs[0], mainLead, mainRfqDifferences, useMainRfqValues);

  const renderMergedRfqDifferences = (sheet) => {
    const ref = mergedRef(sheet);
    const lead = findLinkedLead(leads, ref, customerName, getLeadSr);
    const differences = compareWithLead(lead, getMergedCalc(sheet));
    return renderRfqDifferences(ref, lead, differences, () =>
      updateMergedRfq(
        ref,
        Object.fromEntries(differences.filter(({ missing }) => !missing).map(({ key, value }) => [key, value])),
      ),
    );
  };

  const handleRunCostingCalculator = () => {
    const isDG = productType.includes("DGEOT");
    const result = syncProductSpecsAndItems({
      type: productType,
      cap: calcCap,
      span: calcSpan,
      hol: calcHol,
      bay: calcBay,
      qty: calcQty,
      hoistMake: calcHoistMake,
      calculatePrice: true,
    });
    if (result) {
      setSubject(
        `Offer for supply of ${isDG ? "DG" : "SG"} EOT Crane of ${calcCap}T Capacity`,
      );
      setStatusMessage({
        type: "info",
        text: "EOT price calculated. The working table below updates with your scope.",
        eotCalculation: true,
      });
    } else if (isEotSelected) {
      setStatusMessage({
        type: "info",
        text: "Enter capacity, span, height of lift, quantity and hoist make to calculate a price.",
      });
    } else {
      setSubject(
        `Offer for supply of ${productType} of ${rfqValue(calcCap, "T")} Capacity`,
      );
      setStatusMessage({
        type: "info",
        text: `Updated ${productType} (${calcCap}T, ${calcHol}m HOL) technical specifications & price schedule.`,
      });
    }
  };

  const syncLeadTrackerStatus = async (nextStatus, quote) => {
    lastSyncErrorRef.current = "";
    if (isDirectQuotation(quote)) return true;
    const quoteNo = quote.quoteNumber;
    const preGstValue =
      Math.round(
        Math.max(
          0,
          Number(quote.subtotal || 0) -
            Number(quote.discountAmount || 0) +
            Number(quote.packingForwarding || 0),
        ) * 100,
      ) / 100;
    const refTokens = getLeadNumbers();
    const ref = refTokens[0] || "";
    // Lead serials repeat by financial year. Match the stored service RFQ ID first.
    const stableId = quote.productType === "Service" && ref ? serviceLeadId : "";
    const normCust = String(customerName || "").trim().toUpperCase();
    const linkedLead = stableId ? leads.find(row => row.id === stableId) :
      leadsSource === "live"
        ? leads.find((lead) =>
            ref
              ? lead === findLinkedLead(leads, ref, customerName, getLeadSr)
              : String(lead["Quotation No"] || "").trim() === quoteNo ||
                (normCust && String(lead["Company Name"] || "").trim().toUpperCase() === normCust),
          )
        : null;
    const currentStatus = String(linkedLead?.["Inquiry Status"] || "")
      .trim()
      .toUpperCase();
    const advancedStatus = /\b(?:WON|WIN|LOST|LOSS|CLOSED|PO RECEIVED)\b/.test(
      currentStatus,
    );
    if (
      advancedStatus ||
      (nextStatus === "QUOTATION REQ." && currentStatus === "QUOTATION SHARED")
    )
      return true;

    const { main: mainValue, others: otherValues } = splitQuotationValue(
      quote.items || [],
      Number(quote.subtotal || 0),
      preGstValue,
      refTokens.slice(1).map((sr) => `LEAD-${sr}`),
    );
    const leadStatusFields = (value) => ({
      "Inquiry Status": nextStatus,
      "Quotation No": quoteNo,
      ...(value > 0
        ? { "Quotation Shared Value": value, "Expected Order Value": value }
        : {}),
    });
    const statusFields = leadStatusFields(mainValue);
    if (stableId && !linkedLead) {
      // Never update a different year's lead or downgrade a status we could not check.
      return false;
    }
    const leadId = linkedLead?.id || ref;
    const url = leadId
      ? `${hubApi}/leads/${encodeURIComponent(leadId)}?year=${encodeURIComponent(linkedLead?.FY || "all")}`
      : `${hubApi}/leads`;
    const body = leadId
      ? statusFields
      : {
          ...statusFields,
          "Company Name": customerName.trim(),
          "Contact Person": contactPerson,
          Location: customerLocation,
          State: customerState,
          Phone: customerPhone,
          Email: customerEmail,
          "Product Type": productType,
          "Capacity / Specs": productType === "Service" ? supplierScope : `SWL: ${rfqValue(calcCap, "T")} | HOL: ${rfqValue(calcHol, "m")}`,
          "Lead Owner": leadOwner || "SALES TEAM",
        };

    try {
      let response = await hubFetch(url, {
        method: leadId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (leadId && response.status === 404) {
        response = await hubFetch(`${hubApi}/leads/${encodeURIComponent(leadId)}?year=all`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(statusFields),
        });
      }
      if (response.status === 404 && normCust) {
        const byName = leads.find((l) => String(l["Company Name"] || "").trim().toUpperCase() === normCust);
        if (byName) {
          response = await hubFetch(`${hubApi}/leads/${encodeURIComponent(byName.id || getLeadSr(byName))}?year=all`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(statusFields),
          });
        }
      }
      if (response.status === 404) {
        response = await hubFetch(`${hubApi}/leads`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...statusFields,
            "Company Name": customerName.trim(),
            "Contact Person": contactPerson,
            Location: customerLocation,
            State: customerState,
            Phone: customerPhone,
            Email: customerEmail,
            "Product Type": productType,
            "Capacity / Specs": productType === "Service" ? supplierScope : `SWL: ${rfqValue(calcCap, "T")} | HOL: ${rfqValue(calcHol, "m")}`,
            "Lead Owner": leadOwner || "SALES TEAM",
          }),
        });
      }
      if (response.status === 409) {
        const dupInfo = await response.json().catch(() => ({}));
        if (dupInfo?.existingSr) {
          response = await hubFetch(
            `${hubApi}/leads/${encodeURIComponent(dupInfo.existingSr)}?year=all`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(statusFields),
            },
          );
        }
      }
      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        lastSyncErrorRef.current = `BI Hub HTTP ${response.status}: ${errBody || response.statusText}`;
        return false;
      }
      const { lead } = await response.json();
      if (!lead) {
        lastSyncErrorRef.current = "BI Hub returned an empty lead response.";
        return false;
      }
      if (refTokens.length > 1) {
        // Match each extra RFQ by its own lead: numbers repeat every year, and a closed lead must stay closed.
        const extraLeads = refTokens
          .slice(1)
          .map((sr) => ({ sr, lead: findLinkedLead(leads, sr, customerName, getLeadSr) }))
          .filter(({ lead: extra }) => {
            const status = String(extra?.["Inquiry Status"] || "").trim().toUpperCase();
            return (
              extra?.id &&
              !/\b(?:WON|WIN|LOST|LOSS|CLOSED|PO RECEIVED)\b/.test(status) &&
              !(nextStatus === "QUOTATION REQ." && status === "QUOTATION SHARED")
            );
          });
        await Promise.allSettled(
          extraLeads.map(async ({ sr, lead: extra }) => {
            const extraResponse = await hubFetch(
              `${hubApi}/leads/${encodeURIComponent(extra.id)}?year=${encodeURIComponent(extra.FY || "all")}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(leadStatusFields(otherValues[`LEAD-${sr}`])),
              },
            );
            const { lead: saved } = await extraResponse.json();
            if (saved) setLeads((previous) => previous.map((entry) => (entry.id === saved.id ? saved : entry)));
          }),
        );
      }
      if (productType === "Service") setServiceLeadId(lead.id || "");
      if (lead.Sr && refTokens.length < 2) setLeadRef(`LEAD-${lead.Sr}`);
      setLeads((previous) =>
        previous.some((entry) => entry.id === lead.id)
          ? previous.map((entry) => (entry.id === lead.id ? lead : entry))
          : [lead, ...previous],
      );
      return true;
    } catch (err) {
      lastSyncErrorRef.current = err?.message || `Could not reach BI Hub on port ${getHubPort()}.`;
      return false;
    }
  };

  const applyLeadData = (lead) => {
    const srVal = getLeadSr(lead) || "HUB";
    setLeadRef(`LEAD-${srVal}`);
    setLeadOwner(
      String(
        lead["Lead Owner"] || lead["Owner"] || lead["Sales Person"] || "",
      ).trim(),
    );
    const compName = lead["Company Name"] || lead["Company"] || "";
    setCustomerName(compName);
    setContactPerson(lead["Contact Person"] || "");
    setCustomerLocation(lead["Location"] || "");
    setCustomerAddress(lead["Company Address"] || lead["Address"] || "");
    const st =
      lead["State"] || lead["States"] || lead["Others"] || "Maharashtra";
    setCustomerState(st);
    setCustomerEmail(lead["Email"] || "");
    setCustomerPhone(lead["Phone"] || "");
    setRfqDate(lead["Date"] ? String(lead["Date"]).slice(0, 10) : "");
    setGstType(detectGstType(st));

    const matchedProduct = matchProductType(lead["Product Type"]);
    setServiceLeadId(matchedProduct === "Service" ? lead.id || "" : "");
    setProductType(matchedProduct);

    setHoistCapacitySearch("");
    const { inputs, rotation, specValues } = readQuotationRfq(lead);
    setRfqInputs(inputs);
    setAdditionalTechnicalSheets([]);
    setPrimaryTechnicalBay("");
    setPrimaryTechnicalTab("");
    setPrimaryTechnicalImage(
      matchedProduct === "Single Girder EOT (SGEOT)"
          ? "/sgeot-visual.jpg"
          : matchedProduct === "Jib Crane"
            ? (/motor/i.test(rotation || "") ? "/jib-motorized.png" : "/jib-manual.png")
            : ""
    );
    setIncludeKbkReferencePhoto(false);
    setShowDiagramInOffer(false);
    setSignatureAllPages(false);
    setSignaturePages({});
    setSalesSignoffAllPages(false);
    setSalesSignoffPages({});
    resetComponentScope(matchedProduct);
    setSubject(capacitySubject(matchedProduct, inputs.cap));
    syncProductSpecsAndItems({
      ...inputs,
      type: matchedProduct,
      reset: true,
      rotation,
      specValues,
    });
    resetServiceFields(matchedProduct, lead["Capacity / Specs"] || lead.Remarks || "");
  };

  const mergeAdditionalLeadToQuotation = (lead) => {
    if (productType === "Service" || matchProductType(lead?.["Product Type"]) === "Service") {
      setStatusMessage({type:"info",text:"Use Add Line Item in Commercials for extra service work. Prepare equipment separately."});
      return;
    }
    if (!lead) return;
    const srVal = getLeadSr(lead) || "HUB";
    const nextRef = `LEAD-${srVal}`;
    const existingRefs = String(leadRef || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!existingRefs.includes(nextRef)) {
      setLeadRef([...existingRefs, nextRef].join(", "));
    }
    const matchedProduct = matchProductType(lead["Product Type"]);
    const tpl = CRANE_TEMPLATES[matchedProduct] || {};
    const { inputs, rotation, specValues } = readQuotationRfq(lead);
    const isHoist =
      matchedProduct.includes("Wire Rope Hoist") ||
      matchedProduct.includes("Chain Hoist");
    let mergedSpecs = (tpl.specs || []).map((row) => ({
      ...row,
      value: specValues?.[row.key] || row.value,
    }));
    if (matchedProduct === "Jib Crane")
      mergedSpecs = buildJibSheet(jibInputsFromRfq({ inputs, rotation, specValues }), craftsmanChain);
    let matchedRate = null;
    let mergedCalc = null;
    if (!isHoist && isTechRefSupportedProduct(matchedProduct)) {
      const refMake = ["Carlstahl", "Malgudi"].includes(inputs.hoistMake)
        ? inputs.hoistMake
        : calcHoistMake || "Carlstahl";
      if (/EOT/.test(matchedProduct)) {
        mergedCalc = {
          ...getMergedCalc({}),
          ...inputs,
          type: matchedProduct,
          qty: Number(inputs.qty) > 0 ? Number(inputs.qty) : 1,
          hoistMake: refMake,
        };
        mergedSpecs = buildMergedSpecs(mergedCalc);
        matchedRate = computeMergedCosting(mergedCalc)?.craneUnitSellingPrice ?? null;
      } else {
        const refRes = buildTechRefResult({
          type: matchedProduct,
          cap: inputs.cap,
          span: inputs.span,
          hol: inputs.hol,
          bay: inputs.bay,
          qty: inputs.qty,
          hoistMake: refMake,
          rotation: specValues?.Rotation || specValues?.["Rotation Drive"] || "",
          options: { ...techRefOptions, hoistOption: "" },
        });
        if (refRes) {
          mergedSpecs = refRes.specs.map((row) => ({
            ...row,
            value: technicalValue(specValues?.[row.key] || row.value || ""),
          }));
        }
      }
    }
    if (isHoist) {
      const make = ["Carlstahl", "Malgudi"].includes(inputs.hoistMake)
        ? inputs.hoistMake
        : calcHoistMake || "Malgudi";
      const opts = getQuotationHoistOptions({
        make,
        capacity: inputs.cap,
        lift: inputs.hol,
        flangeWidth: inputs.flangeWidth,
      }).filter((o) =>
        matchedProduct.includes("Wire Rope Hoist")
          ? o.id.startsWith("wire-rope")
          : !o.id.startsWith("wire-rope"),
      );
      const picked = opts.find((o) => o.rate != null) || opts[0];
      if (picked) {
        mergedSpecs = picked.specs;
        matchedRate = picked.rate ?? null;
      }
    }
    const qty = Number(inputs.qty) > 0 ? Number(inputs.qty) : 1;
    const title = mergedTitle(matchedProduct, inputs.cap, nextRef);
    addTechnicalSheets({
      title,
      rfqRef: nextRef,
      kind: isHoist ? "hoist" : "inquiry",
      rate: matchedRate,
      qty,
      ...(mergedCalc ? { calc: mergedCalc } : {}),
      specs: mergedSpecs,
    });
    replaceMergedRows(nextRef, [mergedCraneRow(title, nextRef, { ...inputs, qty }, matchedRate)]);
    setStatusMessage({
      type: "info",
      text: `✅ Merged inquiry #${srVal} (${matchedProduct}) into this quotation alongside ${existingRefs[0] || "primary inquiry"}.`,
    });
  };

  const handleSelectLead = (idxStr) => {
    setSelectedLeadIdx(idxStr);
    if (idxStr === "") {
      const inputs = emptyRfqInputs();
      setLeadRef("");
      setServiceLeadId("");
      setRfqInputs(inputs);
      syncProductSpecsAndItems({ ...inputs, reset: true });
      if (productType === "Service") resetServiceFields(productType);
      return;
    }
    const lead = leads[Number(idxStr)];
    if (lead) {
      applyLeadData(lead);
      setStatusMessage({
        type: "info",
        text: `Loaded RFQ lead "${lead["Company Name"]}" from Malgudi BI Hub.`,
      });
    }
  };

  const handleSpecChange = (idx, field, value) => {
    const updated = [...specs];
    updated[idx] = { ...updated[idx], [field]: value };
    setSpecs(updated);
  };

  const addSpecRow = (insertIdx = specs.length) => {
    const idx =
      typeof insertIdx === "number"
        ? Math.max(0, Math.min(insertIdx, specs.length))
        : specs.length;
    const next = [...specs];
    next.splice(idx, 0, { key: "Additional Spec", value: "" });
    setSpecs(next);
  };
  const removeSpecRow = (idx) => setSpecs(specs.filter((_, i) => i !== idx));

  const handleItemChange = (idx, field, value) => {
    const updated = [...items];
    updated[idx] = {
      ...updated[idx],
      [field]:
        field === "quantity" || field === "unitPrice" ? Number(value) : value,
      ...(field === "description" ? { descriptionEdited: true } : {}),
    };
    setItems(updated);
  };

  const handleItemCustomChange = (idx, colId, value) => {
    const updated = [...items];
    updated[idx] = {
      ...updated[idx],
      customValues: { ...(updated[idx].customValues || {}), [colId]: value },
    };
    setItems(updated);
  };

  const addItemRow = (insertIdx = items.length) => {
    const idx =
      typeof insertIdx === "number"
        ? Math.max(0, Math.min(insertIdx, items.length))
        : items.length;
    const next = [...items];
    next.splice(idx, 0, {
      itemName: productType === "Service" ? "Service charges" : "Optional Accessory",
      description: "",
      quantity: 1,
      unit: productType === "Service" ? "JOB" : "NOS",
      unitPrice: 0,
      customValues: {},
    });
    setItems(next);
  };
  const removeItemRow = (idx) => setItems(items.filter((_, i) => i !== idx));

  const addAreaSection = (insertIdx = areaSections.length) => {
    const idx =
      typeof insertIdx === "number"
        ? Math.max(0, Math.min(insertIdx, areaSections.length))
        : areaSections.length;
    const next = [...areaSections];
    next.splice(idx, 0, {
      areaName: `Bay / Area ${areaSections.length + 1}`,
      rows: [
        {
          description: "Design, manufacturing and supply of Equipment",
          qty: 1,
          span: "",
          liftHeight: "",
          bayLength: "",
          unitPrice: 0,
          customValues: {},
        },
      ],
    });
    setAreaSections(next);
  };

  const removeAreaSection = (areaIdx) =>
    setAreaSections(areaSections.filter((_, i) => i !== areaIdx));

  const updateAreaName = (areaIdx, name) => {
    const next = [...areaSections];
    next[areaIdx] = { ...next[areaIdx], areaName: name };
    setAreaSections(next);
  };

  const addAreaRow = (areaIdx, insertIdx = null) => {
    const next = [...areaSections];
    const existingRows = next[areaIdx]?.rows || [];
    const idx =
      typeof insertIdx === "number"
        ? Math.max(0, Math.min(insertIdx, existingRows.length))
        : existingRows.length;
    const updatedRows = [...existingRows];
    updatedRows.splice(idx, 0, {
      description: "",
      qty: 1,
      span: "",
      liftHeight: "",
      bayLength: "",
      unitPrice: 0,
      customValues: {},
    });
    next[areaIdx] = {
      ...next[areaIdx],
      rows: updatedRows,
    };
    setAreaSections(next);
  };

  const updateAreaRow = (areaIdx, rowIdx, field, val) => {
    const next = [...areaSections];
    const rows = [...next[areaIdx].rows];
    rows[rowIdx] = {
      ...rows[rowIdx],
      [field]: field === "qty" || field === "unitPrice" ? Number(val) : val,
    };
    next[areaIdx] = { ...next[areaIdx], rows };
    setAreaSections(next);
  };

  const updateAreaCustomCol = (areaIdx, rowIdx, colId, val) => {
    const next = [...areaSections];
    const rows = [...next[areaIdx].rows];
    rows[rowIdx] = {
      ...rows[rowIdx],
      customValues: { ...(rows[rowIdx].customValues || {}), [colId]: val },
    };
    next[areaIdx] = { ...next[areaIdx], rows };
    setAreaSections(next);
  };

  const addCustomColumn = (labelInput) => {
    const clean = String(labelInput ?? newColumnLabel).trim();
    if (!clean) return;
    const id = "col_" + Date.now() + "_" + (customColumns.length + 1);
    setCustomColumns([...customColumns, { id, label: clean }]);
    setNewColumnLabel("");
    setShowAddColumnBar(false);
  };

  const renameCustomColumn = (colId, label) =>
    setCustomColumns(
      customColumns.map((c) => (c.id === colId ? { ...c, label } : c)),
    );

  const removeCustomColumn = (colId) =>
    setCustomColumns(customColumns.filter((c) => c.id !== colId));

  const removeAreaRow = (areaIdx, rowIdx) => {
    const next = [...areaSections];
    next[areaIdx] = {
      ...next[areaIdx],
      rows: next[areaIdx].rows.filter((_, i) => i !== rowIdx),
    };
    setAreaSections(next);
  };

  const parseClipboardTableRows = (clipboardData) =>
    parseTableTextAndHtml(
      clipboardData?.getData("text/html") || "",
      clipboardData?.getData("text/plain") || "",
    );

  const readSystemClipboardRows = async () => {
    if (navigator.clipboard?.read) {
      try {
        const items = await navigator.clipboard.read();
        let html = "";
        let text = "";
        for (const item of items) {
          if (item.types.includes("text/html")) {
            html = await (await item.getType("text/html")).text();
          }
          if (item.types.includes("text/plain")) {
            text = await (await item.getType("text/plain")).text();
          }
        }
        const rows = parseTableTextAndHtml(html, text);
        if (rows.length > 0) return { ok: true, rows };
      } catch {
        // Fall through to readText
      }
    }
    if (navigator.clipboard?.readText) {
      try {
        const text = await navigator.clipboard.readText();
        const rows = parseTableTextAndHtml("", text);
        return { ok: true, rows };
      } catch {
        return { ok: false, rows: [] };
      }
    }
    return { ok: false, rows: [] };
  };

  const applyTechnicalBayTabs = (tabs) => {
    const [primaryBay, ...remainingBays] = tabs.flatMap(({ name, bays }) =>
      bays.map((bay) => ({
        ...bay,
        technicalTab: name || "",
        kind: "technical-bay",
      })),
    );
    const baySheets = remainingBays.map((bay) => ({
      ...bay,
      editorId: ++technicalSheetSequence.current,
    }));
    setPrimaryTechnicalBay(primaryBay.title);
    setPrimaryTechnicalTab(primaryBay.technicalTab);
    setSpecs(primaryBay.specs);
    setAdditionalTechnicalSheets((previous) => [
      ...baySheets,
      ...previous.filter((sheet) => sheet.kind !== "technical-bay"),
    ]);
  };

  const applyParsedTechnicalRows = (
    rawRows,
    sourceLabel,
    addAsAdditional = false,
  ) => {
    const bays = parseTechnicalBayMatrix(rawRows);
    if (bays.length > 0) {
      if (addAsAdditional) {
        bays.forEach((bay) =>
          addTechnicalSheets({ ...bay, kind: "technical-bay" }),
        );
        setStatusMessage({
          type: "info",
          text:
            "Added " +
            bays.length +
            " technical sheet(s) from " +
            sourceLabel +
            ".",
        });
        return;
      }
      applyTechnicalBayTabs([{ bays }]);
      setStatusMessage({
        type: "info",
        text:
          "Imported " +
          bays[0].specs.length +
          " technical parameters for " +
          bays.length +
          " bays from " +
          sourceLabel +
          ".",
      });
      return;
    }

    const parsedSpecs = [];
    let currentGroup = "";

    for (let i = 0; i < rawRows.length; i += 1) {
      const row = rawRows[i].map((c) => String(c ?? "").trim());
      const nonEmpty = row.filter(Boolean);
      if (nonEmpty.length === 0) continue;

      const firstLower = nonEmpty[0].toLowerCase();
      const secondLower = (nonEmpty[1] || "").toLowerCase();
      if (
        /^(sr\.?\s*no\.?|sl\.?\s*no\.?|s\.?\s*no\.?)$/i.test(firstLower) &&
        /parameter|particular|spec|description|item/i.test(secondLower)
      ) {
        continue;
      }
      if (
        /^(parameter|particulars|technical\s*specification|description)$/i.test(
          firstLower,
        ) &&
        nonEmpty.length <= 2
      ) {
        continue;
      }
      if (/^annexure/i.test(firstLower) && nonEmpty.length === 1) {
        continue;
      }

      if (nonEmpty.length === 1) {
        currentGroup = nonEmpty[0];
        continue;
      }

      const hasSrNo = /^\d+(\.\d+)?\.?$/.test(row[0]) && row[1];
      const key = hasSrNo ? row[1] : nonEmpty[0];
      const value = hasSrNo
        ? row[2] || nonEmpty.slice(2).join(" ")
        : nonEmpty.slice(1).join(" | ");
      if (key) {
        parsedSpecs.push({
          key,
          value: value || "N/A",
          ...(currentGroup ? { group: currentGroup } : {}),
        });
      }
    }

    if (parsedSpecs.length === 0) {
      setStatusMessage({
        type: "danger",
        text: `Could not detect technical parameter rows from ${sourceLabel}. Expected columns: Parameter | Value (or Sr No | Parameter | Value).`,
      });
      return;
    }

    if (addAsAdditional) {
      const title = /clipboard|pasted/i.test(sourceLabel)
        ? "Pasted Technical Sheet"
        : sourceLabel
            .replace(/\s+·\s+.*$/, "")
            .replace(/\.(xlsx|xls|csv)$/i, "") || "Imported Technical Sheet";
      addTechnicalSheets({ title, kind: "hoist", specs: parsedSpecs });
      setStatusMessage({
        type: "info",
        text: `✅ Added ${parsedSpecs.length} technical specification row(s) from ${sourceLabel}.`,
      });
      return;
    }

    setPrimaryTechnicalBay("");
    setPrimaryTechnicalTab("");
    setAdditionalTechnicalSheets((previous) =>
      previous.filter((sheet) => sheet.kind !== "technical-bay"),
    );
    setSpecs(parsedSpecs);
    setStatusMessage({
      type: "info",
      text: `✅ Imported ${parsedSpecs.length} technical specification row(s) from ${sourceLabel}.`,
    });
  };

  const readQuotationWorkbook = async (file) => {
    const book = XLSX.read(await file.arrayBuffer(), { type: "array" });
    return book.SheetNames.map((name) => {
      const worksheet = book.Sheets[name];
      const rows = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: "",
      });
      const technicalRows = rows.map((row) => [...row]);
      const isBayHeading = (value) =>
        /^(?:bay|area)\s*[-:#]?\s*\d+\b/i.test(String(value));
      const bayHeading = rows.find(
        (row) => row.filter(isBayHeading).length >= 2,
      );
      const firstBay = bayHeading?.findIndex(isBayHeading) ?? -1;
      if (worksheet["!ref"] && firstBay >= 0) {
        const origin = XLSX.utils.decode_range(worksheet["!ref"]).s;
        // Restore horizontal Excel merges for the technical comparison.
        for (const { s: start, e: end } of worksheet["!merges"] || []) {
          if (start.c >= end.c || start.c - origin.c < firstBay) continue;
          const row = technicalRows[start.r - origin.r];
          const value = row?.[start.c - origin.c];
          if (value === "" || value == null) continue;
          for (let col = start.c + 1; col <= end.c; col += 1)
            row[col - origin.c] = value;
        }
      }
      return {
        name,
        label: file.name + " · " + name,
        rows,
        technicalRows,
        bays: parseTechnicalBayMatrix(technicalRows),
      };
    });
  };

  const applyCombinedQuotationWorkbook = (tabs) => {
    const technicalTabs = tabs.filter((tab) => tab.bays.length > 0);
    if (!technicalTabs.length) return false;
    const message =
      " Also imported " + technicalTabs.length + " technical tab(s).";
    for (const tab of tabs) {
      if (technicalTabs.includes(tab)) continue;
      if (applyParsedCommercialRows(tab.rows, tab.label, true, message)) {
        applyTechnicalBayTabs(technicalTabs);
        return true;
      }
    }
    return false;
  };

  const handleTechnicalExcelUpload = async (file) => {
    if (!file) return;
    try {
      const tabs = await readQuotationWorkbook(file);
      if (applyCombinedQuotationWorkbook(tabs)) return;
      const technicalTabs = tabs.filter((tab) => tab.bays.length > 0);
      if (technicalTabs.length) {
        applyTechnicalBayTabs(technicalTabs);
        const columns = technicalTabs.reduce(
          (sum, tab) => sum + tab.bays.length,
          0,
        );
        setStatusMessage({
          type: "info",
          text:
            "Imported " +
            technicalTabs.length +
            " technical tab(s) with " +
            columns +
            " bay columns from " +
            file.name +
            ".",
        });
        return;
      }
      applyParsedTechnicalRows(
        tabs[0]?.technicalRows || [],
        tabs[0]?.label || file.name,
      );
    } catch (err) {
      setStatusMessage({
        type: "danger",
        text: "Failed to read technical Excel file: " + err.message,
      });
    }
  };

  const handleHoistTechnicalExcelUpload = async (file) => {
    if (!file) return;
    try {
      const tabs = await readQuotationWorkbook(file);
      const technicalTabs = tabs.filter((tab) => tab.bays.length > 0);
      if (technicalTabs.length > 0) {
        technicalTabs.forEach((tab) =>
          tab.bays.forEach((bay) =>
            addTechnicalSheets({
              ...bay,
              title: tabs.length > 1 ? `${tab.name} · ${bay.title}` : bay.title,
              technicalTab: tab.name,
              kind: "technical-bay",
            }),
          ),
        );
        setStatusMessage({
          type: "info",
          text: "Added technical sheets from " + file.name + ".",
        });
        return;
      }
      const tab = tabs[0];
      applyParsedTechnicalRows(tab?.technicalRows || [], file.name, true);
    } catch (err) {
      setStatusMessage({
        type: "danger",
        text: "Failed to read technical Excel file: " + err.message,
      });
    }
  };

  const handleTechnicalExcelPaste = (e) => {
    const rawRows = parseClipboardTableRows(e.clipboardData);
    if (rawRows.length === 0) return;
    e.preventDefault();
    setShowTechPasteBox(false);
    applyParsedTechnicalRows(rawRows, "pasted Excel cells");
  };

  const handleHoistTechnicalExcelPaste = (e) => {
    const rawRows = parseClipboardTableRows(e.clipboardData);
    if (rawRows.length === 0) return;
    e.preventDefault();
    setShowHoistTechPasteBox(false);
    applyParsedTechnicalRows(rawRows, "pasted Excel cells", true);
  };

  const handleHoistTechnicalPasteClick = async () => {
    const { ok, rows } = await readSystemClipboardRows();
    if (ok && rows.length > 0) {
      setShowHoistTechPasteBox(false);
      applyParsedTechnicalRows(rows, "clipboard Excel cells", true);
      return;
    }
    if (ok && rows.length === 0) {
      setStatusMessage({
        type: "danger",
        text: "Clipboard is empty or has no table rows. Copy rows from Excel first, then click Paste Excel.",
      });
      return;
    }
    setShowHoistTechPasteBox(true);
  };

  const handleTechnicalPasteClick = async () => {
    const { ok, rows } = await readSystemClipboardRows();
    if (ok && rows.length > 0) {
      setShowTechPasteBox(false);
      applyParsedTechnicalRows(rows, "clipboard Excel cells");
      return;
    }
    if (ok && rows.length === 0) {
      setStatusMessage({
        type: "danger",
        text: "Clipboard is empty or has no table rows. Copy rows from Excel first, then click Paste Excel.",
      });
      return;
    }
    setShowTechPasteBox(true);
  };

  const applyParsedCommercialRows = (
    rawRows,
    sourceLabel,
    quiet = false,
    technicalMessage = "",
  ) => {
    try {
      const bayCosting = parseBayCostingSchedule(rawRows);
      if (bayCosting && !bayCosting.sections.length) {
        if (!quiet)
          setStatusMessage({
            type: "danger",
            text: "The bay costing table has no readable price amounts.",
          });
        return false;
      }
      if (bayCosting) {
        setPriceMode("multi");
        setAreaSections(bayCosting.sections);
        setCommercialColumnsMode("full");
        const lineCount = bayCosting.sections.reduce(
          (sum, section) => sum + section.rows.length,
          0,
        );
        const message =
          "Imported " +
          bayCosting.sourceRows +
          " costing rows across " +
          bayCosting.sections.length +
          " bays (" +
          lineCount +
          " supply and installation lines) from " +
          sourceLabel +
          ".";
        setStatusMessage({
          type: bayCosting.warnings.length ? "danger" : "info",
          text: [message + technicalMessage, ...bayCosting.warnings].join(" "),
        });
        return true;
      }

      const { sections: validSections, colMap } = parseCommercialTableRows(rawRows);
      if (validSections.length > 0) {
        const hasCraneMatrixCols = validSections.some((sec) =>
          sec.rows.some((r) => r.span || r.liftHeight || r.bayLength),
        );
        const useMultiMode =
          validSections.length > 1 ||
          (hasCraneMatrixCols && productType !== "Goods Lift");
        const totalRows = validSections.reduce(
          (s, sec) => s + sec.rows.length,
          0,
        );
        if (useMultiMode) {
          setPriceMode("multi");
          setAreaSections(validSections);
          setCommercialColumnsMode("full");
          setStatusMessage({
            type: "info",
            text:
              `✅ Imported ${validSections.length} Area/Bay section(s) with ${totalRows} line items from ${sourceLabel}.` +
              technicalMessage,
          });
        } else {
          setPriceMode("single");
    setCustomColumns([]);
    setShowAddColumnBar(false);
    setNewColumnLabel("");
          setHasCalculatedScope(false);
          setItems(
            validSections[0].rows.map((r) => ({
              itemName: r.description,
              description: "",
              quantity: r.qty || 1,
              unit: r.uom || "NOS",
              unitPrice: r.unitPrice || 0,
            })),
          );
          if (!colMap || colMap.qty < 0) {
            setCommercialColumnsMode("simple");
          }
          setStatusMessage({
            type: "info",
            text:
              `✅ Imported ${totalRows} line item(s) into Single Offer from ${sourceLabel}.` +
              technicalMessage,
          });
        }
        return true;
      }
      if (!quiet) {
        setStatusMessage({
          type: "danger",
          text:
            "No commercial table found in " +
            sourceLabel +
            ". Use Description and Unit Price, or Bay, Equipment, Supply and Installation.",
        });
      }
      return false;
    } catch (err) {
      if (quiet) throw err;
      setStatusMessage({
        type: "danger",
        text: "Excel import error: " + err.message,
      });
      return false;
    }
  };

  const handleCommercialExcelUpload = async (file) => {
    if (!file) return;
    try {
      const tabs = await readQuotationWorkbook(file);
      if (applyCombinedQuotationWorkbook(tabs)) return;
      for (const tab of tabs) {
        if (
          !tab.bays.length &&
          applyParsedCommercialRows(tab.rows, tab.label, true)
        )
          return;
      }
      setStatusMessage({
        type: "danger",
        text:
          "No commercial price table found in " +
          file.name +
          ". Technical specifications belong under Step 2 → Upload Technical Excel.",
      });
    } catch (err) {
      setStatusMessage({
        type: "danger",
        text: "Excel import error: " + err.message,
      });
    }
  };

  const handleCommercialExcelPaste = (e) => {
    const rawRows = parseClipboardTableRows(e.clipboardData);
    if (rawRows.length === 0) return;
    e.preventDefault();
    setShowCommPasteBox(false);
    applyParsedCommercialRows(rawRows, "pasted Excel cells");
  };

  const missingQuoteSeqs = useMemo(() => {
    const nums = Array.from(
      new Set(
        savedQuotes.filter(q => !isDirectQuotation(q))
          .map((q) => {
            const m = String(q.quoteNumber || "")
              .trim()
              .match(/^(\d+)/);
            return m ? Number(m[1]) : null;
          })
          .filter((n) => n !== null && n >= 610),
      ),
    ).sort((a, b) => a - b);
    const missing = [];
    for (let i = 1; i < nums.length; i += 1) {
      for (let n = nums[i - 1] + 1; n < nums[i]; n += 1) {
        missing.push(n);
      }
    }
    return missing;
  }, [savedQuotes]);

  const pendingQuotations = useMemo(() => {
    return leads
      .map((lead, idx) => ({ lead, idx }))
      .filter(({ lead }) => {
        const st = String(lead["Inquiry Status"] || "")
          .trim()
          .toUpperCase();
        return /QUOTATION\s*REQ/i.test(st);
      });
  }, [leads]);

  const savedCostingWorkings = useMemo(() => {
    try {
      const list = JSON.parse(
        localStorage.getItem("erp_costing_workings") || "[]",
      );
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }, [step, subTab]);

  const computeModalWorkingPreview = (cfg) => {
    const cap = Number(calcCap) || 1;
    const span = Number(calcSpan) || 6;
    const hol = Number(calcHol) || 3;
    const bay = Number(calcBay) || 18;
    const qty = Number(calcQty) || 1;
    if (isModularCrane(productType)) {
      let kbkRates = DEFAULT_KBK_RATES;
      try {
        const savedRates = JSON.parse(
          localStorage.getItem("erp_kbk_master_rates") || "null",
        );
        if (savedRates) kbkRates = { ...DEFAULT_KBK_RATES, ...savedRates };
      } catch {
        // use default
      }
      const kbkCalc = computeKbkCostingSheet(
        [
          {
            areaName: "Bay 1 (Plant Area)",
            capacityTon: cap,
            span,
            liftHeight: hol,
            bayLength: bay,
            qty,
            bridges: Math.max(1, Number(cfg.bridges) || Number(techRefOptions.bridges) || 1),
            hoistsPerBridge: Math.max(1, Number(cfg.hoistsPerBridge) || Number(techRefOptions.hoistsPerBridge) || 1),
            hoistMake: calcHoistMake || "Malgudi",
            travel: cfg.travel || "manual",
            withStructure: cfg.withStructure,
            includeIc: cfg.includeIc,
            includeTransport: cfg.includeTransport,
            kbkMarkupMode: "pct",
            profitMarginPct: Number(cfg.kbkMarkupPct) || 0,
            kbkDiscountPct: 0,
            structureMarkupMode: "pct",
            structureMarginPct: Number(cfg.structureMarginPct) || 0,
            structureDiscountPct: 0,
            kbkPriceOverride: cfg.kbkPriceOverride,
            supportRateOverride: cfg.supportRateOverride,
            icOverride: cfg.icOverride,
            transportOverride: cfg.transportOverride,
          },
        ],
        kbkRates,
      );
      const bayRes = kbkCalc.bays[0] || {
        rows: [],
        structureWorking: null,
        totalCostPerBay: 0,
      };
      return {
        isKbk: true,
        rows: bayRes.rows,
        structureWorking: bayRes.structureWorking,
        total: bayRes.totalCostPerBay,
      };
    }
    if (isHoistProduct) {
      const isWire = productType.includes("Wire Rope Hoist");
      const make = ["Carlstahl", "Malgudi"].includes(calcHoistMake)
        ? calcHoistMake
        : "Malgudi";
      const byType = getQuotationHoistOptions({
        make,
        capacity: cap,
        lift: hol,
        flangeWidth: calcFlangeWidth,
      }).filter((o) =>
        isWire ? o.id.startsWith("wire-rope") : !o.id.startsWith("wire-rope"),
      );
      const brandKey = cfg.malgudiBrand || "all";
      const opts =
        !isWire && make === "Malgudi" && brandKey !== "all"
          ? byType.filter((o) =>
              brandKey === "tej" ? /^TEJ/i.test(o.id) : /^Loadmate/i.test(o.id),
            )
          : byType;
      const mountingKey = cfg.hoistMounting || "hook";
      const matchMounting = (o) => {
        const lbl = String(o.label || "").toLowerCase();
        if (mountingKey === "lcs_s2") return /single hole.*2-way/i.test(lbl);
        if (mountingKey === "lcs_s4") return /single hole.*4-way/i.test(lbl);
        if (mountingKey === "lcs_s6") return /single hole.*6-way/i.test(lbl);
        if (mountingKey === "lcs_d2" || mountingKey === "lcs")
          return (
            /double hole.*2-way|\blcs\b|eye|suspension/i.test(lbl) &&
            !/single hole|4-way|6-way/i.test(lbl)
          );
        if (mountingKey === "lcs_d4" || mountingKey === "lcs4")
          return /double hole.*4-way/i.test(lbl);
        if (mountingKey === "lcs_d6" || mountingKey === "lcs6")
          return /double hole.*6-way/i.test(lbl);
        if (mountingKey === "push") return /push-pull/i.test(lbl);
        if (mountingKey === "geared") return /manual|geared/i.test(lbl);
        if (mountingKey === "electric6")
          return /(electric|power).*6-way/i.test(lbl);
        if (mountingKey === "electric")
          return /electric|power|motor/i.test(lbl) && !/6-way/i.test(lbl);
        return /hook/i.test(lbl);
      };
      const pickedFromSidebar =
        opts.find((o) => matchMounting(o) && o.rate != null) ||
        opts.find((o) => o.rate != null) ||
        opts[0];
      const specResolvedPrimary = resolveHoistFromSpecs(
        specs,
        { ...(selectedHoist || {}), qty, capacity: cap, hol, make },
        {
          defaultMake: make,
          defaultCapacity: cap,
          defaultLift: hol,
          defaultQty: qty,
          flangeWidth: calcFlangeWidth,
          isWire,
          items,
        },
      );
      // Keep the Technical Sheet's selected model (e.g. CA3216F-1-100-C) even when switching Mounting/Trolley
      const sameModelMountingMatch =
        cfg.mountingTouched && specResolvedPrimary.hasExplicitModel
          ? opts.find((o) => {
              if (!matchMounting(o)) return false;
              const tok = specResolvedPrimary.modelNo.trim().toLowerCase();
              if (!tok) return false;
              const optModel = String(
                o.specs?.find((r) => /model/i.test(r.key))?.value || "",
              )
                .trim()
                .toLowerCase();
              return (
                optModel === tok ||
                String(o.id || "").toLowerCase().includes(tok) ||
                String(o.title || "").toLowerCase().includes(tok)
              );
            })
          : null;
      const useSpecPrimary = specResolvedPrimary.hasExplicitModel;
      const picked = sameModelMountingMatch
        ? {
            ...sameModelMountingMatch,
            hasCatalogRate: sameModelMountingMatch.rate != null,
            fromExistingItem: false,
          }
        : useSpecPrimary
          ? {
              id: specResolvedPrimary.id,
              title: specResolvedPrimary.title,
              model: specResolvedPrimary.modelNo,
              baseLift: specResolvedPrimary.baseLift,
              baseRate: specResolvedPrimary.baseRate,
              perMtr: specResolvedPrimary.perMtr,
              rate: specResolvedPrimary.baseUnitRate,
              hasCatalogRate: specResolvedPrimary.hasCatalogRate,
              fromExistingItem: specResolvedPrimary.fromExistingItem,
              fromSavedRate: specResolvedPrimary.fromSavedRate,
            }
          : pickedFromSidebar;
      const hoistSheet = isWire
        ? rateSheets.WIRE_ROPE_HOIST || DEFAULT_RATE_SHEETS.WIRE_ROPE_HOIST
        : rateSheets.CHAIN_HOIST || DEFAULT_RATE_SHEETS.CHAIN_HOIST;
      const baseLift = picked?.baseLift ?? 3;
      const activeHol = useSpecPrimary ? specResolvedPrimary.hol : hol;
      const activeCap = useSpecPrimary ? specResolvedPrimary.capacity : cap;
      const activeQty = useSpecPrimary ? specResolvedPrimary.qty : qty;
      const extraMeters = Math.max(0, activeHol - baseLift);
      const defaultPerMtr = picked?.perMtr ?? 0;
      const perMtr =
        cfg.perMtrOverride !== "" && cfg.perMtrOverride != null
          ? Number(cfg.perMtrOverride)
          : defaultPerMtr;
      const catalogBase = picked?.baseRate ?? picked?.rate ?? 0;
      const autoHoistPrice =
        useSpecPrimary && !picked?.hasCatalogRate
          ? specResolvedPrimary.baseUnitRate
          : picked?.baseRate != null
            ? Math.round(catalogBase + extraMeters * perMtr)
            : (picked?.rate ?? 0);
      const marginPct = Number(cfg.eotMarginPct) || 0;
      const keepSavedOrExisting =
        useSpecPrimary && !picked?.hasCatalogRate && (picked?.fromExistingItem || picked?.fromSavedRate);
      const unitRate =
        cfg.kbkPriceOverride !== "" && Number(cfg.kbkPriceOverride) > 0
          ? Number(cfg.kbkPriceOverride)
          : keepSavedOrExisting
            ? specResolvedPrimary.baseUnitRate
            : Math.round(autoHoistPrice * (1 + marginPct / 100));
      const panelRate =
        isWire && cfg.includeWirePanel
          ? hoistSheet?.rows?.find(
              (r) => r.id === "hoistPanel" || /control panel/i.test(r.name),
            )?.rate || 32000
          : 0;
      const pendantRate =
        isWire && cfg.includeWirePendant
          ? hoistSheet?.rows?.find(
              (r) => r.id === "hoistPendant" || /pendant/i.test(r.name),
            )?.rate || 6000
          : 0;
      const mountingLabel =
        mountingKey === "lcs_s2"
          ? "LCS Single Hole (2-Way Pendant)"
          : mountingKey === "lcs_s4"
            ? "LCS Single Hole (4-Way Pendant)"
            : mountingKey === "lcs_s6"
              ? "LCS Single Hole (6-Way Pendant)"
              : mountingKey === "lcs_d2" || mountingKey === "lcs"
                ? "LCS Double Hole (2-Way Pendant)"
                : mountingKey === "lcs_d4" || mountingKey === "lcs4"
                  ? "LCS Double Hole (4-Way Pendant)"
                  : mountingKey === "lcs_d6" || mountingKey === "lcs6"
                    ? "LCS Double Hole (6-Way Pendant)"
                    : mountingKey === "push"
                      ? "Push-Pull Trolley"
                      : mountingKey === "geared"
                        ? "Geared / Manual Trolley"
                        : mountingKey === "electric6"
                          ? "Power Trolley (6-Way Pendant)"
                          : mountingKey === "electric"
                            ? "Power Trolley (4-Way Pendant)"
                            : "Hook / Just Hoist";
      const extraHoistRows = (additionalTechnicalSheets || [])
        .filter(
          (sheet) =>
            sheet &&
            (sheet.kind === "hoist" || /hoist/i.test(sheet.title || "")),
        )
        .map((sheet) => {
          const resolved = resolveHoistFromSpecs(sheet.specs, sheet, {
            defaultMake: make,
            defaultCapacity: activeCap || cap,
            defaultLift: activeHol || hol,
            defaultQty: 1,
            flangeWidth: calcFlangeWidth,
            isWire,
            items,
          });
          const rawRate = resolved.baseUnitRate;
          const sUnit =
            resolved.fromExistingItem || rawRate <= 0
              ? rawRate
              : Math.round(rawRate * (1 + marginPct / 100));
          const details = [
            resolved.capText,
            resolved.hol > 0 ? `${resolved.hol} m HOL` : "",
            resolved.mounting,
          ]
            .filter(Boolean)
            .join(", ");
          return {
            description: `Supply of ${resolved.title || sheet.title || "Hoist"}${details ? ` (${details})` : ""}`,
            qty: resolved.qty,
            uom: "NOS",
            unitPrice: sUnit,
          };
        });
      const primaryDescMounting =
        useSpecPrimary && !cfg.mountingTouched
          ? specResolvedPrimary.mounting || mountingLabel
          : mountingLabel;
      const rows = [
        {
          description: `Supply of ${picked?.title || productType} (${activeCap < 1 ? `${Math.round(activeCap * 1000)} Kg` : `${activeCap}T`}, ${activeHol}m HOL${!isWire && primaryDescMounting ? `, ${primaryDescMounting}` : ""})`,
          qty: activeQty,
          uom: "NOS",
          unitPrice: unitRate,
        },
        ...extraHoistRows,
        ...(isWire && pendantRate > 0
          ? [
              {
                description: "Pendant Push Button Station",
                qty,
                uom: "SET",
                unitPrice: pendantRate,
              },
            ]
          : []),
        ...(isWire && panelRate > 0
          ? [
              {
                description: "Control Panel",
                qty,
                uom: "SET",
                unitPrice: panelRate,
              },
            ]
          : []),
        ...(cfg.includeIc
          ? [
              {
                description: "Installation & Commissioning",
                qty,
                uom: "SET",
                unitPrice:
                  Number(cfg.icOverride) > 0 ? Number(cfg.icOverride) : 15000,
              },
            ]
          : []),
        ...(cfg.includeTransport
          ? [
              {
                description: "Transportation Charges",
                qty: 1,
                uom: "LOT",
                unitPrice:
                  Number(cfg.transportOverride) > 0
                    ? Number(cfg.transportOverride)
                    : 10000,
              },
            ]
          : []),
      ];
      const total = rows.reduce(
        (s, r) => s + (r.qty || 0) * (r.unitPrice || 0),
        0,
      );
      return {
        isKbk: false,
        isHoist: true,
        hoistMeta: {
          catalogBase,
          baseLift,
          extraMeters,
          perMtr,
          defaultPerMtr,
          autoHoistPrice,
          unitRate,
          model: picked?.title,
          rateKey: specResolvedPrimary?.modelNo || picked?.id || "",
          hasCatalogRate: picked?.hasCatalogRate !== false,
          fromExistingItem: Boolean(picked?.fromExistingItem),
          fromSavedRate: Boolean(picked?.fromSavedRate),
        },
        rows,
        structureWorking: null,
        total,
        warning: "",
      };
    }
    if (productType.includes("EOT")) {
      if (cap < 1) {
        return {
          isEot: true,
          rows: [],
          total: 0,
          warning: `EOT cranes start from 1T. For ${Math.round(cap * 1000)} kg, select LCS Crane or Electric Chain Hoist.`,
        };
      }
      const dimensions = { span, hol, bayLength: Number(calcBay) || 0 };
      const result = calculateEotCosting({
        ...getEotCostingOptions(),
        ...dimensions,
        ...cfg.eotSupply,
        isDoubleGirder: productType.includes("DGEOT"),
        capacity: cap,
        qty,
        hoistMake: calcHoistMake || "Malgudi",
        profitMarginPct: cfg.eotMarginPct,
      });
      return {
        isEot: true,
        lineItems: result.lineItems,
        rows: eotWorkingRows(result.lineItems, dimensions),
        summary: result.summary,
        craneWeightTon: result.craneWeightTon,
        wheelLoadTon: result.wheelLoadTon,
        total: result.summary.projectCostWithMargin,
      };
    }
    const tpl = CRANE_TEMPLATES[productType];
    if (productType === "Jib Crane") {
      const { data, error } = jibCost;
      const [crane, installation, transport] = tpl.defaultItems;
      const jibRows = [
        [crane, data ? data.price : crane.unitPrice, Number(calcQty) || 1],
        [installation, data ? data.installation : installation.unitPrice, 1],
        [transport, data ? data.transport : transport.unitPrice, 1],
      ].map(([it, unitPrice, qty]) => ({ description: it.itemName, qty, uom: it.unit, unitPrice }));
      return {
        isJib: true,
        rows: jibCost.loading ? [] : jibRows,
        structureWorking: null,
        total: jibCost.loading ? 0 : jibRows.reduce((sum, r) => sum + r.qty * r.unitPrice, 0),
        warning: error
          ? `${error} Showing the standard default prices instead, which do not depend on this crane's size.`
          : data?.outsideData
            ? "Few or no past quotations are this size, so treat this price as a rough guess."
            : "",
      };
    }
    const rows = (tpl?.defaultItems || []).map((it) => ({
      description: it.itemName,
      qty: it.quantity || 1,
      uom: it.unit || "SET",
      unitPrice: it.unitPrice || 0,
    }));
    const total = rows.reduce(
      (s, r) => s + (r.qty || 0) * (r.unitPrice || 0),
      0,
    );
    return { isKbk: false, rows, structureWorking: null, total, warning: "" };
  };

  const detectMountingKeyFromSpecs = () => {
    const mnt = String(
      (specs || []).find((s) => /mounting|trolley/i.test(s.key))?.value || "",
    ).toLowerCase();
    if (/single hole.*6-way/.test(mnt)) return "lcs_s6";
    if (/single hole.*4-way/.test(mnt)) return "lcs_s4";
    if (/single hole.*2-way/.test(mnt)) return "lcs_s2";
    if (/double hole.*6-way|lcs.*6-way/.test(mnt)) return "lcs_d6";
    if (/double hole.*4-way|lcs.*4-way/.test(mnt)) return "lcs_d4";
    if (/double hole|lcs|eye|suspension/.test(mnt)) return "lcs_d2";
    if (/push-pull/.test(mnt)) return "push";
    if (/manual|geared/.test(mnt)) return "geared";
    if (/(electric|power).*6-way/.test(mnt)) return "electric6";
    if (/electric|power|motor/.test(mnt)) return "electric";
    return "hook";
  };

  const handleGenerateStandardWorkingInCommercial = () => {
    const defaultMarkup = isHoistProduct ? 10 : calcProfitPct || 30;
    setWorkingModal({
      travel: techRefOptions.motorisedLt === "Yes" ? "motorised" : "manual",
      bridges: techRefOptions.bridges || 1,
      hoistsPerBridge: techRefOptions.hoistsPerBridge || 1,
      hoistMounting: detectMountingKeyFromSpecs(),
      mountingTouched: false,
      perMtrOverride: "",
      withStructure: true,
      includeIc: true,
      includeTransport: true,
      kbkMarkupPct: 35,
      structureMarginPct: 35,
      eotMarginPct: defaultMarkup,
      eotSupply: { ...eotSupply, includeGantry: calcIncludeGantry },
      kbkPriceOverride: "",
      supportRateOverride: "",
      icOverride: "",
      transportOverride: "",
    });
  };

  const handleLoadCostingWorkingIntoCommercial = (ref) => {
    if (!ref) return;
    const found = savedCostingWorkings.find((w) => w.workingRef === ref);
    if (!found) return;
    if (found.productFamily === "KBK" && Array.isArray(found.kbkBays)) {
      let kbkRates = DEFAULT_KBK_RATES;
      try {
        const savedRates = JSON.parse(
          localStorage.getItem("erp_kbk_master_rates") || "null",
        );
        if (savedRates) kbkRates = { ...DEFAULT_KBK_RATES, ...savedRates };
      } catch {
        // use default
      }
      const kbkCalc = computeKbkCostingSheet(found.kbkBays, kbkRates);
      setPriceMode("single");
    setCustomColumns([]);
    setShowAddColumnBar(false);
    setNewColumnLabel("");
      setItems(
        (kbkCalc.bays[0]?.rows || []).map((r) => ({
          itemName: r.description,
          description: [
            r.span ? `Span: ${r.span}` : "",
            r.liftHeight ? `HOL: ${r.liftHeight}` : "",
            r.bayLength ? `Bay: ${r.bayLength}m` : "",
          ]
            .filter(Boolean)
            .join(" | "),
          quantity: r.qty || 1,
          unit: r.uom || "NOS",
          unitPrice: r.unitPrice || 0,
        })),
      );
      setStatusMessage({
        type: "info",
        text: `✅ Loaded LCS & Support Structure working "${found.workingRef}" (${kbkCalc.bays.length} bay(s)) into Commercial Schedule.`,
      });
    } else {
      setStatusMessage({
        type: "info",
        text: `ℹ️ "${found.workingRef}" is an EOT working — open Costing & Working and click "Push to Quotation" to load all EOT items.`,
      });
    }
  };

  const handleCommercialPasteClick = async () => {
    const { ok, rows } = await readSystemClipboardRows();
    if (ok && rows.length > 0) {
      setShowCommPasteBox(false);
      applyParsedCommercialRows(rows, "clipboard Excel cells");
      return;
    }
    if (ok && rows.length === 0) {
      setStatusMessage({
        type: "danger",
        text: "Clipboard is empty or has no commercial rows. Copy rows from Excel first, then click Paste Commercial Excel.",
      });
      return;
    }
    setShowCommPasteBox(true);
  };

  const applyParsedScopeRows = (
    rawRows,
    target = "both",
    sourceLabel = "Excel",
  ) => {
    const cleaned = rawRows
      .map((r) => r.map((c) => String(c ?? "").trim()))
      .filter((r) => r.some(Boolean));
    if (cleaned.length === 0) {
      setStatusMessage({
        type: "danger",
        text: `No scope rows found in ${sourceLabel}.`,
      });
      return;
    }

    // Skip obvious header row like "Our Scope | Customer Scope"
    const firstJoined = cleaned[0].join(" ").toLowerCase();
    const startIdx =
      /our\s*scope|supplier\s*scope|malgudi\s*scope|customer\s*scope|client\s*scope|scope\s*of\s*supply/i.test(
        firstJoined,
      )
        ? 1
        : 0;
    const dataRows = cleaned.slice(startIdx);
    if (dataRows.length === 0) return;

    const maxCols = Math.max(...dataRows.map((r) => r.filter(Boolean).length));
    if (target === "both" && maxCols >= 2) {
      const ours = [];
      const cust = [];
      dataRows.forEach((row) => {
        const hasSrNo = /^\d+(\.\d+)?\.?$/.test(row[0]) && row.length >= 3;
        const left = (hasSrNo ? row[1] : row[0]) || "";
        const right = (hasSrNo ? row[2] : row[1]) || "";
        if (left) ours.push(left);
        if (right) cust.push(right);
      });
      if (ours.length > 0) setSupplierScope(ours.join("\n"));
      if (cust.length > 0) setCustomerScope(cust.join("\n"));
      setStatusMessage({
        type: "info",
        text: `✅ Imported Scope of Supply from ${sourceLabel} (${ours.length} Our Scope, ${cust.length} Customer Scope).`,
      });
      return;
    }

    const singleLines = dataRows
      .map((row) => {
        const hasSrNo = /^\d+(\.\d+)?\.?$/.test(row[0]) && row[1];
        return (hasSrNo ? row.slice(1) : row).filter(Boolean).join(" — ");
      })
      .filter(Boolean);
    if (target === "customer") {
      setCustomerScope(singleLines.join("\n"));
      setStatusMessage({
        type: "info",
        text: `✅ Imported ${singleLines.length} Customer Scope line(s) from ${sourceLabel}.`,
      });
    } else {
      setSupplierScope(singleLines.join("\n"));
      setStatusMessage({
        type: "info",
        text: `✅ Imported ${singleLines.length} Our Scope line(s) from ${sourceLabel}.`,
      });
    }
  };

  const handleScopePasteEvent = (e, target = "both") => {
    const rawRows = parseClipboardTableRows(e.clipboardData);
    if (rawRows.length === 0) return;
    const hasMultiCols = rawRows.some((r) => r.filter(Boolean).length >= 2);
    if (target === "both" || hasMultiCols || rawRows.length > 1) {
      e.preventDefault();
      setShowScopePasteBox(false);
      applyParsedScopeRows(rawRows, target, "pasted Excel cells");
    }
  };

  const handleScopePasteClick = async (target = "both") => {
    const { ok, rows } = await readSystemClipboardRows();
    if (ok && rows.length > 0) {
      setShowScopePasteBox(false);
      applyParsedScopeRows(rows, target, "clipboard Excel cells");
      return;
    }
    if (ok && rows.length === 0) {
      setStatusMessage({
        type: "danger",
        text: "Clipboard is empty. Copy Scope rows from Excel first, then click Paste Scope Excel.",
      });
      return;
    }
    setShowScopePasteBox(true);
  };

  const effectiveItems =
    priceMode === "multi"
      ? areaSections.flatMap((sec) =>
          sec.rows.map((r) => ({
            itemName: `[${sec.areaName}] ${r.description}`,
            description: [
              r.span ? `Span: ${r.span}` : "",
              r.liftHeight ? `HOL: ${r.liftHeight}` : "",
              r.bayLength ? `Bay: ${r.bayLength}` : "",
            ]
              .filter(Boolean)
              .join(" | "),
            quantity: r.qty || 1,
            unit: r.uom || "NOS",
            unitPrice: r.unitPrice || 0,
          })),
        )
      : items;

  const subtotal = effectiveItems.reduce(
    (sum, item) => sum + (item.quantity || 0) * (item.unitPrice || 0),
    0,
  );
  const discountRate = Math.max(0, Number(discountPercent) || 0);
  const discountAmount = Math.round(subtotal * (discountRate / 100) * 100) / 100;
  const taxableAmount = Math.max(0, subtotal - discountAmount + (Number(packingForwarding) || 0));
  const gstAmount = Math.round(taxableAmount * ((Number(gstRate) || 0) / 100));
  const grandTotal = taxableAmount + gstAmount;

  const companySuggestions = useMemo(() => {
    const q = customerName.trim().toLowerCase();
    const map = new Map();
    const addEntry = (name, entry) => {
      const clean = String(name || "").trim();
      if (!clean) return;
      const key = clean.toUpperCase();
      if (!map.has(key)) {
        map.set(key, { name: clean, ...entry });
      }
    };
    savedQuotes.forEach((sq) =>
      addEntry(sq.customerName, {
        contactPerson: sq.contactPerson || "",
        location: sq.customerLocation || "",
        address: sq.customerAddress || "",
        state: sq.customerState || "Maharashtra",
        phone: sq.customerPhone || "",
        email: sq.customerEmail || "",
        source: "Saved Quote",
      }),
    );
    salesCompanies.forEach((sc) =>
      addEntry(
        sc["Party Name"] ||
          sc["Customer Name"] ||
          sc["Company Name"] ||
          sc["Ledger Name"] ||
          sc.customerName,
        {
          contactPerson: sc["Contact Person"] || "",
          location: sc["City"] || sc["Location"] || "",
          address: sc["Company Address"] || sc["Address"] || "",
          state: sc["State"] || "Maharashtra",
          phone: sc["Phone"] || sc["Mobile"] || "",
          email: sc["Email"] || "",
          source: "Sales Invoice",
        },
      ),
    );
    leads.forEach((ld) =>
      addEntry(ld["Company Name"] || ld["Company"], {
        contactPerson: ld["Contact Person"] || "",
        location: ld["Location"] || "",
        state: ld["State"] || ld["States"] || "Maharashtra",
        phone: ld["Phone"] || "",
        email: ld["Email"] || "",
        source: `BI Hub #${getLeadSr(ld) || "Lead"}`,
      }),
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
          String(sq.quoteNumber || "")
            .toLowerCase()
            .includes(q) ||
          String(sq.customerName || "")
            .toLowerCase()
            .includes(q) ||
          String(sq.productType || "")
            .toLowerCase()
            .includes(q),
      )
      .slice(0, 12);
  }, [reviseSearch, savedQuotes, sharedLeadQuotes]);

  const handleSelectReviseQuote = (q) => {
    setQuoteMode("revise");
    setSavedQuoteRecord(null);
    setCustomerName(q.customerName || "");
    setContactPerson(q.contactPerson || "");
    setCustomerLocation(q.customerLocation || "");
    setCustomerAddress(q.customerAddress || "");
    setCustomerState(q.customerState || "Maharashtra");
    setCustomerPhone(q.customerPhone || "");
    setCustomerEmail(q.customerEmail || "");
    setLeadRef(q.leadRef || "");
    setProductType(resolveSavedProduct(q) || "Single Girder EOT (SGEOT)");
    setSubject(q.subject || "");
    setValidityDays(q.validityDays || 30);
    setPackingForwarding(q.packingForwarding || 0);
    setGstRate(q.gstRate || 18);
    setGstType(q.gstType || "CGST+SGST");
    if (q.supplierScope) setSupplierScope(q.supplierScope);
    if (q.customerScope) setCustomerScope(q.customerScope);
    restoreCommercialTerms(q.commercialTerms);
    loadTechnicalSheets(q);
    const techData = parseTechnicalSheets(q.technicalSpecsJson);
    const revisionItems = (q.items || []).map((it, idx) => ({
      itemName: it.itemName, description: it.description || "",
      quantity: it.quantity || 1, unit: it.unit || "NOS", unitPrice: it.unitPrice || 0,
      customValues: techData.singleItemCustomValues?.[idx] || {},
    }));
    const revisionAreas =
      Array.isArray(techData.savedAreaSections) && techData.savedAreaSections.length > 0
        ? techData.savedAreaSections
        : readSavedAreaSections(revisionItems);
    setPriceMode(revisionAreas.length ? "multi" : "single");
    if (revisionAreas.length) setAreaSections(revisionAreas);
    generatedEotItems.current = techData.generatedEotItems
      ? revisionItems : null;
    setItems(revisionItems);

    // Increment revision R1 -> R2 -> R3 on the existing quote number
    const rawNo = String(q.quoteNumber || "");
    const seqMatch = rawNo.match(/^(\d+)/);
    const revMatch = rawNo.match(/-R(\d+)/i);
    const baseSeq = seqMatch ? Number(seqMatch[1]) : nextSeqNo;
    const nextRev = revMatch ? Number(revMatch[1]) + 1 : 1;
    setRevNo(nextRev);
    if (isDirectQuotation(q)) {
      const base = rawNo.replace(/-R\d+$/i, '');
      setCustomQuoteNumber((/^DIRECT-/i.test(base) ? base : newDirectReference()) + '-R' + nextRev);
      setIsQuoteNoEdited(true);
      return;
    }
    setIsQuoteNoEdited(false);
    setCustomQuoteNumber(
      formatMalgudiQuoteNo({
        seqNo: baseSeq,
        revNo: nextRev,
        customerName: q.customerName,
        productType: q.productType,
        capacity:
          parseTechnicalSheets(q.technicalSpecsJson).rfqInputs?.cap ?? "",
        dateStr: new Date().toISOString().slice(0, 10),
      }),
    );
    setStatusMessage({
      type: "info",
      text: `Loaded existing quotation ${rawNo} for Revision R${nextRev}.`,
    });
  };

  useEffect(() => {
    const onBeforePrint = () => {
      if (printSheetRef.current) fitTechnicalAnnexures(printSheetRef.current);
    };
    window.addEventListener("beforeprint", onBeforePrint);
    return () => window.removeEventListener("beforeprint", onBeforePrint);
  }, []);

  const handlePrintWithQuoteTitle = () => {
    if (printSheetRef.current) fitTechnicalAnnexures(printSheetRef.current);
    const prevTitle = document.title;
    document.title = previewData.quoteNumber || "Quotation";
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 800);
  };

  const openShareModal = () => {
    const subjLine = `${printedSubject || `Offer for supply of ${previewData.productType}`}-- ${previewData.quoteNumber}`;
    const normalizeEmailList = (raw) =>
      String(raw || "")
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .join("; ");
    setMailTo(normalizeEmailList(previewData.customerEmail));
    const linkedSr = String(leadRef || "")
      .replace(/^LEAD-/i, "")
      .trim();
    const matchedLead = linkedSr
      ? leads.find((l) => getLeadSr(l) === linkedSr)
      : null;
    const effectiveOwner = String(
      leadOwner || matchedLead?.["Lead Owner"] || matchedLead?.leadOwner || "",
    ).toUpperCase();
    const ccList = useDefaultMalgudiRecipients
      ? ["ravikumar@malgudicranes.com", "mallesh@malgudicranes.com"]
      : [];
    if (useDefaultMalgudiRecipients && /SALES[_\s-]*1/.test(effectiveOwner))
      ccList.push("sales1@malgudicranes.com");
    if (useDefaultMalgudiRecipients && /SALES[_\s-]*2/.test(effectiveOwner))
      ccList.push("sales2@malgudicranes.com");
    if (
      effectiveOwner.includes("@") &&
      !ccList.includes(effectiveOwner.toLowerCase())
    )
      ccList.push(effectiveOwner.toLowerCase());
    setMailCc(ccList.join("; "));
    const bccList = useDefaultMalgudiRecipients ? [companyEmail] : [];
    setMailBcc(bccList.join("; "));
    setMailSubject(subjLine);
    setMailBody(
      [
        "Dear Sir/Ma’am ,",
        "Greetings from Malgudi Cranes and Equipment’s…!!",
        `Please find attached ${printedSubject || `Offer for supply of ${previewData.productType}`}--${previewData.quoteNumber} as per your requirement .`,
        "We hope above offer is in line with your requirement. If you have any query, please let us know.",
        "Looking forward to your positive response and valuable inquiries.",
        "Thank you!!",
        "",
        "Best Regards,",
        "SALES DEPARTMENT",
        "📞 +918956947817",
        "🌐 www.malgudicranes.com | sales@malgudicranes.com",
        "📍 Plot No. 238, Sector No. 7, PCNTDA, Bhosari, Pune – 411026",
        "MALGUDI CRANES AND EQUIPMENTS PVT LTD.",
        "#Build to Lift, Design to Last | CRANE MANUFACTURER AND MATERIAL HANDLING SOLUTIONS",
      ].join("\n"),
    );
    setShowShareModal(true);
  };

  const buildHtmlEmailBody = () => {
    const escaped = mailBody
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const htmlLines = escaped.split(/\r?\n/).map((line) => {
      if (/^Please find attached /i.test(line)) {
        return line.replace(
          /^(Please find attached\s+)(.+?)(\s+as per your requirement.*)$/i,
          "$1<strong>$2</strong>$3",
        );
      }
      if (/^(Best Regards,|SALES DEPARTMENT)$/i.test(line.trim())) {
        return `<strong>${line}</strong>`;
      }
      if (line.includes("www.malgudicranes.com")) {
        return line
          .replace(
            "www.malgudicranes.com",
            '<a href="http://www.malgudicranes.com/">www.malgudicranes.com</a>',
          )
          .replace(
            "sales@malgudicranes.com",
            '<a href="mailto:sales@malgudicranes.com">sales@malgudicranes.com</a>',
          );
      }
      if (line.includes("Plot No. 238")) {
        return '📍 <a href="https://maps.app.goo.gl/YmgMWGVcCCAo13AY7">Plot No. 238, Sector No. 7, PCNTDA, Bhosari, Pune – 411026</a>';
      }
      if (/^MALGUDI CRANES AND EQUIPMENTS PVT LTD\.?$/i.test(line.trim())) {
        return `<div style="font-size:15px;font-weight:700;letter-spacing:0.3px;margin-top:4px;">${line}</div>`;
      }
      if (line.includes("#Build to Lift")) {
        return `<div style="font-size:12px;font-style:italic;color:#6d28d9;">${line}</div>`;
      }
      return line;
    });
    return `<div style="font-family: Calibri, Arial, sans-serif; font-size: 14px; line-height: 1.55;">${htmlLines.join("<br/>")}</div>`;
  };

  const buildQuotationPdf = (element, filename) => {
    const renderPdf = async () => {
      const printable = element.cloneNode(true);
      printable.classList.add("quotation-pdf");
      printable
        .querySelectorAll(".no-print, .quotation-page-num")
        .forEach((control) => control.remove());
      printable.style.position = "fixed";
      printable.style.left = "-10000px";
      printable.style.top = "0";
      printable.style.zIndex = "-1";
      printable.style.background = "#ffffff";
      document.body.appendChild(printable);

      let pdf;
      try {
        fitTechnicalAnnexures(element, printable);
        const borderedPages = Array.from(
          printable.querySelectorAll(".print-page-bordered"),
        );
        const targets = borderedPages.length > 0 ? borderedPages : [printable];

        const pageWidthMm = 210;
        const pageHeightMm = 297;
        const marginMm = 10;
        const contentWidthMm = pageWidthMm - marginMm * 2; // 190 mm
        const contentHeightMm = pageHeightMm - marginMm * 2 - 4; // 273 mm (leaves clear room for Page X of Y)

        // Wrap each page inside a 2px white frame (normal flow; html2pdf creates its own overlay).
        // Keeping width 190mm and 2px padding ensures html2canvas never clips outer 1.5px rounded borders.
        const makeHolder = (pageEl) => {
          const holder = document.createElement("div");
          holder.className = "quotation-pdf";
          holder.style.padding = "2px";
          holder.style.background = "#ffffff";
          holder.style.boxSizing = "border-box";
          holder.style.width = "190mm";
          const clone = pageEl.cloneNode(true);
          clone.style.margin = "0";
          clone.style.width = "100%";
          clone.style.boxSizing = "border-box";
          holder.appendChild(clone);
          return holder;
        };

        const captureOpts = {
          margin: 10,
          filename,
          html2canvas: {
            scale: 2,
            useCORS: true,
            windowWidth: 718,
            backgroundColor: "#ffffff",
            scrollX: 0,
            scrollY: 0,
          },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        };

        const capturePage = async (pageEl) => {
          const holder = makeHolder(pageEl);
          return html2pdf().set(captureOpts).from(holder).toCanvas().get("canvas");
        };

        // Initialize a clean A4 jsPDF instance from the first page's html2pdf worker, then clear & draw exact bordered pages.
        const firstHolder = makeHolder(targets[0]);
        const firstWorker = html2pdf().set(captureOpts).from(firstHolder);
        const firstCanvas = await firstWorker.toCanvas().get("canvas");
        pdf = await firstWorker.toPdf().get("pdf");
        while (pdf.internal.getNumberOfPages() > 1) {
          pdf.deletePage(pdf.internal.getNumberOfPages());
        }
        pdf.setPage(1);
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, 0, pageWidthMm, pageHeightMm, "F");

        let wroteAnyPage = false;
        for (let idx = 0; idx < targets.length; idx += 1) {
          const canvas = idx === 0 ? firstCanvas : await capturePage(targets[idx]);
          if (!canvas || !canvas.width || !canvas.height) continue;
          const pxPerMm = canvas.width / contentWidthMm;
          const rawHeightMm = canvas.height / pxPerMm;
          const slicePxH = Math.floor(contentHeightMm * pxPerMm);

          if (rawHeightMm <= contentHeightMm + 4) {
            if (wroteAnyPage) pdf.addPage();
            const scale = rawHeightMm > contentHeightMm ? contentHeightMm / rawHeightMm : 1;
            const drawW = contentWidthMm * scale;
            const drawH = rawHeightMm * scale;
            const drawX = marginMm + (contentWidthMm - drawW) / 2;
            const imgData = canvas.toDataURL("image/jpeg", 0.96);
            pdf.addImage(imgData, "JPEG", drawX, marginMm, drawW, drawH);
            wroteAnyPage = true;
          } else {
            for (let offsetY = 0; offsetY < canvas.height; offsetY += slicePxH) {
              if (wroteAnyPage) pdf.addPage();
              const h = Math.min(slicePxH, canvas.height - offsetY);
              const slice = document.createElement("canvas");
              slice.width = canvas.width;
              slice.height = h;
              const ctx = slice.getContext("2d");
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(0, 0, slice.width, slice.height);
              ctx.drawImage(canvas, 0, offsetY, canvas.width, h, 0, 0, canvas.width, h);
              const imgData = slice.toDataURL("image/jpeg", 0.96);
              pdf.addImage(imgData, "JPEG", marginMm, marginMm, contentWidthMm, h / pxPerMm);
              wroteAnyPage = true;
            }
          }
        }

        const total = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= total; i += 1) {
          pdf.setPage(i);
          pdf.setFontSize(8.5);
          pdf.setTextColor(100, 116, 139);
          pdf.text(
            `Page ${i} of ${total}`,
            pageWidthMm - marginMm,
            pageHeightMm - 5,
            { align: "right" },
          );
        }
        return pdf;
      } finally {
        printable.remove();
      }
    };

    return {
      save: async () => {
        const pdf = await renderPdf();
        pdf.save(filename);
        return pdf;
      },
      outputPdf: async (type = "datauristring") => {
        const pdf = await renderPdf();
        return pdf.output(type);
      },
    };
  };

  const persistSavedHoistUnitPrices = (itemList, overrideModel = "", overridePrice = 0) => {
    const updates = {};
    if (overrideModel && Number(overridePrice) > 0) {
      updates[String(overrideModel).trim().toLowerCase()] = Number(overridePrice);
    }
    (itemList || []).forEach((it) => {
      const price = Number(it?.unitPrice);
      if (!(price > 0)) return;
      const name = String(it?.itemName || "");
      const m = name.match(/(?:Supply of\s+)?(?:Electric\s+(?:Chain|Wire Rope)\s+Hoist|Chain Hoist|Wire Rope Hoist)\s*[-–]\s*([A-Za-z0-9._/-]+(?:\s+[A-Za-z0-9._/-]+)?)/i);
      if (m && m[1]) {
        updates[m[1].trim().toLowerCase()] = Math.round(price);
      }
    });
    if (Object.keys(updates).length > 0) {
      const merged = saveCustomHoistRates(updates);
      fetch("/api/rates/HOIST_CUSTOM_PRICES", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authorization },
        body: JSON.stringify({
          ratesJson: JSON.stringify(merged),
          updatedBy: userSession?.name || "User",
        }),
      }).catch(() => {});
    }
  };

  const handleLaunchEmailDraft = async () => {
    setIsPreparingEmail(true);
    setShareModalError("");
    try {
      const quote = savedQuoteRecord || (await handleSaveQuotation());
      if (!quote) {
        setShareModalError("Could not save quotation before opening Outlook.");
        return;
      }

      const fileName = `${previewData.quoteNumber || quote.quoteNumber || "Quotation"}.pdf`;
      const isHostPc = ["localhost", "127.0.0.1"].includes(window.location.hostname);
      if (!printSheetRef.current) {
        setShareModalError("Quotation preview is not ready yet. Please scroll once or refresh preview.");
        return;
      }
      let pdfBase64 = "";
      if (isHostPc) {
        try {
          pdfBase64 = await buildQuotationPdf(
            printSheetRef.current,
            fileName,
          ).outputPdf("datauristring");
        } catch (pdfErr) {
          setShareModalError("PDF generation failed: " + (pdfErr?.message || "Canvas error"));
          return;
        }
      }

      if (isHostPc && pdfBase64) {
        try {
          const res = await fetch("/api/quotations/open-outlook-draft", {
            method: "POST",
            headers: { ...authorization, "Content-Type": "application/json" },
            body: JSON.stringify({
              to: mailTo
                .split(/[;,]/)
                .map((s) => s.trim())
                .filter(Boolean)
                .join("; "),
              cc: mailCc
                .split(/[;,]/)
                .map((s) => s.trim())
                .filter(Boolean)
                .join("; "),
              bcc: mailBcc
                .split(/[;,]/)
                .map((s) => s.trim())
                .filter(Boolean)
                .join("; "),
              subject: mailSubject,
              htmlBody: buildHtmlEmailBody(),
              fileName,
              pdfBase64,
            }),
          });
          if (res.ok) {
            const okPayload = await res.json().catch(() => ({}));
            if (okPayload?.simulated) {
              await buildQuotationPdf(printSheetRef.current, fileName).save();
            }
            setStatusMessage({
              type: "info",
              text: okPayload?.message || "Outlook draft opened with PDF attached. After sending, click Mark as Shared.",
            });
            return;
          }
          const errPayload = await res.json().catch(() => ({}));
          setShareModalError(errPayload.error || errPayload.message || "Outlook launch returned HTTP " + res.status + " — falling back to PDF + mailto.");
        } catch (reqErr) {
          setShareModalError("Could not reach Outlook launcher (" + (reqErr?.message || "network error") + ") — downloading PDF + opening mailto.");
        }
      }

      // Fallback if Outlook COM backend endpoint is unavailable or on a remote PC: download PDF + open short mailto
      await buildQuotationPdf(printSheetRef.current, fileName).save();
      const params = new URLSearchParams();
      if (mailCc.trim()) params.set("cc", mailCc.trim());
      if (mailBcc.trim()) params.set("bcc", mailBcc.trim());
      params.set("subject", mailSubject);
      const safeBody = mailBody.length > 1300 ? mailBody.slice(0, 1300) + "\n..." : mailBody;
      params.set("body", safeBody);
      const toAddr = encodeURIComponent(mailTo.trim());
      window.location.href = `mailto:${toAddr}?${params.toString().replace(/\+/g, "%20")}`;
      setStatusMessage({
        type: "info",
        text: "PDF downloaded & Outlook draft opened on your PC. Attach the downloaded PDF, send, and click Mark as Shared.",
      });
    } finally {
      setIsPreparingEmail(false);
    }
  };

  const isHoistSelected =
    productType.includes("Wire Rope Hoist") ||
    productType.includes("Chain Hoist");
  const isEotSelected =
    productType.includes("SGEOT") || productType.includes("DGEOT");
  const hasRfqSpan = !isHoistSelected && productType !== "Goods Lift";
  const hasRfqBay = hasRfqSpan && productType !== "Jib Crane";

  const matchingReferences = useMemo(() => {
    if (!isEotSelected) return [];
    return findMatchingQuotations(
      {
        productType,
        capacity: calcCap,
        span: calcSpan,
        hol: calcHol,
        hoistMake: calcHoistMake,
      },
      savedQuotes,
    );
  }, [
    isEotSelected,
    productType,
    calcCap,
    calcSpan,
    calcHol,
    calcHoistMake,
    savedQuotes,
  ]);

  const pastTechReferences = useMemo(() => {
    const capNum = parseHoistCapacityTonnes(calcCap) || Number(calcCap) || 0;
    const spanNum = Number(calcSpan) || 0;
    const holNum = Number(calcHol) || 0;
    const numFrom = (val) => {
      const m = String(val || "").match(/(\d+(?:\.\d+)?)/);
      return m ? Number(m[1]) : 0;
    };
    return (savedQuotes || [])
      .filter(
        (q) =>
          q &&
          q.technicalSpecsJson &&
          q.productType === productType &&
          /SHARED|SENT|WON|APPROVED/i.test(String(q.status || "")),
      )
      .map((q) => {
        let parsed = null;
        try {
          parsed = parseTechnicalSheets(q.technicalSpecsJson);
        } catch {
          parsed = null;
        }
        const specRows = Array.isArray(parsed?.specs) ? parsed.specs : [];
        if (specRows.length === 0) return null;
        const capVal =
          specRows.find((s) => /capacity|swl|type/i.test(s.key))?.value ||
          q.capacity ||
          "";
        const spanVal =
          specRows.find((s) => /span/i.test(s.key))?.value || q.span || "";
        const holVal =
          specRows.find((s) => /hol|lift/i.test(s.key))?.value || q.hol || "";
        const spanParts = String(spanVal).split("|");
        const qCap = parseHoistCapacityTonnes(capVal) || numFrom(capVal);
        const qSpan = numFrom(spanParts[0]);
        const qHol = spanParts[1] ? numFrom(spanParts[1]) : numFrom(holVal);
        let score = 40;
        if (capNum > 0 && qCap > 0 && Math.abs(capNum - qCap) < 0.01)
          score += 30;
        else if (capNum > 0 && qCap > 0 && Math.abs(capNum - qCap) <= 1)
          score += 15;
        if (spanNum > 0 && qSpan > 0 && Math.abs(spanNum - qSpan) <= 1)
          score += 15;
        if (holNum > 0 && qHol > 0 && Math.abs(holNum - qHol) <= 1) score += 15;
        return {
          quote: q,
          parsed,
          specCount: specRows.length,
          qCap,
          qSpan,
          qHol,
          score,
        };
      })
      .filter(Boolean)
      .sort(
        (a, b) => b.score - a.score || (b.quote.id || 0) - (a.quote.id || 0),
      )
      .slice(0, 6);
  }, [savedQuotes, productType, calcCap, calcSpan, calcHol]);

  const handleApplyPastTechnicalSheet = (entry) => {
    if (!entry?.parsed) return;
    if (Array.isArray(entry.parsed.specs) && entry.parsed.specs.length > 0) {
      setSpecs(entry.parsed.specs);
    }
    if (entry.parsed.primaryTechnicalImage) {
      setPrimaryTechnicalImage(entry.parsed.primaryTechnicalImage);
    }
    if (
      Array.isArray(entry.parsed.additionalTechnicalSheets) &&
      entry.parsed.additionalTechnicalSheets.length > 0
    ) {
      setAdditionalTechnicalSheets(entry.parsed.additionalTechnicalSheets);
    }
    setStatusMessage({
      type: "success",
      text: `Loaded technical sheet (${entry.specCount} parameters) from ${entry.quote.quoteNumber || entry.quote.customerName || "past quote"}.`,
    });
  };

  const handleApplyReferenceQuote = (refQuote) => {
    const isDG = productType.includes("DGEOT");
    const computed = calculateEotCosting({
      isDoubleGirder: isDG,
      capacity: refQuote.capacity || calcCap,
      span: refQuote.span || calcSpan,
      hol: refQuote.hol || calcHol,
      bayLength: calcBay,
      qty: calcQty,
      hoistMake: refQuote.hoistMake || calcHoistMake,
      ...getEotCostingOptions(),
    });

    if (refQuote.items && refQuote.items.length > 0) {
      const { includeRail, includeBusbar, includeGantry } = eotSupplyFromItems(
        refQuote.items,
      );
      setEotSupply({ includeRail, includeBusbar });
      setCalcIncludeGantry(includeGantry);
      setItems(
        refQuote.items.map((it) => ({
          itemName: it.itemName,
          description: it.description || "",
          quantity: it.quantity || 1,
          unit: it.unit || "NOS",
          unitPrice: it.unitPrice || 0,
        })),
      );
      if (refQuote.technicalSpecsJson) {
        try {
          setSpecs(
            parseTechnicalSheets(refQuote.technicalSpecsJson).specs ??
              computed.specs,
          );
        } catch {
          setSpecs(computed.specs);
        }
      }
    } else {
      const updatedItems = [...computed.lineItems];
      if (updatedItems.length > 0) {
        updatedItems[0] = {
          ...updatedItems[0],
          unitPrice: refQuote.craneUnitPrice,
        };
      }
      setItems(updatedItems);
      setSpecs(specsWithEotScope(computed.specs, updatedItems));
    }

    setCalcCap(refQuote.capacity || calcCap);
    setCalcSpan(refQuote.span || calcSpan);
    setCalcHol(refQuote.hol || calcHol);
    setSubject(
      `Offer for supply of ${isDG ? "DG" : "SG"} EOT Crane of ${refQuote.capacity || calcCap}T Capacity (Ref: ${refQuote.refNo})`,
    );
    setStatusMessage({
      type: "info",
      text: `Applied reference pricing from ${refQuote.refNo} (${refQuote.customer}) — Crane Unit Rate: ${formatINR(refQuote.craneUnitPrice)}`,
    });
  };

  const goNextStep = () => {
    if (step === 1 && !customerName.trim()) {
      setStatusMessage({
        type: "danger",
        text: "Step 1: Please enter or select a Customer / Company Name before proceeding.",
      });
      return;
    }
    navigateToStep(Math.min(4, step + 1));
  };

  const navigateToStep = (targetStep) => {
    if (isService && targetStep === 2) targetStep = step === 1 ? 3 : 1;
    if (step === 2 && targetStep > 2 && pendingEotWorking) {
      applyGeneratedEotWorking(pendingEotWorking.lineItems);
    }
    setStatusMessage({ type: "", text: "" });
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
      setStatusMessage({
        type: "danger",
        text: "Please enter a Customer Name in Step 1.",
      });
      return;
    }

    setIsSaving(true);
    setStatusMessage({ type: "", text: "" });

    const reference = customQuoteNumber.trim() || String(nextSeqNo);
    const suffix = normalizeQuoteNumber(reference).replace(/^\d+-/, "");
    const existing =
      savedQuotes.find(
        (quote) =>
          normalizeQuoteNumber(quote.quoteNumber) ===
          normalizeQuoteNumber(reference),
      ) ||
      (quoteMode === "new" &&
        !isQuoteNoEdited &&
        savedQuotes.find(
          (quote) =>
            quote.status === "DRAFT" &&
            normalizeQuoteNumber(quote.customerName) ===
              normalizeQuoteNumber(customerName) &&
            resolveSavedProduct(quote) === productType &&
            normalizeQuoteNumber(quote.leadRef) ===
              normalizeQuoteNumber(leadRef) &&
            normalizeQuoteNumber(quote.quoteNumber).replace(/^\d+-/, "") ===
              suffix,
        ));
    const existingIsLocal = isLocalQuote(existing);
    const storageKey = `erp_quotes_${userSession.companyId}`;

    const replaceSaved = (records, quote) => {
      const matchingId = records.some((entry) => entry.id === quote.id);
      return matchingId
        ? records.map((entry) => (entry.id === quote.id ? quote : entry))
        : [quote, ...records];
    };

    const pendingEotItems = pendingEotWorking?.lineItems;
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
      quotationCategory: isService ? "SERVICE" : "SALES",
      productType,
      subject,
      technicalSpecsJson: serializeTechnicalSheets(
        pendingEotItems ? specsWithEotScope(specs, pendingEotItems) : specs,
      ),
      validityDays: Number(validityDays) || 30,
      discountPercent: Number(discountPercent) || 0,
      discountAmount,
      markupPercent: Number(markupPercent) || 0,
      packingForwarding: Number(packingForwarding) || 0,
      gstRate: Number(gstRate) || 18,
      gstType,
      supplierScope: offerScope,
      customerScope,
      commercialTerms,
      status: existing?.status || "DRAFT",
      createdBy: preparedBy || userSession.name,
      items: (pendingEotItems || effectiveItems).map((it) => ({
        itemName: it.itemName,
        description: it.description,
        quantity: Number(it.quantity) || 1,
        unit: it.unit || "NOS",
        unitPrice: Number(it.unitPrice) || 0,
      })),
    };

    try {
      let saved;
      let saveLocation;
      if (!existingIsLocal) {
        let response;
        try {
          response = await fetch("/api/quotations", {
            method: "POST",
            headers: { ...authorization, "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
        } catch {
          if (existing)
            throw new Error(
              "Reconnect to the ERP backend to update this quotation.",
            );
        }
        if (response) {
          if (!response.ok)
            throw new Error("The ERP backend could not save this quotation.");
          saved = await response.json();
          saveLocation = "to the database";
        }
      }

      if (!saved) {
        const cached = JSON.parse(localStorage.getItem(storageKey) || "[]");
        const local =
          existing ||
          cached.find(
            (quote) =>
              normalizeQuoteNumber(quote.quoteNumber) ===
              normalizeQuoteNumber(payload.quoteNumber),
          );
        const savedItems = payload.items.map((item) => ({
          ...item,
          lineTotal: item.quantity * item.unitPrice,
        }));
        const savedSubtotal = savedItems.reduce(
          (sum, item) => sum + item.lineTotal,
          0,
        );
        const beforeGst = savedSubtotal + payload.packingForwarding;
        const savedGst = Math.round(beforeGst * payload.gstRate) / 100;
        saved = {
          ...payload,
          id: local?.id ?? (window.crypto.randomUUID?.() || Date.now()),
          savedLocally: true,
          quoteDate: new Date().toISOString().slice(0, 10),
          status: local?.status || payload.status,
          subtotal: savedSubtotal,
          gstAmount: savedGst,
          grandTotal: beforeGst + savedGst,
          items: savedItems,
          company: {
            code: userSession.companyCode,
            name: userSession.companyName,
          },
        };
        localStorage.setItem(
          storageKey,
          JSON.stringify(replaceSaved(cached, saved)),
        );
        saveLocation = "in this browser";
      }
      if (pendingEotItems) applyGeneratedEotWorking(pendingEotItems);
      persistSavedHoistUnitPrices(payload.items);
      setSavedQuotes((records) => replaceSaved(records, saved));
      setSavedQuoteRecord(saved);
      setCustomQuoteNumber(saved.quoteNumber);
      setIsQuoteNoEdited(true);
      await reportDraftSaved(saved, saveLocation);
      return saved;
    } catch (error) {
      setStatusMessage({
        type: "danger",
        text: error.message || "Could not save quotation.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const reportDraftSaved = async (quote, location) => {
    const synced =
      quote.status === "SENT" ||
      (await syncLeadTrackerStatus("QUOTATION REQ.", quote));
    setStatusMessage({
      type: synced ? "info" : "danger",
      text: synced
        ? `Quotation ${quote.quoteNumber} saved ${location}.`
        : `Quotation ${quote.quoteNumber} saved ${location}, but the BI Hub status could not be synced.`,
    });
    setStep(4);
  };

  const savePdfToHubFolder = async (quote) => {
    if (!printSheetRef.current || !quote?.quoteNumber) return;
    try {
      const fileName = `${String(quote.quoteNumber).replace(/[\\/:*?"<>|]/g, "_")}.pdf`;
      const pdfBase64 = await buildQuotationPdf(printSheetRef.current, fileName).outputPdf("datauristring");
      const refTokens = getLeadNumbers();
      const preGstValue = Math.round(Math.max(0, Number(quote.subtotal || 0) - Number(quote.discountAmount || 0) + Number(quote.packingForwarding || 0)) * 100) / 100;
      const res = await hubFetch(`${hubApi}/quotations/save-pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName,
          pdfBase64,
          category: isService ? "SERVICE" : "SALES",
          leadIds: refTokens,
          quoteNo: quote.quoteNumber,
          // With several RFQs each lead already has its own share of the value.
          ...(refTokens.length < 2 ? { quotationSharedValue: preGstValue } : {}),
          customerName: quote.customerName || customerName,
        }),
      });
      return await res.json();
    } catch {}
  };

  const parseSavedPdfForUpload = async (file) => {
    if (!file) return;
    const base = file.name.replace(/\.pdf$/i, "").trim();
    const parts = base.split("-");
    const mDate = base.match(/(\d{1,2})[-/]([A-Za-z]{3})[-/](\d{2,4})/);
    const months = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };
    const fnDate = mDate && months[mDate[2].toLowerCase()]
      ? `${mDate[3].length === 2 ? "20" + mDate[3] : mDate[3]}-${months[mDate[2].toLowerCase()]}-${mDate[1].padStart(2, "0")}`
      : "";
    setUploadMissingModal((m) => ({
      ...m,
      quoteNumber: base,
      customerName: (parts[1] || "").trim() || m.customerName,
      quoteDate: fnDate || m.quoteDate,
      detectStatus: "⏳ Reading PDF & detecting cost/details...",
      error: "",
    }));
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(new Error("Read failed"));
        r.readAsDataURL(file);
      });
      const res = await hubFetch(`${hubApi}/admin/quotation-folders/parse-upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, dataUrl }),
      });
      if (!res.ok) throw new Error("Parser unavailable");
      const parsed = await res.json();
      const grand = Number(parsed.grandTotal) || 0;
      const detectedProd = normalizeProductCategory(parsed.productCode, parsed.subject);
      const specsCount = Array.isArray(parsed.specs) ? parsed.specs.length : 0;
      const itemsCount = Array.isArray(parsed.items) ? parsed.items.length : 0;
      setUploadMissingModal((m) => m ? ({
        ...m,
        quoteNumber: parsed.quoteNumber || m.quoteNumber,
        customerName: parsed.customerName || m.customerName,
        customerLocation: parsed.customerLocation || "",
        contactPerson: parsed.contactPerson || "",
        customerEmail: parsed.customerEmail || "",
        productType: detectedProd || m.productType,
        quoteDate: parsed.quoteDate || m.quoteDate,
        grandTotal: grand > 0 ? String(grand) : m.grandTotal,
        subject: parsed.subject || "",
        preparedBy: parsed.preparedBy || "",
        rfqDate: parsed.rfqDate || "",
        rfqInputs: parsed.rfqInputs || {},
        parsedItems: Array.isArray(parsed.items) ? parsed.items : [],
        parsedSpecs: Array.isArray(parsed.specs) ? parsed.specs : [],
        detectStatus: grand > 0
          ? `✅ Auto-detected ₹${grand.toLocaleString("en-IN")} (Incl. GST), ${itemsCount} item(s), ${specsCount} technical spec(s).`
          : "✅ Filename loaded (enter total value if not printed).",
      }) : m);
    } catch {
      setUploadMissingModal((m) => m ? ({ ...m, detectStatus: "Filename loaded. Enter total value below." }) : m);
    }
  };

  const submitUploadMissingQuote = async (e) => {
    e.preventDefault();
    if (!uploadMissingModal) return;
    const qNo = String(uploadMissingModal.quoteNumber || "").trim();
    const cust = String(uploadMissingModal.customerName || "").trim();
    if (!qNo || !cust) {
      setUploadMissingModal((m) => ({ ...m, error: "Quotation No and Customer Name are required." }));
      return;
    }
    try {
      const total = Number(uploadMissingModal.grandTotal || 0);
      const basic = Math.round((total / 1.18) * 100) / 100;
      const itemsToSave = Array.isArray(uploadMissingModal.parsedItems) && uploadMissingModal.parsedItems.length > 0
        ? uploadMissingModal.parsedItems
        : [{ itemName: `Supply of ${uploadMissingModal.productType || "Equipment"}`, description: qNo, quantity: 1, unit: "NOS", unitPrice: basic }];
      const specsJson = (Array.isArray(uploadMissingModal.parsedSpecs) && uploadMissingModal.parsedSpecs.length > 0) || uploadMissingModal.rfqDate
        ? JSON.stringify({
            specs: uploadMissingModal.parsedSpecs || [],
            rfqDate: uploadMissingModal.rfqDate || "",
            rfqInputs: uploadMissingModal.rfqInputs || {},
            importedFromPdf: true,
          })
        : undefined;
      const res = await fetch("/api/quotations", {
        method: "POST",
        headers: { ...authorization, "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: userSession.companyId,
          quoteNumber: qNo,
          customerName: cust,
          customerLocation: uploadMissingModal.customerLocation || "",
          contactPerson: uploadMissingModal.contactPerson || "",
          customerEmail: uploadMissingModal.customerEmail || "",
          quotationCategory: isServiceRole || /-(SVC|AMC|INST|HC|SPARES)-/i.test(qNo) ? "SERVICE" : "SALES",
          productType: uploadMissingModal.productType || "Single Girder EOT (SGEOT)",
          quoteDate: uploadMissingModal.quoteDate || new Date().toISOString().slice(0, 10),
          gstType: "IGST",
          gstRate: 18,
          status: "SENT",
          createdBy: uploadMissingModal.preparedBy || userSession.name || "Admin",
          subject: uploadMissingModal.subject || `Offer for supply of ${uploadMissingModal.productType || "Equipment"}`,
          ...(specsJson ? { technicalSpecsJson: specsJson } : {}),
          items: itemsToSave,
        }),
      });
      if (!res.ok) throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
      const created = await res.json();
      setSavedQuotes((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
      setUploadMissingModal(null);
      setStatusMessage({ type: "info", text: `Uploaded missing quotation ${created.quoteNumber}.` });
    } catch (err) {
      setUploadMissingModal((m) => ({ ...m, error: err.message || "Failed to save quotation." }));
    }
  };

  const markQuotationShared = async () => {
    if (isSaving) return;
    setShareModalError("");
    const quote = savedQuoteRecord || (await handleSaveQuotation());
    if (!quote) {
      setShareModalError("Could not save quotation before marking as shared.");
      return;
    }
    setIsSaving(true);
    try {
      const synced = await syncLeadTrackerStatus("QUOTATION SHARED", quote);
      if (!synced) throw new Error(lastSyncErrorRef.current || "The BI Hub status could not be updated.");
      const folderSave = await savePdfToHubFolder(quote);

      let updated = quote;
      if (quote.status !== "SENT") {
        if (isLocalQuote(quote)) {
          const key = `erp_quotes_${userSession.companyId}`;
          const cached = JSON.parse(localStorage.getItem(key) || "[]");
          updated = { ...quote, status: "SENT" };
          localStorage.setItem(
            key,
            JSON.stringify(
              cached.map((entry) => (entry.id === quote.id ? updated : entry)),
            ),
          );
        } else {
          const response = await fetch(
            `/api/quotations/${encodeURIComponent(quote.id)}/status`,
            {
              method: "PATCH",
              headers: { ...authorization, "Content-Type": "application/json" },
              body: JSON.stringify({ status: "SENT" }),
            },
          );
          if (!response.ok)
            throw new Error(
              "The BI Hub was updated, but the ERP record could not be marked sent.",
            );
          updated = await response.json();
        }
      }
      setSavedQuoteRecord(updated);
      setSavedQuotes((quotes) =>
        quotes.map((entry) => (entry.id === updated.id ? updated : entry)),
      );
      setShowShareModal(false);
      setStatusMessage({
        type: "info",
        text: `Quotation ${updated.quoteNumber} marked as shared.${folderSave?.keptOriginal ? " The original PDF already in the quotation folder was kept unchanged. If this offer has changed, save it as a new revision." : ""}`,
      });
    } catch (error) {
      const msg = error.message || "Could not mark quotation as shared.";
      setShareModalError(msg);
      setStatusMessage({
        type: "danger",
        text: msg,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const openSavedQuoteInStep4 = (quote) => {
    setHoistCapacitySearch("");
    // Hydrate live builder fields so reversing back from PDF view preserves all details for editing
    setCustomerName(quote.customerName || "");
    setContactPerson(quote.contactPerson || "");
    setCustomerLocation(quote.customerLocation || "");
    setCustomerAddress(quote.customerAddress || "");
    setCustomerState(quote.customerState || "Maharashtra");
    setCustomerPhone(quote.customerPhone || "");
    setCustomerEmail(quote.customerEmail || "");
    setLeadRef(quote.leadRef || "");
    if (quote.productType) setProductType(resolveSavedProduct(quote));
    setSubject(quote.subject ?? "");
    if (quote.quoteNumber) {
      setCustomQuoteNumber(quote.quoteNumber);
      setIsQuoteNoEdited(true);
    }
    if (quote.validityDays) setValidityDays(quote.validityDays);
    setDiscountPercent(quote.discountPercent ?? 0);
    setMarkupPercent(quote.markupPercent ?? 0);
    if (quote.packingForwarding !== undefined)
      setPackingForwarding(quote.packingForwarding);
    if (quote.gstRate) setGstRate(quote.gstRate);
    if (quote.gstType) setGstType(quote.gstType);
    if (quote.supplierScope) setSupplierScope(quote.supplierScope);
    if (quote.customerScope) setCustomerScope(quote.customerScope);
    restoreCommercialTerms(quote.commercialTerms);
    if (quote.createdBy) setPreparedBy(quote.createdBy);
    loadTechnicalSheets(quote);
    const techMeta = parseTechnicalSheets(quote.technicalSpecsJson);
    const savedItems = (quote.items || []).map((it, idx) => ({
      itemName: it.itemName,
      description: it.description || "",
      quantity: it.quantity || 1,
      unit: it.unit || "NOS",
      unitPrice: it.unitPrice || 0,
      customValues: techMeta.singleItemCustomValues?.[idx] || {},
    }));
    const savedAreas =
      Array.isArray(techMeta.savedAreaSections) && techMeta.savedAreaSections.length > 0
        ? techMeta.savedAreaSections
        : readSavedAreaSections(savedItems);
    setPriceMode(savedAreas.length ? "multi" : "single");
    if (savedAreas.length) setAreaSections(savedAreas);
    generatedEotItems.current = techMeta.generatedEotItems
      ? savedItems
      : null;
    setItems(savedItems);
    setSavedQuoteRecord(quote);
    setSubTab("builder");
    const savedStep = Number(
      parseTechnicalSheets(quote.technicalSpecsJson).wizardStep,
    );
    setStep(
      quote.status === "DRAFT" && savedStep >= 1 && savedStep <= 4
        ? (resolveSavedProduct(quote) === "Service" && savedStep === 2 ? 3 : savedStep)
        : 4,
    );
  };

  const startNewQuotation = () => {
    resetComponentScope(productType);
    generatedEotItems.current = null;
    setPriceMode("single");
    setCustomColumns([]);
    setShowAddColumnBar(false);
    setNewColumnLabel("");
    setSupplierScope(DEFAULT_SUPPLIER_SCOPE);
    setKbkCosting(null);
    setEotPlateOverrides({});
    setEotSupply({ includeRail: true, includeBusbar: true });
    setCalcIncludeGantry(false);
    setRfqDate("");
    setValidityDays(30);
    restoreCommercialTerms(DEFAULT_COMMERCIAL_TERMS);
    setHoistCapacitySearch("");
    setSavedQuoteRecord(null);
    directRef.current = null;
    setQuoteMode("new");
    setRevNo(0);
    setIsQuoteNoEdited(false);
    setProductImageUrl("");
    setGalleryImageUrl(defaultGallery);
    const inputs = emptyRfqInputs();
    setRfqInputs(inputs);
    syncProductSpecsAndItems({ ...inputs, reset: true });
    setAdditionalTechnicalSheets([]);
    setPrimaryTechnicalBay("");
    setPrimaryTechnicalTab("");
    setPrimaryTechnicalImage("");
    setPrimaryTechnicalExtraImages([]);
    setIncludeKbkReferencePhoto(false);
    setShowDiagramInOffer(false);
    setSignatureAllPages(false);
    setSignaturePages({});
    setSalesSignoffAllPages(false);
    setSalesSignoffPages({});
    setSelectedLeadIdx("");
    setCustomerName("");
    setContactPerson("");
    setCustomerLocation("");
    setCustomerAddress("");
    setCustomerPhone("");
    setCustomerEmail("");
    setLeadRef("");
    setServiceLeadId("");
    resetServiceFields(productType);
    setStep(1);
    setSubTab("builder");
    setStatusMessage({ type: "", text: "" });
  };

  const parseTechnicalSheets = (json) => {
    try {
      const value = JSON.parse(json || "null");
      if (Array.isArray(value)) return { specs: value, additionalSheets: [] };
      if (Array.isArray(value?.specs) && Array.isArray(value.additionalSheets))
        return value;
    } catch {}
    return { specs: null, additionalSheets: [] };
  };

  const resolveSavedProduct = (quote) => {
    if (
      quote.productType === "KBK Light Crane System" ||
      quote.productType === "KBK / LCS Crane" ||
      quote.productType === "KBK" ||
      quote.productType === "KBK / LCS"
    )
      return "LCS Crane";
    if (quote.productType !== "LCS Crane / Goods Lift")
      return quote.productType;

    const { specs: savedSpecs } = parseTechnicalSheets(
      quote.technicalSpecsJson,
    );
    const craneSpecs = savedSpecs?.some(
      (spec) => spec.key === "Type of Crane" || spec.group,
    );
    return craneSpecs ? "LCS Crane" : "Goods Lift";
  };

  const loadTechnicalSheets = (quote) => {
    const technical = parseTechnicalSheets(quote.technicalSpecsJson);
    setServiceLeadId(technical.serviceLeadId || "");
    setCustomerScope(quote.customerScope ?? (quote.productType === "Service" ? "" : DEFAULT_CUSTOMER_SCOPE));
    setKbkCosting(technical.kbkCosting ?? null);
    resetComponentScope(resolveSavedProduct(quote), technical.componentScope);
    setSupplierScope(technical.componentScope?.scopeNotes ?? quote.supplierScope ?? DEFAULT_SUPPLIER_SCOPE);
    if (resolveSavedProduct(quote)?.includes("EOT")) {
      const oldScope = quote.items?.length
        ? eotSupplyFromItems(quote.items)
        : { includeRail: true, includeBusbar: true, includeGantry: false };
      const { includeRail, includeBusbar, includeGantry } = {
        ...oldScope,
        ...technical.eotSupply,
      };
      setEotSupply({ includeRail, includeBusbar });
      setCalcIncludeGantry(includeGantry);
    }
    setEotPlateOverrides(technical.eotPlateOverrides || {});
    const template =
      CRANE_TEMPLATES[resolveSavedProduct(quote)] ||
      CRANE_TEMPLATES["Single Girder EOT (SGEOT)"];
    markSavedHoistSheet(technical.specs);
    setSpecs(
      technical.specs ?? template.specs.map((spec) => ({ ...spec, value: "" })),
    );
    setRfqInputs({ ...emptyRfqInputs(), ...technical.rfqInputs });
    setAdditionalTechnicalSheets(
      technical.additionalSheets.map((sheet) => ({
        ...sheet,
        editorId: ++technicalSheetSequence.current,
      })),
    );
    const savedJibCoverImg = technical.productImageUrl === "/jib-manual.png" || technical.productImageUrl === "/jib-motorized.png" ? technical.productImageUrl : "";
    setPrimaryTechnicalImage(technical.primaryTechnicalImage || savedJibCoverImg);
    setPrimaryTechnicalExtraImages(
      Array.isArray(technical.primaryTechnicalExtraImages)
        ? technical.primaryTechnicalExtraImages
        : [],
    );
    setProductImageUrl(savedJibCoverImg ? "" : (technical.productImageUrl || ""));
    setGalleryImageUrl(technical.galleryImageUrl || defaultGallery);
    setPrimaryTechnicalBay(technical.primaryTechnicalBay || "");
    setPrimaryTechnicalTab(technical.primaryTechnicalTab || "");
    setIncludeKbkReferencePhoto(technical.includeKbkReferencePhoto === true);
    setKbkReferenceImage(
      technical.kbkReferenceImage || "/kbk-installation-reference.png",
    );
    setIncludeKbkSupportPhoto(technical.includeKbkSupportPhoto === true);
    setKbkSupportImage(
      technical.kbkSupportImage || "/lcs-support-structure.png",
    );
    setRfqDate(technical.rfqDate || "");
    setSkipTechnicalSheet(technical.skipTechnicalSheet === true);
    setQuoteCurrency(technical.quoteCurrency === "USD" ? "USD" : "INR");
    setUsdExchangeRate(Number(technical.usdExchangeRate) > 0 ? Number(technical.usdExchangeRate) : 85);
    if (technical.techRefOptions && typeof technical.techRefOptions === "object") {
      setTechRefOptions((prev) => ({ ...prev, ...technical.techRefOptions }));
    }
    setShowDiagramInOffer(technical.showDiagramInOffer === true);
    if (typeof technical.signatureImageUrl === "string" && technical.signatureImageUrl) {
      setSignatureImageUrl(technical.signatureImageUrl);
    }
    setSignatureAllPages(technical.signatureAllPages === true);
    setSignaturePages(
      technical.signaturePages && typeof technical.signaturePages === "object"
        ? technical.signaturePages
        : {},
    );
    setSalesSignoffAllPages(technical.salesSignoffAllPages === true);
    setSalesSignoffPages(
      technical.salesSignoffPages && typeof technical.salesSignoffPages === "object"
        ? technical.salesSignoffPages
        : {},
    );
    setCommercialColumnsMode(
      technical.commercialColumnsMode === "simple" ? "simple" : "full",
    );
    setCustomColumns(
      Array.isArray(technical.customColumns) ? technical.customColumns : [],
    );
  };

  const serializeTechnicalSheets = (scopeSpecs = specs) =>
    JSON.stringify({
      ...(isService && serviceLeadId ? { serviceLeadId } : {}),
      specs: isService ? [] : scopeSpecs,
      additionalSheets: isService ? [] : additionalTechnicalSheets,
      primaryTechnicalImage,
      ...(primaryTechnicalExtraImages.length
        ? { primaryTechnicalExtraImages }
        : {}),
      ...(productImageUrl ? { productImageUrl } : {}),
      ...(galleryImageUrl !== defaultGallery ? { galleryImageUrl } : {}),
      ...(primaryTechnicalBay
        ? { primaryTechnicalBay, primaryTechnicalTab }
        : {}),
      ...(isModularCrane(productType) && includeKbkReferencePhoto
        ? { includeKbkReferencePhoto: true, kbkReferenceImage }
        : {}),
      ...(isModularCrane(productType) && includeKbkSupportPhoto
        ? { includeKbkSupportPhoto: true, kbkSupportImage }
        : {}),
      ...(isOtherProduct && skipTechnicalSheet ? { skipTechnicalSheet: true } : {}),
      ...(quoteCurrency === "USD" ? { quoteCurrency: "USD", usdExchangeRate: Number(usdExchangeRate) > 0 ? Number(usdExchangeRate) : 85 } : {}),
      rfqDate,
      showDiagramInOffer,
      ...(isTechRefSupportedProduct(productType) ? { techRefOptions } : {}),
      ...(signatureImageUrl ? { signatureImageUrl } : {}),
      ...(signatureAllPages ? { signatureAllPages: true } : {}),
      ...(Object.keys(signaturePages).length > 0 ? { signaturePages } : {}),
      ...(salesSignoffAllPages ? { salesSignoffAllPages: true } : {}),
      ...(Object.keys(salesSignoffPages).length > 0 ? { salesSignoffPages } : {}),
      rfqInputs,
      wizardStep: step,
      commercialColumnsMode,
      ...(customColumns.length ? { customColumns } : {}),
      ...(priceMode === "multi" && areaSections.length
        ? { savedAreaSections: areaSections }
        : {}),
      ...(priceMode === "single" && customColumns.length
        ? { singleItemCustomValues: items.map((it) => it.customValues || {}) }
        : {}),
      ...(isEotSelected
        ? {
            eotSupply: { ...eotSupply, includeGantry: calcIncludeGantry },
            eotPlateOverrides,
            componentScope: {
              options: scopeOptions, loadCell: calcLoadCell, rrc: calcRrc,
              antiCollision: calcAntiCollision, profitMarginPct: calcProfitPct,
              scopeNotes: supplierScope, applied: generatedSchedule,
            },
            generatedEotItems:
              priceMode === "single" &&
              (items === generatedEotItems.current ||
                Boolean(pendingEotWorking)),
          }
        : {}),
      ...(isModularCrane(productType) && kbkCosting ? { kbkCosting } : {}),
    });

  const jibRotation =
    specs.find((spec) => spec.key === "Rotation Drive")?.value || "";
  const jibCrossTravel =
    specs.find((spec) => spec.key === "Hoist Cross Travel")?.value || "";

  const applyJibTemplate = (rotation) => {
    // The usual angle follows the drive, unless another angle was given.
    const usualAngle = { Manual: "270 degrees", Motorized: "350 degrees" }[jibRotation];
    const angle = readJibSheet(specs).angle;
    setSpecs((previous) =>
      refillJib(previous, { rotation, ...(angle === usualAngle ? { angle: "" } : {}) })
        .map((spec) => (spec.key === "Rotation Drive" ? { ...spec, value: rotation } : spec)),
    );
    if (!primaryTechnicalImage || primaryTechnicalImage === "/jib-manual.png" || primaryTechnicalImage === "/jib-motorized.png") {
      setPrimaryTechnicalImage(rotation === "Motorized" ? "/jib-motorized.png" : "/jib-manual.png");
    }
  };

  const setJibCrossTravel = (value) => {
    setSpecs((previous) =>
      refillJib(previous, { crossTravel: value }).map((spec) =>
        spec.key === "Hoist Cross Travel" ? { ...spec, value } : spec,
      ),
    );
  };

  // For older quotations: adds the standard lines and drops the sizes that belong in the GA drawing.
  const fillJibSheet = () => {
    setSpecs((previous) => {
      const kept = dropGaDetails(previous);
      return refillJibSheet(kept, [], buildJibSheet({ ...rfqInputs, ...readJibSheet(kept) }, craftsmanChain));
    });
    setStatusMessage({ type: "info", text: "Jib technical sheet filled. Values you typed are kept." });
  };

  const addTechnicalSheet = () => {
    if (isTechRefSupportedProduct(productType)) {
      const refRes = buildTechRefResult();
      if (refRes) {
        addTechnicalSheets({
          title: `${productType}${calcCap ? ` - ${calcCap}T` : ""}`,
          kind: isModularCrane(productType) ? "modular" : undefined,
          specs: refRes.specs.map((spec) => ({ ...spec })),
        });
        return;
      }
    }
    const template =
      CRANE_TEMPLATES[productType] ||
      CRANE_TEMPLATES["Single Girder EOT (SGEOT)"];
    addTechnicalSheets({
      title: "",
      kind: isModularCrane(productType) ? "modular" : undefined,
      specs: productType === "Jib Crane"
        ? buildJibSheet({}, craftsmanChain)
        : template.specs.map((spec) => ({ ...spec, value: "" })),
    });
  };

  const selectedHoistMake =
    hoistSheetMake ||
    (["Carlstahl", "Malgudi"].includes(calcHoistMake) ? calcHoistMake : "");
  const hoistCapacity = parseHoistCapacityTonnes(
    hoistCapacitySearch.trim() || calcCap,
  );
  const hasInvalidHoistCapacity =
    Boolean(hoistCapacitySearch.trim()) && !(hoistCapacity > 0);
  const allHoistOptions = getQuotationHoistOptions({
    make: selectedHoistMake,
    capacity: hoistCapacity,
    lift: calcHol,
    flangeWidth: calcFlangeWidth,
  });
  const hoistOptions =
    productType === "Electric Wire Rope Hoist"
      ? allHoistOptions.filter((option) => option.id.startsWith("wire-rope"))
      : productType === "Electric Chain Hoist"
        ? allHoistOptions.filter((option) => !option.id.startsWith("wire-rope"))
        : allHoistOptions;
  const primarySpecModelToken = String(
    (specs || []).find((s) => /model/i.test(s.key))?.value || "",
  )
    .trim()
    .toLowerCase();
  const selectedHoist =
    hoistOptions.find((option) => option.id === hoistSheetType) ||
    (primarySpecModelToken
      ? hoistOptions.find((option) => {
          const optModel = String(
            option.specs?.find((r) => /model/i.test(r.key))?.value || "",
          )
            .trim()
            .toLowerCase();
          return (
            optModel === primarySpecModelToken ||
            String(option.id || "")
              .toLowerCase()
              .includes(primarySpecModelToken) ||
            String(option.title || "")
              .toLowerCase()
              .includes(primarySpecModelToken)
          );
        })
      : null) ||
    hoistOptions[0];
  const canIncludeHoistPrice =
    priceMode === "single" &&
    selectedHoist?.rate != null &&
    Number(calcQty) > 0;

  const extractFromEmail = (email) => {
    const raw = String(email || "").trim();
    const match = raw.match(/^([^@\s]+)@([^@\s]+\.[^@\s]+)$/);
    if (!match) return { company: "", contact: "" };
    const local = match[1];
    const domainParts = match[2].toLowerCase().split(".");
    const personalDomains = new Set([
      "gmail",
      "yahoo",
      "outlook",
      "hotmail",
      "icloud",
      "rediffmail",
      "proton",
      "protonmail",
      "live",
      "aol",
      "msn",
    ]);
    const genericPrefixes = new Set([
      "sales",
      "info",
      "purchase",
      "procurement",
      "admin",
      "support",
      "enquiry",
      "inquiry",
      "contact",
      "office",
      "hr",
      "accounts",
    ]);
    const domainBase = domainParts[0] || "";
    const company = personalDomains.has(domainBase)
      ? ""
      : domainBase.replace(/[-_]+/g, " ").toUpperCase();
    const cleanedLocal = local.replace(/\d+/g, "").toLowerCase();
    const contact = genericPrefixes.has(cleanedLocal)
      ? ""
      : local
          .replace(/\d+/g, "")
          .split(/[._-]+/)
          .filter(Boolean)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(" ");
    return { company, contact };
  };

  const isHoistProduct =
    productType.includes("Wire Rope Hoist") ||
    productType.includes("Chain Hoist");
  const isService = productType === "Service";
  const isOtherProduct =
    productType === "Other / Custom Requirement" ||
    /other|spares|custom/i.test(productType);
  const liveEotWorking =
    step === 2 &&
    isEotSelected &&
    Number(calcCap) >= 1 &&
    [calcSpan, calcHol, calcQty].every((value) => Number(value) > 0) &&
    ["Carlstahl", "Malgudi"].includes(calcHoistMake)
      ? computeModalWorkingPreview({ eotMarginPct: calcProfitPct, eotSupply })
      : null;
  const pendingEotWorking =
    priceMode === "single" &&
    (!items.length || items === generatedEotItems.current)
      ? liveEotWorking && {
          ...liveEotWorking,
          lineItems: [...liveEotWorking.lineItems, ...mergedRows],
        }
      : null;

  const costingSheets = additionalTechnicalSheets.filter(
    (sheet) => mergedRef(sheet) && mergedInputs(sheet).type,
  );
  // When the main product has no EOT calculator, the merged EOT crane is the only one to calculate.
  const costingSheet =
    costingSheets.find((sheet) => mergedRef(sheet) === costingRfqRef) ||
    (isEotSelected ? null : costingSheets[0]) ||
    null;
  const mergedCalc = costingSheet && getMergedCalc(costingSheet);
  const mergedCosting = step === 2 && mergedCalc ? computeMergedCosting(mergedCalc) : null;
  const mergedWorking = mergedCosting && {
    rows: eotWorkingRows(mergedCosting.lineItems, { span: mergedCalc.span, hol: mergedCalc.hol, bayLength: mergedCalc.bay }),
    total: mergedCosting.summary.projectCostWithMargin,
    unitPrice: mergedCosting.craneUnitSellingPrice,
    craneWeightTon: mergedCosting.craneWeightTon,
    wheelLoadTon: mergedCosting.wheelLoadTon,
  };
  const priceKey = (rows) => JSON.stringify(rows.map((row) => [row.itemName, row.quantity, row.unitPrice]));
  const mergedPriceOutdated =
    mergedCosting !== null &&
    priceKey(mergedPriceRows(costingSheet, mergedCalc, mergedCosting)) !==
      priceKey(items.filter((item) => isRowOf(item, mergedRef(costingSheet))));

  // Keep user-entered notes separate so reopening a draft never duplicates the generated list.
  const generatedSchedule = isEotSelected && priceMode === "single" &&
    (Boolean(pendingEotWorking) || (hasCalculatedScope && items.length > 0));
  const moduleKey = getModuleKeyForProduct(productType);
  const selectedScopeNames = generatedSchedule
    ? (rateSheets[moduleKey] || DEFAULT_RATE_SHEETS[moduleKey]).rows
        .filter(row => includedComponents[row.id] === true)
        .map(row => row.name)
    : [];
  const scopeDetails = generatedSchedule
    ? "Included components and services — " + (selectedScopeNames.join(", ") || "None selected")
    : "";
  const supplierNotes = generatedSchedule && supplierScope === DEFAULT_SUPPLIER_SCOPE
    ? supplierScope.replace(/3\. Supply, transportation,.*/, "3. Supply as specified in the commercial price schedule.")
    : supplierScope;
  const offerScope = [supplierNotes, scopeDetails].filter(Boolean).join("\n");

  // A mounting chosen in the costing sheet also changes the technical sheet, and with it the photo.
  const applyHoistMounting = (option) => {
    setSpecs((rows) =>
      withHoistMounting(rows, option, hoistOptions.filter(({ title }) => title === option.title)),
    );
    if (hoistOptions.some(({ id }) => id === option.id)) {
      setHoistSheetType(option.id);
      setIncludeHoistPrice(false);
    }
  };

  const addHoistTechnicalSheet = (replacePrimary = false) => {
    if (!selectedHoist) return;
    if (isHoistProduct && replacePrimary) {
      setSpecs(selectedHoist.specs);
      setStatusMessage({
        type: "info",
        text: `✅ Updated Annexure-1 with ${selectedHoist.title}.`,
      });
    } else {
      addTechnicalSheets({
        id: selectedHoist.id,
        label: selectedHoist.label,
        make: selectedHoistMake,
        capacity: hoistCapacity,
        hol: Number(calcHol) || (productType.includes("Wire") ? 6 : 4),
        title: selectedHoist.title,
        kind: "hoist",
        rate: selectedHoist.rate ?? null,
        baseLift: selectedHoist.baseLift ?? 3,
        baseRate: selectedHoist.baseRate ?? selectedHoist.rate ?? null,
        perMtr: selectedHoist.perMtr ?? 0,
        qty: Number(calcQty) > 0 ? Number(calcQty) : 1,
        specs: selectedHoist.specs,
      });
      setStatusMessage({
        type: "info",
        text: `✅ Added technical sheet: ${selectedHoist.title}.`,
      });
    }
    if (includeHoistPrice && canIncludeHoistPrice) {
      const description = selectedHoist.specs
        .filter(({ key }) =>
          [
            "Make",
            "Model No.",
            "Load Capacity (SWL)",
            "Height of Clear Lift",
            "Mounting",
          ].includes(key),
        )
        .map(({ value }) => value)
        .join(" | ");
      setItems((previous) => [
        ...previous,
        {
          itemName: `Supply of ${selectedHoist.title}`,
          description,
          quantity: Number(calcQty),
          unit: "NOS",
          unitPrice: selectedHoist.rate,
        },
      ]);
    }
  };

  const updateTechnicalSheet = (index, update) => {
    setAdditionalTechnicalSheets((sheets) =>
      sheets.map((sheet, i) => (i === index ? update(sheet) : sheet)),
    );
  };

  const jibCostInputs = { ...getJibCostInputs(specs), ...workingModal?.jib };
  const jibCostQuery =
    workingModal && productType === "Jib Crane"
      ? new URLSearchParams(jibCostInputs).toString()
      : "";
  useEffect(() => {
    if (!jibCostQuery) return undefined;
    let active = true;
    setJibCost({ data: null, error: "", loading: true });
    hubFetch(`${hubApi}/jib-cost-estimate?${jibCostQuery}`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok || !body.success) throw new Error(body.error || "The BI Hub could not estimate this price.");
        if (active) setJibCost({ data: body, error: "", loading: false });
      })
      .catch((err) => {
        const error = err instanceof TypeError ? "The BI Hub is not reachable." : err.message;
        if (active) setJibCost({ data: null, error, loading: false });
      });
    return () => {
      active = false;
    };
  }, [jibCostQuery]);

  // Jib details fill the crane row's description in Step 3A and follow the technical
  // sheet until someone edits that box; what the box says is what gets printed.
  const lastJibDetails = useRef("");
  const jibDetailsText =
    productType === "Jib Crane" ? getJibDetailsText(specs) : "";
  useEffect(() => {
    const idx = jibDetailsText ? findJibItemIndex(items) : -1;
    if (idx < 0) return;
    const current = String(items[idx].description || "").trim();
    const isAutoText = !current || current === lastJibDetails.current;
    if (current !== jibDetailsText && isAutoText && !items[idx].descriptionEdited) {
      setItems((rows) =>
        rows.map((row, i) =>
          i === idx ? { ...row, description: jibDetailsText } : row,
        ),
      );
    }
    lastJibDetails.current = jibDetailsText;
  }, [jibDetailsText, items]);

  // Live preview object for Step 4 (always reflects latest edits in Steps 1-3, even after saving a draft)
  const previewData = {
    ...(savedQuoteRecord || {}),
    quoteNumber:
      customQuoteNumber || savedQuoteRecord?.quoteNumber || `${nextSeqNo}`,
    quoteDate: formatDisplayDate(
      quoteMode === "revise"
        ? new Date().toISOString().slice(0, 10)
        : savedQuoteRecord?.quoteDate || new Date().toISOString().slice(0, 10),
    ),
    validityDays,
    leadRef,
    customerName:
      customerName || savedQuoteRecord?.customerName || "Customer Name",
    contactPerson,
    customerLocation,
    customerState,
    customerAddress: customerAddress.trim(),
    customerPhone,
    customerEmail,
    productType,
    subject,
    technicalSpecsJson: serializeTechnicalSheets(),
    items: effectiveItems.map((it) => ({
      ...it,
      lineTotal: (it.quantity || 0) * (it.unitPrice || 0),
    })),
    priceMode,
    areaSections,
    subtotal,
    discountPercent: discountRate,
    discountAmount,
    markupPercent: Number(markupPercent) || 0,
    packingForwarding,
    gstType,
    gstRate,
    gstAmount,
    grandTotal,
    supplierScope: offerScope,
    customerScope,
    commercialTerms,
    createdBy: preparedBy || userSession.name,
  };

  const printCommercialItems = (previewData.items || []).map((item) => {
    const section = (item.itemName || "").match(/^\[([^\]]+)\]\s+(.+)$/s);
    return {
      ...item,
      area: section?.[1],
      printName: section?.[2] ?? item.itemName,
    };
  });

  const previewTechnical = parseTechnicalSheets(previewData.technicalSpecsJson);
  const previewCurrency = previewTechnical.quoteCurrency === "USD" ? "USD" : "INR";
  const previewUsdRate = Number(previewTechnical.usdExchangeRate) > 0 ? Number(previewTechnical.usdExchangeRate) : 85;
  const fmtPreviewMoney = (val) => formatQuoteMoney(val, previewCurrency, previewUsdRate);
  const formatAnnexureDate = (value) => {
    const dateOnly = /^\d{4}-\d{2}-\d{2}/.exec(String(value || ""))?.[0];
    const date = dateOnly ? new Date(dateOnly + "T00:00:00Z") : null;
    return date && !Number.isNaN(date.getTime())
      ? new Intl.DateTimeFormat("en-GB", {
          day: "2-digit",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(date)
      : "";
  };
  const customerKey = (name) =>
    String(name || "")
      .trim()
      .toLowerCase();
  const enquiryReference = String(previewData.leadRef || "")
    .trim()
    .match(/^(?:LEAD-)?(\d+)$/i)?.[1];
  const matchingEnquiries =
    enquiryReference && leadsSource === "live"
      ? leads.filter(
          (lead) =>
            getLeadSr(lead) === enquiryReference &&
            customerKey(lead["Company Name"] || lead["Company"]) ===
              customerKey(previewData.customerName),
        )
      : [];
  const recordedEnquiryDate =
    matchingEnquiries.length === 1 ? matchingEnquiries[0].Date : "";
  const enquiryDate =
    formatAnnexureDate(previewTechnical.rfqDate) ||
    formatAnnexureDate(recordedEnquiryDate);
  const previewTechnicalSheets = [
    {
      title: previewTechnical.primaryTechnicalBay || previewData.productType,
      specs: previewTechnical.specs ?? [],
      image: previewTechnical.primaryTechnicalImage,
      extraImages: previewTechnical.primaryTechnicalExtraImages ?? [],
      technicalTab: previewTechnical.primaryTechnicalTab || "",
      kind: previewTechnical.primaryTechnicalBay ? "technical-bay" : undefined,
    },
    ...previewTechnical.additionalSheets,
  ];
  const resolvedPreviewProduct = resolveSavedProduct(previewData);
  const isHoistPrint =
    resolvedPreviewProduct.includes("Wire Rope Hoist") ||
    resolvedPreviewProduct.includes("Chain Hoist");
  const comparedRequirements = isModularCrane(resolvedPreviewProduct)
    ? [
        previewTechnicalSheets[0],
        ...previewTechnicalSheets
          .slice(1)
          .filter((sheet) => sheet.kind === "modular"),
      ]
    : [];
  const importedTechnicalTabs = new Map();
  if (previewTechnical.primaryTechnicalBay) {
    for (const sheet of previewTechnicalSheets.filter(
      (entry) => entry.kind === "technical-bay",
    )) {
      const title = sheet.technicalTab || previewData.productType;
      if (!importedTechnicalTabs.has(title))
        importedTechnicalTabs.set(title, []);
      importedTechnicalTabs.get(title).push(sheet);
    }
  }
  const servicePreview = previewData.productType === "Service";
  const isOtherPreview =
    previewData.productType === "Other / Custom Requirement" ||
    /other|spares|custom/i.test(previewData.productType || "");
  const skipTechnicalPreview =
    servicePreview || (isOtherPreview && previewTechnical.skipTechnicalSheet === true);
  const printTechnicalSheets = skipTechnicalPreview ? [] : importedTechnicalTabs.size
    ? [
        ...Array.from(importedTechnicalTabs, ([title, requirements]) => ({
          title,
          requirements,
        })),
        ...previewTechnicalSheets.filter(
          (sheet) => sheet.kind !== "technical-bay",
        ),
      ]
    : isHoistPrint
      ? previewTechnicalSheets
      : comparedRequirements.length > 1
        ? [
            {
              title: previewData.productType,
              requirements: comparedRequirements,
            },
            ...previewTechnicalSheets
              .slice(1)
              .filter((sheet) => sheet.kind !== "modular"),
          ]
        : previewTechnicalSheets;

  const renderTechnicalTable = (sheet) => {
    const requirements = sheet.requirements ?? [sheet];
    // Index repeated parameter names separately so user-added rows stay editable and printable.
    const indexed = requirements.map((requirement) => {
      const counts = new Map();
      return new Map(
        requirement.specs.map((spec) => {
          const count = (counts.get(spec.key) || 0) + 1;
          counts.set(spec.key, count);
          return [JSON.stringify([spec.key, count]), spec];
        }),
      );
    });
    const parameters = new Map(indexed.flatMap((rows) => Array.from(rows)));
    const rows = Array.from(parameters).sort(
      ([, a], [, b]) => Number(Boolean(a.group)) - Number(Boolean(b.group)),
    );
    return (
      <table className="print-table print-table-compact">
        <thead>
          <tr className="print-commercial-heading">
            <th scope="col" style={{ width: "38%" }}>
              Parameter
            </th>
            {sheet.requirements ? (
              requirements.map((requirement, index) => (
                <th scope="col" key={index}>
                  {(requirement.kind === "technical-bay" || index > 0) &&
                  requirement.title.trim()
                    ? requirement.title
                    : `Requirement ${index + 1}`}
                </th>
              ))
            ) : (
              <th scope="col">Technical Specification</th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, spec], index) => (
            <React.Fragment key={key}>
              {spec.group && spec.group !== rows[index - 1]?.[1].group && (
                <tr
                  className="technical-scope-row"
                  style={{
                    background: "#e2e8f0",
                    color: "#0f172a",
                    fontWeight: 700,
                  }}
                >
                  <th colSpan={requirements.length + 1} scope="rowgroup">
                    {spec.group}
                  </th>
                </tr>
              )}
              <tr>
                <td style={{ width: "38%", fontWeight: 600 }}>{spec.key}</td>
                {(() => {
                  const values = indexed.map((column) =>
                    technicalValue(column.get(key)?.value),
                  );
                  const cells = sheet.requirements
                    ? mergeTechnicalBayValues(values)
                    : values.map((value) => ({ value, colSpan: 1 }));
                  return cells.map(({ value, colSpan }, column) => (
                    <td key={column} colSpan={colSpan}>
                      {value}
                    </td>
                  ));
                })()}
              </tr>
            </React.Fragment>
          ))}
        </tbody>
      </table>
    );
  };

  const renderCompanyLetterhead = () =>
    letterhead ? (
      <img
        className="print-malgudi-letterhead"
        src={letterhead}
        alt={companyName}
      />
    ) : (
      <strong>{companyName}</strong>
    );

  useLayoutEffect(() => {
    if (step !== 4 || priceMode !== "multi" || !printSheetRef.current) return undefined;
    let active = true;
    const measure = () => {
      if (!active || !printSheetRef.current) return;
      const next = measureBayPages(printSheetRef.current);
      setBayPageSizes((prev) => (prev.join() === next.join() ? prev : next));
    };
    measure();
    document.fonts?.ready.then(measure);
    const pending = [...printSheetRef.current.querySelectorAll(".print-bay-page img")].filter((img) => !img.complete);
    pending.forEach((img) => img.addEventListener("load", measure));
    return () => {
      active = false;
      pending.forEach((img) => img.removeEventListener("load", measure));
    };
  }, [
    step, priceMode, areaSections, customColumns, commercialScreenshotUrl, signatureImageUrl,
    previewData.supplierScope, previewData.customerScope, previewData.discountAmount,
    previewData.packingForwarding, previewData.gstAmount,
    signaturePages, signatureAllPages, salesSignoffPages, salesSignoffAllPages,
  ]);

  const renderCommercialLetterhead = () => (
    <div className="print-letterhead print-letterhead-compact">
      <div className="print-letterhead-brand">{renderCompanyLetterhead()}</div>
      <div className="print-letterhead-addr" style={{ fontSize: "9.5px" }}>
        {compactCompanyContact && <div>{compactCompanyContact}</div>}
        <div>
          REF: <strong>{previewData.quoteNumber}</strong> | Date:{" "}
          {previewData.quoteDate}
        </div>
      </div>
    </div>
  );

  const isKbkOffer = isModularCrane(resolveSavedProduct(previewData));
  const printedSubject = String(previewData.subject ?? "").trim();

  const quotedEotScope =
    isEotSelected &&
    eotSupplyFromItems(
      priceMode === "multi"
        ? areaSections.flatMap((section) =>
            section.rows.map((row) => ({ itemName: row.description })),
          )
        : previewData.items,
    );
  const runwayScopeText =
    quotedEotScope &&
    eotScopeItems
      .filter(({ key }) => quotedEotScope[key])
      .map(({ label }) => label)
      .join(", ");

  const enquirySubject =
    (printedSubject || "")
      .replace(/^offer\b(?:\s+for\b)?[\s:–—-]*/i, "")
      .replace(/\.+$/, "")
      .trim() || previewData.productType;

  useEffect(() => {
    if (!printSheetRef.current) return;
    const nodes = printSheetRef.current.querySelectorAll(".quotation-page-num");
    const total = nodes.length;
    nodes.forEach((node, idx) => {
      node.textContent = `Page ${idx + 1} of ${total}`;
    });
  });

  const renderSignoffSignature = (pageKey) => {
    const active = isSignatureOnPage(pageKey);
    return (
      <>
        {active ? (
          <div style={{ margin: "4px 0 2px" }}>
            <img
              src={signatureImageUrl}
              alt="Authorized Signature"
              className="print-signature-img"
            />
          </div>
        ) : (
          <div style={{ height: "18px" }} />
        )}
        <div className="no-print" style={{ margin: "2px 0 4px" }}>
          <button
            type="button"
            className={`print-signature-toggle-btn ${active ? "active" : ""}`}
            onClick={() => handlePageSignatureClick(pageKey)}
            title={
              active
                ? "Click to remove signature from this page"
                : "Click to insert signature on this page"
            }
          >
            {active ? "✓ Signature Inserted (Remove)" : "✍️ + Insert Signature"}
          </button>
        </div>
      </>
    );
  };

  const renderQuotationFooter = (pageKey = "", { skipInlineSignoff = false } = {}) => {
    const sigActive = !skipInlineSignoff && isSignatureOnPage(pageKey);
    const salesSignoffActive = !skipInlineSignoff && isSalesSignoffOnPage(pageKey);
    return (
      <>
        {!skipInlineSignoff && pageKey && (
          <div className={`print-page-signature-wrap${!sigActive && !salesSignoffActive ? " no-print" : ""}`}>
            {(sigActive || salesSignoffActive) && (
              <div className="print-page-signature-box">
                {sigActive && (
                  <img
                    src={signatureImageUrl}
                    alt="Authorized Signature"
                    className="print-signature-img"
                  />
                )}
                {salesSignoffActive ? (
                  <div className="print-sales-signoff print-sales-signoff-compact">
                    <div className="print-sales-company">{companyName}</div>
                    <div className="print-sales-dept">SALES DEPARTMENT</div>
                    {companyContact && <div>{companyContact}</div>}
                  </div>
                ) : (
                  <span className="print-signature-caption">
                    Authorized Signatory
                  </span>
                )}
              </div>
            )}
            <div className="no-print" style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center", marginLeft: "auto" }}>
              <button
                type="button"
                className={`print-signature-toggle-btn ${sigActive ? "active" : ""}`}
                onClick={() => handlePageSignatureClick(pageKey)}
                title={
                  sigActive
                    ? "Click to remove signature from this page"
                    : "Click to insert signature on this page"
                }
              >
                {sigActive ? "✓ Signature Added (Remove)" : "✍️ + Insert Signature"}
              </button>
              <button
                type="button"
                className={`print-signature-toggle-btn ${salesSignoffActive ? "active" : ""}`}
                onClick={() => handlePageSalesSignoffClick(pageKey)}
                title={
                  salesSignoffActive
                    ? "Click to remove Sales Dept signoff from this page"
                    : "Click to add Sales Dept signoff on this page"
                }
              >
                {salesSignoffActive ? "✓ Sales Signoff (Remove)" : "🏢 + Sales Signoff"}
              </button>
            </div>
          </div>
        )}
        <footer className="quotation-page-footer">
      <div className="quotation-footer-address">
        <span>{companyAddress}</span>
        <span>{companyWebsite}</span>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          width: "100%",
        }}
      >
        <div className="quotation-footer-emails">
          {companyEmails.map((email) => (
            <a key={email} href={"mailto:" + email}>
              {email}
            </a>
          ))}
        </div>
        <span
          className="quotation-page-num"
          style={{
            marginLeft: "auto",
            fontWeight: 700,
            fontSize: "10px",
            color: "#475569",
            whiteSpace: "nowrap",
          }}
        />
      </div>
    </footer>
      </>
    );
  };

  return (
    <div className="quote-module">
      {/* Top Toolbar */}
      <div className="sub-nav no-print">
        <div className="sub-nav-tabs">
          <button
            className={`tab-btn ${subTab === "builder" ? "active" : ""}`}
            onClick={() => setSubTab("builder")}
          >
            🏭 Quotation Wizard
          </button>
          <button
            className={`tab-btn ${subTab === "saved" ? "active" : ""}`}
            onClick={() => setSubTab("saved")}
          >
            📂 Saved Quotations ({savedQuotes.length})
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: "12px" }}
            onClick={startNewQuotation}
          >
            ➕ New Quotation
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: "12px" }}
            onClick={() => {
              setSubTab("builder");
              setQuoteMode("revise");
              setStep(1);
            }}
          >
            🔄 Revise Quotation
          </button>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          {subTab === "builder" && step === 2 && !isOtherProduct && !isService && (
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: "12px", padding: "6px 12px" }}
              onClick={() => setShowRatePanel(!showRatePanel)}
            >
              {showRatePanel
                ? "Hide Costing Data Sheet ▸"
                : "◂ Show Costing Data Sheet"}
            </button>
          )}
          {subTab === "builder" && (
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: "12px", padding: "6px 12px" }}
              disabled={isSaving}
              onClick={handleSaveQuotation}
            >
              {isSaving ? "Saving..." : "💾 Save Draft"}
            </button>
          )}
          <span className="badge-pill">
            {leadsSource === "live"
              ? `🟢 BI Hub Connected (Port ${getHubPort()}${isErpDemoMode() ? " · Demo" : ""})`
              : "🟡 BI Hub Standby Leads"}
          </span>
        </div>
      </div>

      {/* 4-Step ERP Wizard Stepper */}
      {subTab === "builder" && (
        <div className="wizard-stepper no-print" style={isService ? {gridTemplateColumns:"repeat(auto-fit,minmax(min(220px,100%),1fr))"} : undefined}>
          {WIZARD_STEPS.filter(ws => !isService || ws.num !== 2).map((ws, index) => (
            <button
              key={ws.num}
              type="button"
              className={`wizard-step ${step === ws.num ? "active" : ""} ${step > ws.num ? "completed" : ""}`}
              onClick={() => {
                if (ws.num > 1 && !customerName.trim() && !savedQuoteRecord) {
                  setStatusMessage({
                    type: "danger",
                    text: "Please enter a Customer Name in Step 1 first.",
                  });
                  return;
                }
                navigateToStep(ws.num);
              }}
            >
              <div className="step-circle">{step > ws.num ? "✓" : index + 1}</div>
              <div className="step-text">
                <div className="step-title">{ws.title}</div>
                <div className="step-sub">{isService && ws.num === 1 ? "Customer & service" : ws.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {statusMessage.text && (
        <div
          className={`alert-box ${statusMessage.type === "danger" ? "alert-danger" : "alert-info"} no-print`}
        >
          <span>{statusMessage.eotCalculation && liveEotWorking
            ? `Unit crane price ${formatINR(liveEotWorking.summary.craneUnitSellingPrice)} · Est. weight ${liveEotWorking.craneWeightTon} T · Wheel load ${liveEotWorking.wheelLoadTon} T`
            : statusMessage.text}</span>
        </div>
      )}

      {/* ── WIZARD STEP 1: RFQ & CUSTOMER SHEET ── */}
      {subTab === "builder" && step === 1 && (
        <div className="builder-grid">
          <div className="info-card">
            <div className="card-head-row" style={{ marginBottom: "12px" }}>
              <h3 style={{ margin: 0 }}>
                Step 1: RFQ Sheet &amp; Customer Details
              </h3>
              <div className="quote-mode-toggle">
                <button
                  type="button"
                  className={`mode-pill ${quoteMode === "new" ? "active" : ""}`}
                  onClick={() => {
                    setQuoteMode("new");
                    setRevNo(0);
                    setIsQuoteNoEdited(false);
                  }}
                >
                  ✨ New Quotation
                </button>
                <button
                  type="button"
                  className={`mode-pill ${quoteMode === "revise" ? "active" : ""}`}
                  onClick={() => setQuoteMode("revise")}
                >
                  🔄 Revise Quotation
                </button>
              </div>
            </div>

            {quoteMode === "revise" && (
              <div className="revise-picker-box">
                <label className="form-label">
                  Search Existing Quotation to Revise (e.g. 610, GAS PROCESSING,
                  DG EOT)
                </label>
                <input
                  type="search"
                  name="erp_revise_quote_search"
                  autoComplete="new-password"
                  data-lpignore="true"
                  readOnly
                  onFocus={(e) => e.target.removeAttribute("readOnly")}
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
                        <span>
                          {q.customerName} • {q.productType}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      fontSize: "12px",
                      color: "var(--muted-ink)",
                      marginTop: "6px",
                    }}
                  >
                    No saved quotations match "{reviseSearch}". Save a quotation
                    first or create a new one.
                  </div>
                )}
              </div>
            )}

            {lastSharedQuote && (
              <div className="last-shared-bar">
                <div>
                  <span
                    style={{
                      fontSize: "11.5px",
                      fontWeight: 700,
                      color: "#1d4ed8",
                    }}
                  >
                    📌 LAST QUOTATION SHARED:{" "}
                  </span>
                  <strong style={{ fontSize: "12.5px" }}>
                    {lastSharedQuote.quoteNumber}
                  </strong>
                  {lastSharedQuote.customerName && (
                    <span style={{ fontSize: "11.5px", color: "var(--muted-ink)" }}>
                      {" "}
                      ({lastSharedQuote.customerName})
                    </span>
                  )}
                </div>
                {sharedLeadQuotes.length > 0 && (
                  <select
                    className="select-field"
                    style={{
                      maxWidth: "300px",
                      padding: "5px 8px",
                      fontSize: "11.5px",
                    }}
                    value=""
                    onChange={(e) => {
                      const chosen = [...savedQuotes, ...sharedLeadQuotes].find(
                        (q) => q.quoteNumber === e.target.value,
                      );
                      if (chosen) handleSelectReviseQuote(chosen);
                    }}
                  >
                    <option value="">
                      -- Pick Shared Quote Ref ({sharedLeadQuotes.length}) --
                    </option>
                    {sharedLeadQuotes.slice(0, 30).map((sq, idx) => (
                      <option key={idx} value={sq.quoteNumber}>
                        {sq.quoteNumber}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="form-row-2" style={{ marginBottom: "12px" }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  Quotation No. (Auto starts at 610 — Editable)
                </label>
                <div style={{ display: "flex", gap: "6px" }}>
                  <input
                    className="input-field"
                    style={{ fontWeight: 700, color: "#1d4ed8" }}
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
                      style={{ whiteSpace: "nowrap", fontSize: "11.5px" }}
                      onClick={() => setIsQuoteNoEdited(false)}
                      title="Reset to auto-generated number"
                    >
                      ↺ Auto
                    </button>
                  )}
                </div>
                {quoteMode === "new" && missingQuoteSeqs.length > 0 && (
                  <div
                    style={{
                      marginTop: "5px",
                      fontSize: "11.5px",
                      color: "#b45309",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      flexWrap: "wrap",
                    }}
                  >
                    <span>⚠️ Missing Quotation No(s) in between:</span>
                    {missingQuoteSeqs.map((num) => (
                      <button
                        key={num}
                        type="button"
                        className="btn-secondary"
                        style={{
                          fontSize: "11px",
                          padding: "2px 8px",
                          color: "#b45309",
                          borderColor: "#f59e0b",
                        }}
                        onClick={() => {
                          setCustomQuoteNumber(
                            formatMalgudiQuoteNo({
                              seqNo: num,
                              revNo: 0,
                              customerName,
                              productType,
                              capacityTon: calcCap,
                            }),
                          );
                          setIsQuoteNoEdited(true);
                        }}
                      >
                        Use {num}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">RFQ / Lead Reference</label>
                <input
                  className="input-field"
                  value={leadRef}
                  onChange={(e) => { setServiceLeadId(""); setLeadRef(e.target.value); }}
                  placeholder="Lead reference or DIRECT"
                />
                {quoteMode === 'new' && !savedQuoteRecord && (!leadRef.trim() || isDirectQuotation({leadRef})) && (
                  <label className="form-label">
                    <input type="checkbox" checked={isDirectQuotation({leadRef})}
                      onChange={event => {
                        setIsQuoteNoEdited(false);
                        setLeadRef(event.target.checked ? 'DIRECT' : '');
                      }} /> Direct sharing (outside quotation numbering)
                  </label>
                )}
              </div>
            </div>

            {/* Direct SR No. Fetch from Malgudi BI Hub */}
            <div className="sr-fetch-bar">
              <div style={{ flex: 1 }}>
                <label className="form-label">
                  Quick Fetch by RFQ / SR No. (e.g. 2928)
                </label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  <input
                    className="input-field"
                    style={{ flex: "1 1 180px", minWidth: 0 }}
                    value={srSearchInput}
                    onChange={(e) => setSrSearchInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleFetchBySrNo();
                      }
                    }}
                    placeholder="Type SR No. like 2928 or Company Name and press Enter..."
                  />
                  <button
                    type="button"
                    className="submit-btn"
                    style={{
                      width: "auto",
                      padding: "10px 18px",
                      whiteSpace: "nowrap",
                    }}
                    onClick={handleFetchBySrNo}
                  >
                    🔍 Fetch RFQ
                  </button>
                </div>
              </div>
            </div>

            {/* Pending Quotations Queue from BI Hub */}
            {pendingQuotations.length > 0 && (
              <details
                style={{
                  marginBottom: "12px",
                  background: "rgba(245, 158, 11, 0.06)",
                  border: "1px solid rgba(245, 158, 11, 0.35)",
                  borderRadius: "8px",
                  padding: "8px 12px",
                }}
              >
                <summary
                  style={{
                    cursor: "pointer",
                    fontWeight: 700,
                    fontSize: "12.5px",
                    color: "#b45309",
                  }}
                >
                  📋 Pending Quotations ({pendingQuotations.length}) — Click to
                  directly prepare quotation
                </summary>
                <div
                  style={{
                    maxHeight: "220px",
                    overflowY: "auto",
                    marginTop: "8px",
                    display: "grid",
                    gap: "6px",
                  }}
                >
                  {pendingQuotations.map(({ lead, idx }) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                        padding: "6px 8px",
                        background: "var(--bg-card)",
                        border: "1px solid var(--border-color)",
                        borderRadius: "6px",
                        fontSize: "12px",
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <strong>SR #{getLeadSr(lead) || "-"}</strong> —{" "}
                        {lead["Company Name"] || lead["Company"] || "Customer"}
                        <span style={{ color: "var(--muted-ink)", marginLeft: "6px" }}>
                          ({lead["Product Type"] || "Crane"}
                          {lead["Capacity/Specs"]
                            ? ` · ${lead["Capacity/Specs"]}`
                            : ""}
                          )
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{
                          fontSize: "11.5px",
                          padding: "4px 10px",
                          whiteSpace: "nowrap",
                        }}
                        onClick={() => handleSelectLead(String(idx))}
                      >
                        Prepare →
                      </button>
                    </div>
                  ))}
                </div>
              </details>
            )}

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">
                  Or Select Lead from Malgudi BI Hub ({leads.length} loaded)
                </label>
                <select
                  className="select-field"
                  value={selectedLeadIdx}
                  onChange={(e) => handleSelectLead(e.target.value)}
                >
                  <option value="">
                    -- Choose a Lead or Enter Manually --
                  </option>
                  {leads.map((lead, idx) => (
                    <option key={idx} value={idx}>
                      #{getLeadSr(lead) || idx + 1} |{" "}
                      {lead["Company Name"] || lead["Company"]} —{" "}
                      {lead["Product Type"]} ({lead["Location"]})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Equipment / Service Type</label>
                <select
                  className="select-field"
                  value={productType}
                  onChange={(e) => handleProductChange(e.target.value)}
                >
                  {PRODUCT_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(() => {
              const curComp = String(customerName || "")
                .trim()
                .toLowerCase();
              if (!curComp) return null;
              const currentRefs = new Set(
                String(leadRef || "")
                  .split(",")
                  .map((s) => s.trim().toUpperCase())
                  .filter(Boolean),
              );
              const sameCustomerLeads = leads.filter((l) => {
                const name = String(l["Company Name"] || l["Company"] || "")
                  .trim()
                  .toLowerCase();
                const ref = `LEAD-${getLeadSr(l) || ""}`.toUpperCase();
                return name === curComp && !currentRefs.has(ref);
              });
              if (!sameCustomerLeads.length) return null;
              return (
                <div
                  style={{
                    marginBottom: "12px",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid rgba(59,130,246,0.35)",
                    background: "rgba(59,130,246,0.08)",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "var(--link-ink)",
                    }}
                  >
                    🔗 {sameCustomerLeads.length} more inquiry(s) for{" "}
                    {customerName}:
                  </span>
                  <select
                    id="mergeSameCustomerLeadSel"
                    className="select-field"
                    style={{ flex: "1 1 260px", minWidth: "220px" }}
                    defaultValue=""
                  >
                    <option value="">
                      -- Select another inquiry to merge into this quotation --
                    </option>
                    {sameCustomerLeads.map((l, i) => {
                      const sr = getLeadSr(l) || i + 1;
                      return (
                        <option key={`${sr}-${i}`} value={sr}>
                          #{sr} | {l["Product Type"]}{" "}
                          {l["Capacity / Specs"]
                            ? `(${String(l["Capacity / Specs"]).slice(0, 45)})`
                            : ""}
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{
                      borderColor: "rgba(59,130,246,0.55)",
                      color: "var(--link-ink)",
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                    }}
                    onClick={() => {
                      const sel = document.getElementById(
                        "mergeSameCustomerLeadSel",
                      );
                      const sr = sel?.value;
                      if (!sr) return;
                      const target = sameCustomerLeads.find(
                        (l) => String(getLeadSr(l)) === String(sr),
                      );
                      if (target) {
                        mergeAdditionalLeadToQuotation(target);
                        sel.value = "";
                      }
                    }}
                  >
                    + Add Inquiry to Same Quotation
                  </button>
                </div>
              );
            })()}

            <div className="form-row-3">
              <div className="form-group" style={{ position: "relative" }}>
                <label className="form-label">
                  Customer / Company Name * (Auto-suggests Leads &amp; Sales)
                </label>
                <input
                  className="input-field"
                  value={customerName}
                  onFocus={() => setShowCompanyPopup(true)}
                  onBlur={() =>
                    setTimeout(() => setShowCompanyPopup(false), 180)
                  }
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setShowCompanyPopup(true);
                  }}
                  placeholder="Type company name (e.g. ACME, APEX)..."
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
                          if (c.contactPerson)
                            setContactPerson(c.contactPerson);
                          if (c.location) setCustomerLocation(c.location);
                          setCustomerAddress(c.address || "");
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
                          {[c.location, c.state, c.contactPerson, c.phone]
                            .filter(Boolean)
                            .join(" • ")}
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
              <label className="form-label" htmlFor="quote-customer-address">
                Company Address
              </label>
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
                  placeholder="e.g. 90000 00101"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Email</label>
                <input
                  type="email"
                  className="input-field"
                  value={customerEmail}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomerEmail(val);
                    const extracted = extractFromEmail(val);
                    if (extracted.company && !customerName.trim())
                      setCustomerName(extracted.company);
                    if (extracted.contact && !contactPerson.trim())
                      setContactPerson(extracted.contact);
                  }}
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

            {showLinkedRfqModal &&
              (() => {
                const refs = String(leadRef || "")
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                const linkedLeads = refs
                  .map((ref) => {
                    return findLinkedLead(leads, ref, customerName, getLeadSr);
                  })
                  .filter(Boolean);
                return (
                  <div
                    role="dialog"
                    aria-modal="true"
                    style={{
                      position: "fixed",
                      inset: 0,
                      background: "rgba(15, 23, 42, 0.65)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 1100,
                      padding: "16px",
                    }}
                    onClick={() => setShowLinkedRfqModal(false)}
                  >
                    <div
                      className="info-card"
                      style={{
                        width: "100%",
                        maxWidth: "820px",
                        maxHeight: "85vh",
                        overflowY: "auto",
                        margin: 0,
                        padding: "18px",
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div
                        className="card-head-row"
                        style={{ marginBottom: "12px" }}
                      >
                        <h4 style={{ margin: 0 }}>
                          📋 Standard RFQ Sheet
                          {linkedLeads.length > 1
                            ? `s (${linkedLeads.length})`
                            : ""}{" "}
                          — {customerName || "Customer"}
                        </h4>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setShowLinkedRfqModal(false)}
                        >
                          ✕ Close
                        </button>
                      </div>
                      {linkedLeads.length === 0 ? (
                        <div
                          style={{
                            padding: "20px",
                            textAlign: "center",
                            color: "var(--muted-ink)",
                          }}
                        >
                          No matching BI Hub lead details found for {leadRef}.
                        </div>
                      ) : (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "14px",
                          }}
                        >
                          {linkedLeads.map((ld, i) => {
                            const sr = getLeadSr(ld) || i + 1;
                            const det = ld.rfqDetails || {};
                            const equipKey = det.equipType || "";
                            const equipObj =
                              equipKey &&
                              det[equipKey] &&
                              typeof det[equipKey] === "object"
                                ? det[equipKey]
                                : {};
                            return (
                              <div
                                key={`${sr}-${i}`}
                                style={{
                                  border: "1px solid rgba(148,163,184,0.28)",
                                  borderRadius: "10px",
                                  padding: "14px",
                                  background: "rgba(15,23,42,0.18)",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    marginBottom: "8px",
                                    flexWrap: "wrap",
                                    gap: "6px",
                                  }}
                                >
                                  <strong
                                    style={{
                                      fontSize: "14px",
                                      color: "var(--link-ink)",
                                    }}
                                  >
                                    RFQ #{i + 1} · LEAD-{sr} —{" "}
                                    {ld["Product Type"] || "Equipment"}
                                  </strong>
                                  <span
                                    style={{
                                      fontSize: "12px",
                                      color: "var(--muted-ink)",
                                    }}
                                  >
                                    {ld.Date || ""} ·{" "}
                                    {ld["Inquiry Status"] || ""}
                                  </span>
                                </div>
                                <div
                                  style={{
                                    display: "grid",
                                    gridTemplateColumns:
                                      "repeat(auto-fit, minmax(180px, 1fr))",
                                    gap: "8px",
                                    fontSize: "12.5px",
                                    marginBottom: "8px",
                                  }}
                                >
                                  <div>
                                    <span style={{ opacity: 0.7 }}>
                                      Company:
                                    </span>{" "}
                                    <b>
                                      {ld["Company Name"] ||
                                        ld["Company"] ||
                                        "—"}
                                    </b>
                                  </div>
                                  <div>
                                    <span style={{ opacity: 0.7 }}>
                                      Contact:
                                    </span>{" "}
                                    <b>{ld["Contact Person"] || "—"}</b>
                                  </div>
                                  <div>
                                    <span style={{ opacity: 0.7 }}>Phone:</span>{" "}
                                    <b>{ld.Phone || "—"}</b>
                                  </div>
                                  <div>
                                    <span style={{ opacity: 0.7 }}>Email:</span>{" "}
                                    <b>{ld.Email || "—"}</b>
                                  </div>
                                  <div>
                                    <span style={{ opacity: 0.7 }}>
                                      Location:
                                    </span>{" "}
                                    <b>
                                      {ld.Location || "—"}
                                      {ld.State ? `, ${ld.State}` : ""}
                                    </b>
                                  </div>
                                  <div>
                                    <span style={{ opacity: 0.7 }}>Owner:</span>{" "}
                                    <b>{ld["Lead Owner"] || "—"}</b>
                                  </div>
                                </div>
                                <div
                                  style={{
                                    fontSize: "12.5px",
                                    padding: "8px 10px",
                                    borderRadius: "6px",
                                    background: "rgba(148,163,184,0.08)",
                                    marginBottom: "6px",
                                  }}
                                >
                                  <strong>Capacity / Specs:</strong>{" "}
                                  {ld["Capacity / Specs"] || "—"}
                                </div>
                                {Object.keys(equipObj).length > 0 && (
                                  <div
                                    style={{
                                      display: "grid",
                                      gridTemplateColumns:
                                        "repeat(auto-fit, minmax(160px, 1fr))",
                                      gap: "6px",
                                      fontSize: "12px",
                                      padding: "8px 10px",
                                      borderRadius: "6px",
                                      background: "rgba(59,130,246,0.08)",
                                      marginBottom: "6px",
                                    }}
                                  >
                                    {Object.entries(equipObj)
                                      .filter(([, v]) => v !== "" && v != null)
                                      .map(([k, v]) => (
                                        <div key={k}>
                                          <span style={{ opacity: 0.75 }}>
                                            {k}:
                                          </span>{" "}
                                          <b>{String(v)}</b>
                                        </div>
                                      ))}
                                  </div>
                                )}
                                {ld.Remarks && (
                                  <div
                                    style={{
                                      fontSize: "12px",
                                      color: "#cbd5e1",
                                    }}
                                  >
                                    <strong>Remarks:</strong> {ld.Remarks}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            {/* Standard Editable RFQ Technical Parameters (hidden for Other / Custom Requirement) */}
            {isService && <div className="form-group">
              <label className="form-label" htmlFor="serviceFormatSelect">Standard Service Quotation Format</label>
              <select
                id="serviceFormatSelect"
                className="select-field"
                value={serviceFormat}
                onChange={(e) => {
                  const fmtKey = e.target.value;
                  setServiceFormat(fmtKey);
                  const tpl = SERVICE_QUOTATION_FORMATS[fmtKey];
                  if (tpl) {
                    setSubject(tpl.subject);
                    setSupplierScope(tpl.supplierScope);
                    setCustomerScope(tpl.customerScope);
                    setPaymentTerm(tpl.paymentTerm);
                    setDeliveryTerm(tpl.deliveryTerm);
                    setItems(tpl.items.map((it) => ({ ...it })));
                  }
                }}
              >
                {Object.entries(SERVICE_QUOTATION_FORMATS).map(([key, tpl]) => (
                  <option key={key} value={key}>{tpl.label}</option>
                ))}
              </select>
              <label className="form-label" htmlFor="serviceScope" style={{ marginTop: "8px" }}>Scope of service</label>
              <textarea className="input-field" id="serviceScope" rows={3} value={supplierScope}
                placeholder="Describe the work required. Enter labour, travel and parts in Commercials."
                onChange={event=>{
                  const scope=event.target.value;
                  setItems(rows=>rows.map((row,i)=>i===0 && row.description===supplierScope ? {...row,description:scope} : row));
                  setSupplierScope(scope);
                }}/>
              <small>Service quotations skip the technical sheet. Review payment, delivery and warranty terms before sharing.</small>
            </div>}
            {!isOtherProduct && !isService && (
              <div className="rfq-params-box">
                <div
                  className="rfq-params-header"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <strong>
                      📐 RFQ Technical Parameters (Editable — Auto-syncs to Step
                      2)
                    </strong>
                    <div>
                      Use the customer requirements. Leave unspecified values
                      blank or enter 0 for N/A.
                    </div>
                  </div>
                  {(() => {
                    const refs = String(leadRef || "")
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean);
                    if (!refs.length) return null;
                    return (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{
                          borderColor: "rgba(59,130,246,0.55)",
                          color: "var(--link-ink)",
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                        }}
                        onClick={() => setShowLinkedRfqModal(true)}
                      >
                        📋 View Linked RFQ Sheet
                        {refs.length > 1 ? `s (${refs.length})` : ""}
                      </button>
                    );
                  })()}
                </div>
                <div className="form-row-3" style={{ marginBottom: "8px" }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">
                      Capacity / SWL (Tons)
                      {Number(calcCap) > 0
                        ? ` — ${Math.round(Number(calcCap) * 1000)} Kg`
                        : ""}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      className="input-field"
                      value={calcCap}
                      onChange={(e) => {
                        const val =
                          e.target.value === "" ? "" : Number(e.target.value);
                        setCalcCap(val);
                        if (Number(val) > 0) {
                          if (productType.includes("EOT")) {
                            setSubject(
                              `Offer for supply of ${productType.includes("DGEOT") ? "DG" : "SG"} EOT Crane of ${val}T Capacity`,
                            );
                          } else if (!isModularCrane(productType)) {
                            setSubject(
                              `Offer for supply of ${productType} of ${val}T Capacity`,
                            );
                          }
                        }
                        syncProductSpecsAndItems({
                          type: productType,
                          cap: val,
                          span: calcSpan,
                          hol: calcHol,
                          bay: calcBay,
                          qty: calcQty,
                          hoistMake: calcHoistMake,
                        });
                      }}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">
                      Height of Lift — HOL (M)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      className="input-field"
                      value={calcHol}
                      onChange={(e) => {
                        const val =
                          e.target.value === "" ? "" : Number(e.target.value);
                        setCalcHol(val);
                        syncProductSpecsAndItems({
                          type: productType,
                          cap: calcCap,
                          span: calcSpan,
                          hol: val,
                          bay: calcBay,
                          qty: calcQty,
                          hoistMake: calcHoistMake,
                        });
                      }}
                    />
                  </div>
                  {hasRfqSpan && (
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">
                        Span / Arm Length (M)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        className="input-field"
                        value={calcSpan}
                        onChange={(e) => {
                          const val =
                            e.target.value === "" ? "" : Number(e.target.value);
                          setCalcSpan(val);
                          syncProductSpecsAndItems({
                            type: productType,
                            cap: calcCap,
                            span: val,
                            hol: calcHol,
                            bay: calcBay,
                            qty: calcQty,
                            hoistMake: calcHoistMake,
                            flangeWidth: calcFlangeWidth,
                          });
                        }}
                      />
                    </div>
                  )}
                  {isHoistSelected && (
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">
                        Beam Flange Width (mm)
                      </label>
                      <div style={{ display: "flex", gap: "6px" }}>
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
                              flangeWidth: fw,
                            });
                          }}
                          placeholder="e.g. 150 mm or Confirm while PO release"
                        />
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ whiteSpace: "nowrap", fontSize: "11px" }}
                          onClick={() => {
                            const fw = "Confirm while PO release";
                            setCalcFlangeWidth(fw);
                            syncProductSpecsAndItems({
                              type: productType,
                              cap: calcCap,
                              span: calcSpan,
                              hol: calcHol,
                              bay: calcBay,
                              qty: calcQty,
                              hoistMake: calcHoistMake,
                              flangeWidth: fw,
                            });
                          }}
                        >
                          PO Release
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <div
                  className={isHoistSelected ? "form-row-2" : "form-row-3"}
                  style={{ marginBottom: 0 }}
                >
                  {hasRfqBay && (
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">
                        Bay / Travel Length (M)
                      </label>
                      <input
                        type="number"
                        min="0"
                        className="input-field"
                        value={calcBay}
                        onChange={(e) => {
                          const val =
                            e.target.value === "" ? "" : Number(e.target.value);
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
                        const val =
                          e.target.value === "" ? "" : Number(e.target.value);
                        setCalcQty(val);
                        syncProductSpecsAndItems({
                          type: productType,
                          cap: calcCap,
                          span: calcSpan,
                          hol: calcHol,
                          bay: calcBay,
                          qty: val,
                          hoistMake: calcHoistMake,
                          flangeWidth: calcFlangeWidth,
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
                        setTechRefOptions((prev) => ({ ...prev, hoistOption: "" }));
                        syncProductSpecsAndItems({
                          type: productType,
                          cap: calcCap,
                          span: calcSpan,
                          hol: calcHol,
                          bay: calcBay,
                          qty: calcQty,
                          hoistMake: mk,
                          flangeWidth: calcFlangeWidth,
                        });
                      }}
                    >
                      <option value="">Select hoist make</option>
                      {calcHoistMake &&
                        !["Carlstahl", "Malgudi"].includes(calcHoistMake) && (
                          <option value={calcHoistMake}>{calcHoistMake}</option>
                        )}
                      <option value="Carlstahl">Carlstahl Craftsman</option>
                      <option value="Malgudi">Malgudi Heavy Duty</option>
                    </select>
                  </div>
                </div>

                {renderMainRfqDifferences()}

                {additionalTechnicalSheets.length > 0 && (
                  <div
                    style={{
                      marginTop: "12px",
                      paddingTop: "10px",
                      borderTop: "1px dashed rgba(148,163,184,0.35)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "var(--link-ink)",
                      }}
                    >
                      📑{" "}
                      {[
                        mergedRefs.length && `Additional RFQs (${mergedRefs.length})`,
                        additionalTechnicalSheets.length > mergedRefs.length &&
                          `Technical Sheets (${additionalTechnicalSheets.length - mergedRefs.length})`,
                      ]
                        .filter(Boolean)
                        .join(" and ")}{" "}
                      — Editable
                    </div>
                    {additionalTechnicalSheets.map((sheet, sIdx) => {
                      const sheetRef = mergedRef(sheet);
                      const rfqNumber =
                        additionalTechnicalSheets.slice(0, sIdx + 1).filter(mergedRef).length + 1;
                      const isMergedEot = Boolean(sheetRef) && Boolean(mergedInputs(sheet).type);
                      const calc = isMergedEot ? getMergedCalc(sheet) : null;
                      const calcField = (key, label) => (
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">{label}</label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            className="input-field"
                            aria-label={`${sheetRef} ${label}`}
                            value={calc[key]}
                            onChange={(e) =>
                              updateMergedRfq(sheetRef, {
                                [key]: e.target.value === "" ? "" : Number(e.target.value),
                              })
                            }
                          />
                        </div>
                      );
                      const getSpecVal = (regex) =>
                        (sheet.specs || []).find((r) => regex.test(r.key))
                          ?.value || "";
                      const setSpecVal = (regex, fallbackKey, newVal) => {
                        updateTechnicalSheet(sIdx, (cur) => {
                          const list = Array.isArray(cur.specs)
                            ? [...cur.specs]
                            : [];
                          const hit = list.findIndex((r) => regex.test(r.key));
                          if (hit >= 0)
                            list[hit] = { ...list[hit], value: newVal };
                          else list.push({ key: fallbackKey, value: newVal });
                          return { ...cur, specs: list };
                        });
                      };
                      return (
                        <div
                          key={sheet.editorId || sIdx}
                          style={{
                            padding: "10px",
                            borderRadius: "8px",
                            border: "1px solid rgba(59,130,246,0.3)",
                            background: "rgba(59,130,246,0.06)",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: "8px",
                              gap: "8px",
                            }}
                          >
                            <strong style={{ fontSize: "12.5px" }}>
                              {sheetRef ? `RFQ #${rfqNumber}` : "Technical sheet"}: {sheet.title}
                            </strong>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{
                                fontSize: "11px",
                                padding: "3px 8px",
                                color: "var(--negative-ink)",
                                borderColor: "rgba(239,68,68,0.4)",
                              }}
                              onClick={() =>
                                setAdditionalTechnicalSheets((prev) =>
                                  prev.filter((_, i) => i !== sIdx),
                                )
                              }
                            >
                              🗑️ Remove
                            </button>
                          </div>
                          <div
                            className="form-row-3"
                            style={{ marginBottom: 0 }}
                          >
                            <div
                              className="form-group"
                              style={{ marginBottom: 0 }}
                            >
                              <label className="form-label">
                                Requirement / Title
                              </label>
                              <input
                                className="input-field"
                                value={sheet.title || ""}
                                onChange={(e) =>
                                  updateTechnicalSheet(sIdx, (cur) => ({
                                    ...cur,
                                    rfqRef: mergedRef(cur),
                                    title: e.target.value,
                                  }))
                                }
                              />
                            </div>
                            {calc ? (
                              <>
                                {calcField("cap", "Capacity / SWL (Tons)")}
                                {calcField("hol", "Height of Lift — HOL (M)")}
                                {calcField("span", "Span (M)")}
                                {calcField("bay", "Bay / Travel Length (M)")}
                                {calcField("qty", "Quantity (Nos)")}
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                  <label className="form-label">Hoist Make</label>
                                  <select
                                    className="select-field"
                                    aria-label={`${sheetRef} Hoist Make`}
                                    value={calc.hoistMake}
                                    onChange={(e) => updateMergedRfq(sheetRef, { hoistMake: e.target.value })}
                                  >
                                    <option value="">Select hoist make</option>
                                    <option value="Carlstahl">Carlstahl Craftsman</option>
                                    <option value="Malgudi">Malgudi Heavy Duty</option>
                                  </select>
                                </div>
                              </>
                            ) : (
                              <>
                            <div
                              className="form-group"
                              style={{ marginBottom: 0 }}
                            >
                              <label className="form-label">
                                Capacity / SWL
                              </label>
                              <input
                                className="input-field"
                                value={getSpecVal(/capacity|swl/i)}
                                placeholder="e.g. 500 kg / 1 T"
                                onChange={(e) =>
                                  setSpecVal(
                                    /capacity|swl/i,
                                    "Load Capacity (SWL)",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <div
                              className="form-group"
                              style={{ marginBottom: 0 }}
                            >
                              <label className="form-label">
                                Height of Lift (HOL)
                              </label>
                              <input
                                className="input-field"
                                value={getSpecVal(/height of.*lift|hol/i)}
                                placeholder="e.g. 6 m"
                                onChange={(e) =>
                                  setSpecVal(
                                    /height of.*lift|hol/i,
                                    "Height of Clear Lift",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <div
                              className="form-group"
                              style={{ marginBottom: 0 }}
                            >
                              <label className="form-label">
                                Quantity (Nos)
                              </label>
                              <input
                                type="number"
                                min="1"
                                className="input-field"
                                value={sheet.qty ?? 1}
                                onChange={(e) =>
                                  updateTechnicalSheet(sIdx, (cur) => ({
                                    ...cur,
                                    qty: Number(e.target.value || 1),
                                  }))
                                }
                              />
                            </div>
                            <div
                              className="form-group"
                              style={{ marginBottom: 0 }}
                            >
                              <label className="form-label">Make / Brand</label>
                              <input
                                className="input-field"
                                value={getSpecVal(/^(hoist )?make$/i)}
                                placeholder="e.g. Carl Stahl Craftsman"
                                onChange={(e) =>
                                  setSpecVal(/^(hoist )?make$/i, "Make", e.target.value)
                                }
                              />
                            </div>
                              </>
                            )}
                          </div>
                          {calc && renderMergedRfqDifferences(sheet)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div
              className="form-group"
              style={{ marginBottom: 0, marginTop: "12px" }}
            >
              <label className="form-label">Quotation Subject Line</label>
              <input
                className="input-field"
                value={subject}
                onChange={(e) => {
                  const nextSubj = e.target.value;
                  setSubject(nextSubj);
                  const capMatch = nextSubj.match(
                    /(\d+(?:\.\d+)?)\s*(T|MT|TONS?|KG)\b/i,
                  );
                  if (capMatch) {
                    const num = Number(capMatch[1]);
                    const unit = capMatch[2].toUpperCase();
                    const tons = unit === "KG" ? num / 1000 : num;
                    if (tons > 0 && tons !== Number(calcCap)) {
                      setCalcCap(tons);
                      syncProductSpecsAndItems({
                        type: productType,
                        cap: tons,
                        span: calcSpan,
                        hol: calcHol,
                        bay: calcBay,
                        qty: calcQty,
                        hoistMake: calcHoistMake,
                      });
                    }
                  }
                }}
              />
            </div>

            <div className="wizard-nav-footer">
              <button
                type="button"
                className="btn-secondary"
                disabled={isSaving}
                onClick={handleSaveQuotation}
              >
                {isSaving ? "Saving..." : "💾 Save Draft"}
              </button>
              <button
                type="button"
                className="submit-btn"
                style={{ width: "auto", padding: "11px 24px" }}
                onClick={goNextStep}
              >
                {isService ? "Next: Commercials & terms →" : "Next: Technical Specs & Costing →"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── WIZARD STEP 2: TECHNICAL SPECS & COSTING (WITH RIGHT-SIDE ADMIN DATA SHEET) ── */}
      {subTab === "builder" && step === 2 && !isService && (
        <div className={showRatePanel && !isOtherProduct ? "builder-with-sidebar" : ""}>
          <div className="builder-grid">
            {isOtherProduct && <div className="info-card">
              <strong>Custom requirement (Others)</strong>
              <p style={{ margin: "4px 0 10px" }}>Enter or import the specifications below, or skip the technical sheet if this quote only needs a Commercial Price Schedule in Step 3.</p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", cursor: "pointer", fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={skipTechnicalSheet}
                    onChange={(event) => setSkipTechnicalSheet(event.target.checked)}
                  />
                  Skip Technical Sheet (ANNEXURE-1) in Quotation PDF
                </label>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setSkipTechnicalSheet(true);
                    navigateToStep(3);
                  }}
                >
                  Skip Technical Sheet &amp; Go to Price Schedule →
                </button>
              </div>
            </div>}
            {costingSheets.length > 0 && isEotSelected && (
              <div className="info-card" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 12px" }}>
                <strong style={{ fontSize: "13px" }}>Calculate price for:</strong>
                <div className="quote-mode-toggle" role="group" aria-label="RFQ to calculate" style={{ flexWrap: "wrap" }}>
                  {[
                    { ref: "", label: `RFQ #1 · ${[linkedRefs[0], `${productType.includes("DGEOT") ? "DG" : "SG"} EOT`, calcCap && `${calcCap}T`].filter(Boolean).join(" · ")}` },
                    ...costingSheets.map((sheet) => {
                      const calc = getMergedCalc(sheet);
                      const ref = mergedRef(sheet);
                      return {
                        ref,
                        label: `RFQ #${mergedRefs.indexOf(ref) + 2} · ${[ref, `${calc.type.includes("DGEOT") ? "DG" : "SG"} EOT`, calc.cap && `${calc.cap}T`].filter(Boolean).join(" · ")}`,
                      };
                    }),
                  ].map(({ ref, label }) => {
                    const active = ref === (costingSheet ? mergedRef(costingSheet) : "");
                    return (
                      <button key={ref || "main"} type="button" aria-pressed={active}
                        className={`mode-pill ${active ? "active" : ""}`} onClick={() => setCostingRfqRef(ref)}>
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {isEotSelected && !costingSheet && renderMainRfqDifferences()}
            {costingSheet && renderMergedRfqDifferences(costingSheet)}
            {costingSheet && (
              <MergedRfqCosting
                key={mergedRef(costingSheet)}
                rfqRef={mergedRef(costingSheet)}
                calc={mergedCalc}
                working={mergedWorking}
                isMultiBay={priceMode !== "single"}
                priceOutdated={mergedPriceOutdated}
                sharedRunway={isEotSelected && (eotSupply.includeRail || eotSupply.includeBusbar)}
                onChange={(patch) => updateMergedRfq(mergedRef(costingSheet), patch)}
                onCalculate={() => calculateMergedRfq(costingSheet)}
              />
            )}

            {isEotSelected && (
              <div className="info-card calc-card" style={costingSheet ? { display: "none" } : undefined}>
                <div className="card-head-row">
                  <h3 style={{ margin: 0 }}>
                    <button
                      type="button"
                      aria-expanded={showEotCostingDetails}
                      onClick={() =>
                        setShowEotCostingDetails((visible) => !visible)
                      }
                      style={{
                        background: "none",
                        border: 0,
                        padding: 0,
                        color: "inherit",
                        font: "inherit",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      Step 2A: Engineering Costing Engine (
                      {productType.includes("DGEOT") ? "DGEOT" : "SGEOT"}){" "}
                      {showEotCostingDetails ? "▾" : "▸"}
                    </button>
                  </h3>
                  <button
                    type="button"
                    className="submit-btn"
                    style={{
                      width: "auto",
                      padding: "9px 18px",
                      fontSize: "13px",
                    }}
                    onClick={handleRunCostingCalculator}
                  >
                    ⚡ Calculate Price
                  </button>
                </div>

                <div hidden={!showEotCostingDetails}>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">Capacity (MT)</label>
                      <select
                        className="select-field"
                        value={calcCap}
                        onChange={(e) => updateRfqValue("cap", e.target.value)}
                      >
                        <option value="">Select capacity</option>
                        {[
                          ...new Set([
                            1,
                            2,
                            3,
                            5,
                            7.5,
                            10,
                            15,
                            ...(Number(calcCap) > 0 ? [Number(calcCap)] : []),
                          ]),
                        ].map((c) => (
                          <option key={c} value={c}>
                            {c} MT
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Span (Meters)</label>
                      <input
                        type="number"
                        className="input-field"
                        value={calcSpan}
                        onChange={(e) => updateRfqValue("span", e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">
                        Height of Lift — HOL (Meters)
                      </label>
                      <input
                        type="number"
                        className="input-field"
                        value={calcHol}
                        onChange={(e) => updateRfqValue("hol", e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">
                        Bay / Runway Length (Meters)
                      </label>
                      <input
                        type="number"
                        className="input-field"
                        value={calcBay}
                        onChange={(e) => updateRfqValue("bay", e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">
                        Hoist &amp; Wheel Block Make
                      </label>
                      <select
                        className="select-field"
                        value={calcHoistMake}
                        onChange={(e) =>
                          updateRfqValue("hoistMake", e.target.value, false)
                        }
                      >
                        <option value="">Select hoist make</option>
                        <option value="Carlstahl">
                          Carl Stahl Craftsman (German)
                        </option>
                        <option value="Malgudi">
                          Malgudi Make (UMH-H-ICB)
                        </option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">
                        No. of Cranes &amp; Profit %
                      </label>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "8px",
                        }}
                      >
                        <input
                          type="number"
                          className="input-field"
                          value={calcQty}
                          min="1"
                          onChange={(e) =>
                            updateRfqValue("qty", e.target.value)
                          }
                        />
                        <input
                          type="number"
                          className="input-field"
                          aria-label="Crane profit margin (%)"
                          value={calcProfitPct}
                          onChange={(e) => setCalcProfitPct(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">
                        Gantry Girder Section
                      </label>
                      <select
                        className="select-field"
                        value={calcGantry}
                        onChange={(e) => {
                          const nextIsmb = e.target.value;
                          setCalcGantry(nextIsmb);
                          setItems((prev) =>
                            prev.map((it) => {
                              if (/gantry\s+girder\s*\(/i.test(it.itemName || "")) {
                                const updatedName = it.itemName.replace(/\(ISMB\s*\d+\)/i, `(${nextIsmb})`);
                                return {
                                  ...it,
                                  itemName: updatedName,
                                  unitPrice: GANTRY_ISMB_RATES[nextIsmb] || it.unitPrice,
                                };
                              }
                              return it;
                            }),
                          );
                          setSpecs((prev) =>
                            prev.map((s) =>
                              /gantry\s*girder/i.test(s.key || "") && /ISMB/i.test(s.value || "")
                                ? { ...s, value: s.value.replace(/ISMB\s*\d+/i, nextIsmb) }
                                : s,
                            ),
                          );
                        }}
                      >
                        {Object.keys(GANTRY_ISMB_RATES).map((g) => (
                          <option key={g} value={g}>
                            {g} (₹{GANTRY_ISMB_RATES[g]}/m)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Runway Rail</label>
                      <select
                        className="select-field"
                        value={calcRail}
                        disabled={!eotSupply.includeRail}
                        onChange={(e) => setCalcRail(e.target.value)}
                      >
                        {Object.keys(RAIL_RATES).map((r) => (
                          <option key={r} value={r}>
                            {r} (₹{RAIL_RATES[r]}/m)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">DSL Bus Bar</label>
                      <select
                        className="select-field"
                        value={calcBusbar}
                        disabled={!eotSupply.includeBusbar}
                        onChange={(e) => setCalcBusbar(e.target.value)}
                      >
                        {Object.keys(BUSBAR_RATES).map((b) => (
                          <option key={b} value={b}>
                            {b} (₹{BUSBAR_RATES[b]}/m)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="calc-checks">
                    <label>
                      <input
                        type="checkbox"
                        checked={eotSupply.includeRail}
                        onChange={(e) =>
                          setEotSupply({
                            ...eotSupply,
                            includeRail: e.target.checked,
                          })
                        }
                      />{" "}
                      Include Runway Rail
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={eotSupply.includeBusbar}
                        onChange={(e) =>
                          setEotSupply({
                            ...eotSupply,
                            includeBusbar: e.target.checked,
                          })
                        }
                      />{" "}
                      Include DSL Bus Bar
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={calcIncludeGantry}
                        onChange={(e) => setCalcIncludeGantry(e.target.checked)}
                      />{" "}
                      Include Gantry Girder
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={calcLoadCell}
                        onChange={(e) => setCalcLoadCell(e.target.checked)}
                      />{" "}
                      Load Cell
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={calcRrc}
                        onChange={(e) => setCalcRrc(e.target.checked)}
                      />{" "}
                      Radio Remote
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={calcAntiCollision}
                        onChange={(e) => setCalcAntiCollision(e.target.checked)}
                      />{" "}
                      Anti-Collision
                    </label>
                  </div>

                  {liveEotWorking && (
                    <div>
                    <div className="eot-live-scope" aria-live="polite">
                      <span>{selectedPanel === "none" ? "VFD panel excluded" :
                        `1 × ${selectedPanel === "vfdPanelSg" ? "Standard" : "Heavy"} VFD panel per crane · ${formatINR(liveEotWorking.summary.vfdPanelCost)} before margin`}</span>
                      <strong>Basic total {formatINR(liveEotWorking.total)}</strong>
                    </div>
                    {!pendingEotWorking && <p className="scope-hint">
                      {priceMode === "multi" ? "Estimate only. Review each bay in Step 3." :
                        "Manual prices retained. Use Calculate Price to replace the commercial rows with this estimate."}
                    </p>}
                    <WorkingCostTable
                      title="EOT Working Cost"
                      rows={liveEotWorking.rows}
                      total={liveEotWorking.total}
                    />
                    </div>
                  )}

                  {matchingReferences.length > 0 && (
                    <div className="ref-matches-box">
                      <div className="ref-matches-title">
                        📚 Matching Earlier Quotations (for {calcCap}T |{" "}
                        {calcSpan}m Span | {calcHol}m HOL)
                      </div>
                      <div className="ref-matches-grid">
                        {matchingReferences.map((m, idx) => (
                          <div
                            key={idx}
                            className={`ref-match-card ${m.isExact ? "exact" : ""}`}
                          >
                            <div className="ref-match-top">
                              <span
                                className={`match-badge ${m.isExact ? "exact" : ""}`}
                              >
                                {m.isExact
                                  ? `🎯 ${m.matchScore}% Exact`
                                  : `📊 ${m.matchScore}% Match`}
                              </span>
                              <span className="ref-source">{m.source}</span>
                            </div>
                            <div className="ref-customer">{m.customer}</div>
                            <div className="ref-meta">
                              {m.refNo} • {m.capacity}T | {m.span}m | {m.hol}m
                              HOL
                            </div>
                            <div className="ref-bottom">
                              <strong
                                style={{ color: "#10b981", fontSize: "13.5px" }}
                              >
                                {formatINR(m.craneUnitPrice)}
                              </strong>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{
                                  fontSize: "11.5px",
                                  padding: "5px 9px",
                                }}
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
              </div>
            )}

            {isTechRefSupportedProduct(productType) && (() => {
              const liveTechRef = buildTechRefResult();
              if (!liveTechRef) return null;
              const applyTechRefPatch = (patch) => {
                const nextOpts = { ...techRefOptions, ...patch };
                setTechRefOptions(nextOpts);
                let nextHoistMake = calcHoistMake;
                if (patch.hoistOption !== undefined) {
                  if (/^(MAL-|CUSTOM)/.test(patch.hoistOption)) {
                    nextHoistMake = "Malgudi";
                    setCalcHoistMake("Malgudi");
                  } else if (/^CS-/.test(patch.hoistOption)) {
                    nextHoistMake = "Carlstahl";
                    setCalcHoistMake("Carlstahl");
                  }
                }
                const updated = buildTechRefResult({
                  hoistMake: nextHoistMake,
                  options: nextOpts,
                });
                if (updated) {
                  const finalSpecs = isEotSelected
                    ? specsWithEotScope(
                        updated.specs,
                        pendingEotWorking?.lineItems || items,
                      )
                    : updated.specs;
                  setSpecs(finalSpecs.map((s) => ({ ...s })));
                }
              };
              const isJib = productType === "Jib Crane";
              const isLcs = isModularCrane(productType);
              const isDgeot = productType === "Double Girder EOT (DGEOT)";
              const hoistChoices = isDgeot
                ? [
                    { value: "", label: "Auto (by capacity)" },
                    { value: "CS-CRAB", label: "CS-CRAB (Carl Stahl CLHD)" },
                    { value: "MAL-CRAB", label: "MAL-CRAB (Malgudi UMH-T)" },
                    { value: "CUSTOM", label: "CUSTOM (Malgudi 20–50T Crab)" },
                  ]
                : [
                    { value: "", label: "Auto (by capacity)" },
                    { value: "CS-ROPE", label: "CS-ROPE (Carl Stahl CLH Wire Rope)" },
                    { value: "CS-CHAIN", label: "CS-CHAIN (Carl Stahl E-Series Chain)" },
                    { value: "MAL-SG", label: "MAL-SG (Malgudi UMH-H Wire Rope)" },
                  ];
              const badgeColor =
                liveTechRef.overall.level === "CONFLICT"
                  ? { bg: "#fee2e2", fg: "#b91c1c", border: "#fca5a5" }
                  : liveTechRef.overall.level === "VERIFY"
                    ? { bg: "#fef3c7", fg: "#b45309", border: "#fcd34d" }
                    : { bg: "#dcfce7", fg: "#15803d", border: "#86efac" };

              return (
                <div className="info-card" style={{ borderColor: "#93c5fd" }}>
                  <div className="card-head-row" style={{ flexWrap: "wrap", gap: "8px" }}>
                    <h3 style={{ margin: 0 }}>
                      <button
                        type="button"
                        onClick={() => setShowTechRefPanel((v) => !v)}
                        style={{
                          background: "none",
                          border: 0,
                          padding: 0,
                          color: "inherit",
                          font: "inherit",
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        📐 Technical Sheet Reference ({productType}) {showTechRefPanel ? "▾" : "▸"}
                      </button>
                    </h3>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: "999px",
                          fontSize: "11.5px",
                          fontWeight: 700,
                          background: badgeColor.bg,
                          color: badgeColor.fg,
                          border: `1px solid ${badgeColor.border}`,
                        }}
                      >
                        Design Checks: {liveTechRef.overall.label}
                      </span>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ fontSize: "12px", padding: "5px 10px" }}
                        onClick={() => {
                          const finalSpecs = isEotSelected
                            ? specsWithEotScope(
                                liveTechRef.specs,
                                pendingEotWorking?.lineItems || items,
                              )
                            : liveTechRef.specs;
                          setSpecs(finalSpecs.map((s) => ({ ...s })));
                          setStatusMessage({
                            type: "info",
                            text: `✅ Applied ${productType} Technical Reference specs & checks.`,
                          });
                        }}
                      >
                        ⚡ Re-Apply Reference Specs
                      </button>
                    </div>
                  </div>

                  {showTechRefPanel && (
                    <div style={{ marginTop: "10px", display: "grid", gap: "10px" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "8px" }}>
                        {!isLcs && (
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Hoist Option (HOIST_DB)</label>
                            <select
                              className="input-field"
                              value={techRefOptions.hoistOption}
                              onChange={(e) => applyTechRefPatch({ hoistOption: e.target.value })}
                            >
                              {hoistChoices.map((c) => (
                                <option key={c.value} value={c.value}>{c.label}</option>
                              ))}
                            </select>
                          </div>
                        )}
                        {!isLcs && (
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Duty Class (IS 3177)</label>
                            <select
                              className="input-field"
                              value={techRefOptions.dutyClass}
                              onChange={(e) => applyTechRefPatch({ dutyClass: e.target.value })}
                            >
                              {["M3", "M4", "M5", "M6", "M7", "M8"].map((m) => (
                                <option key={m} value={m}>{m}</option>
                              ))}
                            </select>
                          </div>
                        )}
                        {isJib && (
                          <>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label">Mounting</label>
                              <select
                                className="input-field"
                                value={techRefOptions.mounting}
                                onChange={(e) => applyTechRefPatch({ mounting: e.target.value })}
                              >
                                <option value="Pillar">Pillar</option>
                                <option value="Wall">Wall</option>
                              </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label">Cross Travel</label>
                              <select
                                className="input-field"
                                value={techRefOptions.crossTravel}
                                onChange={(e) => applyTechRefPatch({ crossTravel: e.target.value })}
                              >
                                <option value="Manual">Manual</option>
                                <option value="Motorized">Motorized</option>
                              </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label">Slewing</label>
                              <select
                                className="input-field"
                                value={techRefOptions.slewing}
                                onChange={(e) => applyTechRefPatch({ slewing: e.target.value })}
                              >
                                <option value="Manual">Manual</option>
                                <option value="Power">Power (Motorized)</option>
                              </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label">Rotation (deg)</label>
                              <input
                                type="number"
                                className="input-field"
                                value={techRefOptions.rotationDeg}
                                onChange={(e) => applyTechRefPatch({ rotationDeg: Number(e.target.value) || 270 })}
                              />
                            </div>
                          </>
                        )}
                        {isLcs && (
                          <>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label">No. of Bridges (CT)</label>
                              <input
                                type="number"
                                min={1}
                                className="input-field"
                                value={techRefOptions.bridges}
                                onChange={(e) => applyTechRefPatch({ bridges: Math.max(1, Number(e.target.value) || 1) })}
                              />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label">Hoists per Bridge (Total: {(techRefOptions.bridges || 1) * (techRefOptions.hoistsPerBridge || 1)})</label>
                              <input
                                type="number"
                                min={1}
                                className="input-field"
                                value={techRefOptions.hoistsPerBridge}
                                onChange={(e) => applyTechRefPatch({ hoistsPerBridge: Math.max(1, Number(e.target.value) || 1) })}
                              />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label">Girder Type</label>
                              <select
                                className="input-field"
                                value={techRefOptions.girderOverride}
                                onChange={(e) => applyTechRefPatch({ girderOverride: e.target.value })}
                              >
                                <option value="">Auto (by SWL)</option>
                                <option value="SG">Single Girder (SG)</option>
                                <option value="DG">Double Girder (DG)</option>
                              </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label">Motorised LT</label>
                              <select
                                className="input-field"
                                value={techRefOptions.motorisedLt}
                                onChange={(e) => applyTechRefPatch({ motorisedLt: e.target.value })}
                              >
                                <option value="No">No (Manual push)</option>
                                <option value="Yes">Yes (Motorised friction)</option>
                              </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label">Headroom</label>
                              <select
                                className="input-field"
                                value={techRefOptions.headroomType}
                                onChange={(e) => applyTechRefPatch({ headroomType: e.target.value })}
                              >
                                <option value="Normal headroom">Normal headroom</option>
                                <option value="Low headroom">Low headroom</option>
                              </select>
                            </div>
                          </>
                        )}
                      </div>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {liveTechRef.checks.map((chk) => {
                          const c =
                            chk.status === "CONFLICT"
                              ? { bg: "#fef2f2", fg: "#b91c1c", bd: "#fecaca" }
                              : chk.status === "VERIFY"
                                ? { bg: "#fffbeb", fg: "#b45309", bd: "#fde68a" }
                                : { bg: "#f0fdf4", fg: "#166534", bd: "#bbf7d0" };
                          return (
                            <span
                              key={chk.label}
                              title={chk.detail}
                              style={{
                                fontSize: "11px",
                                padding: "3px 8px",
                                borderRadius: "6px",
                                background: c.bg,
                                color: c.fg,
                                border: `1px solid ${c.bd}`,
                              }}
                            >
                              <strong>{chk.status}:</strong> {chk.label}
                              {chk.detail && chk.detail !== "OK" ? ` (${chk.detail})` : ""}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="info-card" style={isOtherProduct && skipTechnicalSheet ? { display: "none" } : undefined}>
              <div
                className="card-head-row"
                style={{ flexWrap: "wrap", gap: "8px" }}
              >
                <h3>
                  Step 2B: ANNEXURE-1 Technical Specifications (
                  {primaryTechnicalBay || productType})
                </h3>
                {shareModalError && (
                  <div
                    role="alert"
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      background: "rgba(239, 68, 68, 0.12)",
                      border: "1px solid rgba(239, 68, 68, 0.45)",
                      color: "#ef4444",
                      fontSize: "12.5px",
                      fontWeight: 600,
                    }}
                  >
                    ⚠️ {shareModalError}
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  {isTechRefSupportedProduct(productType) && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{
                        fontSize: "12px",
                        background: "rgba(37, 99, 235, 0.1)",
                        borderColor: "#3b82f6",
                        color: "#1d4ed8",
                        fontWeight: 600,
                      }}
                      onClick={refreshTechnicalSheetFromTable}
                      title="Read any changes made in the technical sheet above/below and recalculate all reference specs & design checks"
                    >
                      🔄 Refresh Technical Sheet
                    </button>
                  )}
                  <label
                    className="btn-secondary"
                    style={{
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    📊 Upload Technical Excel
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        handleTechnicalExcelUpload(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleTechnicalPasteClick}
                    onPaste={handleTechnicalExcelPaste}
                    className="btn-secondary"
                    style={{ fontSize: "12px" }}
                    title="Copy rows from Excel and click here to extract into the technical table"
                  >
                    📋 Paste Excel
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => addSpecRow(0)}
                    title="Insert new parameter row at top"
                  >
                    + Top Row
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => addSpecRow(specs.length)}
                  >
                    + Add Parameter
                  </button>
                </div>
              </div>
              {pastTechReferences.length > 0 && (
                <div
                  className="ref-matches-box"
                  style={{ marginBottom: "12px" }}
                >
                  <div className="ref-matches-title">
                    📚 Past Shared Quotations — Similar Technical Sheets (
                    {productType})
                  </div>
                  <div className="ref-matches-grid">
                    {pastTechReferences.map((entry, idx) => (
                      <div
                        key={entry.quote.id || idx}
                        className={`ref-match-card ${entry.score >= 85 ? "exact" : ""}`}
                      >
                        <div className="ref-match-top">
                          <span
                            className={`match-badge ${entry.score >= 85 ? "exact" : ""}`}
                          >
                            {entry.score >= 85
                              ? `🎯 ${entry.score}% Match`
                              : `✅ Shared`}
                          </span>
                          <span className="ref-source">
                            {entry.quote.quoteNumber || "Shared"}
                          </span>
                        </div>
                        <div className="ref-customer">
                          {entry.quote.customerName || "Customer"}
                        </div>
                        <div className="ref-meta">
                          {[
                            entry.qCap
                              ? entry.qCap < 1
                                ? `${Math.round(entry.qCap * 1000)} kg`
                                : `${entry.qCap}T`
                              : "",
                            entry.qSpan ? `${entry.qSpan}m Span` : "",
                            entry.qHol ? `${entry.qHol}m HOL` : "",
                          ]
                            .filter(Boolean)
                            .join(" | ") || productType}
                        </div>
                        <div className="ref-bottom">
                          <span
                            style={{ fontSize: "11.5px", color: "var(--muted-ink)" }}
                          >
                            {entry.specCount} rows
                          </span>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: "11.5px", padding: "4px 9px" }}
                            onClick={() => handleApplyPastTechnicalSheet(entry)}
                          >
                            📋 Load Technical Sheet
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {showTechPasteBox && (
                <textarea
                  autoFocus
                  rows={3}
                  className="input-field"
                  style={{ marginBottom: "10px", fontSize: "12px" }}
                  placeholder="Browser blocked direct clipboard read. Press Ctrl+V here to paste your copied Excel table..."
                  onPaste={handleTechnicalExcelPaste}
                  onBlur={() => setShowTechPasteBox(false)}
                />
              )}
              <label className="form-label">
                <input
                  type="checkbox"
                  checked={showDiagramInOffer}
                  onChange={(event) =>
                    setShowDiagramInOffer(event.target.checked)
                  }
                />{" "}
                Include engineering schematic in quotation
              </label>
              {productType === "Jib Crane" && (
                <div className="form-row-2">
                  <div style={{ gridColumn: "1 / -1", display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center", fontSize: "12px" }}>
                    <button type="button" className="btn-secondary" style={{ fontSize: "12px", padding: "6px 10px" }} onClick={fillJibSheet}>
                      Fill standard sheet
                    </button>
                    {missingJibChoices(specs).length > 0 && (
                      <span style={{ color: "#b45309", fontWeight: 600 }}>
                        Not given in the RFQ, please fill in: {missingJibChoices(specs).join(", ")}
                      </span>
                    )}
                  </div>
                  <label className="form-group">
                    <span className="form-label">Jib Rotation Template</span>
                    <select
                      className="select-field"
                      value={
                        ["Manual", "Motorized"].includes(jibRotation)
                          ? jibRotation
                          : ""
                      }
                      onChange={(event) => applyJibTemplate(event.target.value)}
                    >
                      <option value="" disabled>
                        Select a standard template
                      </option>
                      <option value="Manual">Manual rotation</option>
                      <option value="Motorized">Motorized rotation</option>
                    </select>
                  </label>
                  <label className="form-group">
                    <span className="form-label">Hoist Cross Travel</span>
                    <select
                      className="select-field"
                      value={
                        ["Manual", "Motorized", "N/A"].includes(jibCrossTravel)
                          ? jibCrossTravel
                          : ""
                      }
                      onChange={(event) =>
                        setJibCrossTravel(event.target.value)
                      }
                    >
                      <option value="" disabled>
                        Select cross travel
                      </option>
                      <option value="Motorized">Motorized</option>
                      <option value="Manual">Manual</option>
                      <option value="N/A">N/A</option>
                    </select>
                  </label>
                  <div className="form-group" style={{ gridColumn: "1 / -1", marginTop: "4px" }}>
                    <span className="form-label">Jib Crane Technical Sheet Image (Printed in Technical Sheet Only)</span>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                      {[
                        { url: "/jib-manual.png", label: "1. Manual Jib Crane" },
                        { url: "/jib-motorized.png", label: "2. Motorized Jib Crane" },
                      ].map((opt) => {
                        const active = primaryTechnicalImage === opt.url;
                        return (
                          <button
                            key={opt.url}
                            type="button"
                            className="btn-secondary"
                            onClick={() => setPrimaryTechnicalImage(opt.url)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "6px 10px",
                              border: active ? "2px solid #2563eb" : "1px solid var(--border-color, #cbd5e1)",
                              background: active ? "rgba(37, 99, 235, 0.1)" : undefined,
                              fontWeight: active ? 700 : 500,
                              fontSize: "12px",
                            }}
                          >
                            <img src={opt.url} alt={opt.label} style={{ width: "32px", height: "32px", objectFit: "contain", background: "#fff", borderRadius: "4px" }} />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                      {(primaryTechnicalImage === "/jib-manual.png" || primaryTechnicalImage === "/jib-motorized.png") && (
                        <button type="button" className="btn-secondary" style={{ fontSize: "11.5px", padding: "6px 10px" }} onClick={() => setPrimaryTechnicalImage("")}>
                          Clear Image
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {(productType === "Double Girder EOT (DGEOT)" || productType === "Single Girder EOT (SGEOT)" || productType === "Electric Wire Rope Hoist") && (() => {
                const selectedImgs = [
                  ...(primaryTechnicalImage ? [primaryTechnicalImage] : []),
                  ...primaryTechnicalExtraImages,
                ];
                const toggleEotImage = (url) => {
                  const next = selectedImgs.includes(url)
                    ? selectedImgs.filter((u) => u !== url)
                    : [...selectedImgs, url];
                  setPrimaryTechnicalImage(next[0] || "");
                  setPrimaryTechnicalExtraImages(next.slice(1));
                };
                // The hoist photo below replaces these general pictures.
                if (isHoistProduct && hoistReferenceImage(specs) && !selectedImgs.some((url) => /^\/clh\d+-hoist/.test(url))) return null;
                const imgChoices =
                  productType === "Electric Wire Rope Hoist"
                    ? [
                        { url: "/clh01-hoist.jpg", label: "CLH 01 Hoist (1T)" },
                        { url: "/clh05-hoist.jpg", label: "CLH 05 Hoist (5T)" },
                        { url: "/clh10-hoist.jpg", label: "CLH 10 Hoist (10T)" },
                      ]
                    : [
                        { url: "/sgeot-visual.jpg", label: "SGEOT Image (Single Girder)" },
                        { url: "/sgeot-installed.jpg", label: "SGEOT Malgudi Installed" },
                        { url: "/clh01-hoist.jpg", label: "CLH 01 Hoist (1T)" },
                        { url: "/clh05-hoist.jpg", label: "CLH 05 Hoist (5T)" },
                        { url: "/clh10-hoist.jpg", label: "CLH 10 Hoist (10T)" },
                      ];
                return (
                  <div className="form-group" style={{ marginBottom: "10px" }}>
                    <span className="form-label">
                      {productType === "Electric Wire Rope Hoist"
                        ? "Wire Rope Hoist Technical Sheet Image (Click to Select)"
                        : "EOT Crane & Hoist Technical Sheet Images (Click to Select One or Both)"}
                    </span>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                      {imgChoices.map((opt) => {
                        const active = selectedImgs.includes(opt.url);
                        return (
                          <button
                            key={opt.url}
                            type="button"
                            className="btn-secondary"
                            onClick={() => toggleEotImage(opt.url)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "6px 10px",
                              border: active ? "2px solid #2563eb" : "1px solid var(--border-color, #cbd5e1)",
                              background: active ? "rgba(37, 99, 235, 0.1)" : undefined,
                              fontWeight: active ? 700 : 500,
                              fontSize: "12px",
                            }}
                          >
                            <img src={opt.url} alt={opt.label} style={{ width: "36px", height: "30px", objectFit: "contain", background: "#fff", borderRadius: "4px" }} />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                      {selectedImgs.length > 0 && (
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ fontSize: "11.5px", padding: "6px 10px" }}
                          onClick={() => {
                            setPrimaryTechnicalImage("");
                            setPrimaryTechnicalExtraImages([]);
                          }}
                        >
                          Clear Images
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
              {!servicePreview && showDiagramInOffer && (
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
                      onChange={(e) =>
                        handleSpecChange(idx, "key", e.target.value)
                      }
                    />
                    <input
                      className="input-field"
                      value={spec.value}
                      onChange={(e) =>
                        handleSpecChange(idx, "value", e.target.value)
                      }
                      onBlur={(e) => {
                        if (isTechnicalZero(e.target.value))
                          handleSpecChange(idx, "value", "N/A");
                      }}
                    />
                    <div style={{ display: "flex", gap: "4px", justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="btn-row-insert"
                        onClick={() => addSpecRow(idx)}
                        title="Insert parameter row above"
                      >
                        +↑
                      </button>
                      <button
                        type="button"
                        className="btn-row-insert"
                        onClick={() => addSpecRow(idx + 1)}
                        title="Insert parameter row below"
                      >
                        +↓
                      </button>
                      <button
                        type="button"
                        className="btn-icon-del"
                        onClick={() => removeSpecRow(idx)}
                        title="Remove parameter row"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <TechnicalAnnexureImage
                src={primaryTechnicalImage}
                reference={isHoistProduct ? hoistReferenceImage(specs) : ""}
                onChange={setPrimaryTechnicalImage}
              />

              {!isOtherProduct && (
                <>
                  <div
                    className="card-head-row"
                    style={{
                      alignItems: "flex-end",
                      gap: "12px",
                      flexWrap: "wrap",
                    }}
                  >
                    <label
                      className="form-group"
                      style={{ minWidth: "180px", flex: "1 1 180px" }}
                    >
                      <span className="form-label">Hoist Make</span>
                      <select
                        className="select-field"
                        value={selectedHoistMake}
                        onChange={(event) => {
                          setHoistSheetMake(event.target.value);
                          setHoistSheetType("");
                          setIncludeHoistPrice(false);
                        }}
                      >
                        <option value="">Select hoist make</option>
                        <option value="Carlstahl">Carl Stahl Craftsman</option>
                        <option value="Malgudi">Malgudi Make</option>
                      </select>
                    </label>
                    <label
                      className="form-group"
                      style={{ minWidth: "160px", flex: "0 1 180px" }}
                    >
                      <span className="form-label">Search hoist capacity</span>
                      <input
                        className="input-field"
                        value={hoistCapacitySearch}
                        placeholder={
                          calcCap > 0
                            ? calcCap < 1
                              ? `${Math.round(calcCap * 1000)} kg from RFQ`
                              : `${calcCap} T from RFQ`
                            : "e.g. 1T or 1000 kg"
                        }
                        aria-invalid={hasInvalidHoistCapacity}
                        onChange={(event) => {
                          setHoistCapacitySearch(event.target.value);
                          setHoistSheetType("");
                          setIncludeHoistPrice(false);
                        }}
                      />
                    </label>
                    <label
                      className="form-group"
                      style={{ minWidth: "240px", flex: "2 1 260px" }}
                    >
                      <span className="form-label">
                        Hoist model
                        {hoistCapacity > 0
                          ? ` for ${hoistCapacity < 1 ? `${Math.round(hoistCapacity * 1000)} kg` : `${hoistCapacity} T`}`
                          : ""}
                      </span>
                      <select
                        className="select-field"
                        value={selectedHoist?.id || ""}
                        disabled={!selectedHoist}
                        onChange={(event) => {
                          setHoistSheetType(event.target.value);
                          setIncludeHoistPrice(false);
                        }}
                      >
                        {!selectedHoist && (
                          <option value="">
                            {hasInvalidHoistCapacity
                              ? "Enter a valid capacity"
                              : !(hoistCapacity > 0)
                                ? "Enter a capacity"
                                : !selectedHoistMake
                                  ? "Select hoist make"
                                  : "No catalog match for this capacity"}
                          </option>
                        )}
                        {hoistOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.label} |{" "}
                            {option.rate == null
                              ? "Rate to confirm"
                              : formatINR(option.rate)}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ height: "38px", whiteSpace: "nowrap" }}
                      disabled={!selectedHoist}
                      onClick={() => addHoistTechnicalSheet(false)}
                    >
                      + Add Hoist Technical Sheet
                    </button>
                    <label
                      className="btn-secondary"
                      style={{
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        height: "38px",
                        whiteSpace: "nowrap",
                      }}
                    >
                      📊 Upload Technical Excel
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        style={{ display: "none" }}
                        onChange={(event) => {
                          handleHoistTechnicalExcelUpload(
                            event.target.files?.[0],
                          );
                          event.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleHoistTechnicalPasteClick}
                      onPaste={handleHoistTechnicalExcelPaste}
                      className="btn-secondary"
                      style={{
                        fontSize: "12px",
                        height: "38px",
                        whiteSpace: "nowrap",
                      }}
                      title="Copy rows from Excel and click here to add them as a technical sheet"
                    >
                      📋 Paste Excel
                    </button>
                    {isHoistProduct && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ height: "38px", whiteSpace: "nowrap" }}
                        disabled={!selectedHoist}
                        onClick={() => addHoistTechnicalSheet(true)}
                        title="Replace Annexure-1 with this hoist instead of adding an extra sheet"
                      >
                        ↻ Replace Annexure-1
                      </button>
                    )}
                  </div>
                  {showHoistTechPasteBox && (
                    <textarea
                      autoFocus
                      rows={3}
                      className="input-field"
                      style={{ marginBottom: "10px", fontSize: "12px" }}
                      placeholder="Browser blocked direct clipboard read. Press Ctrl+V here to paste your copied Excel table..."
                      onPaste={handleHoistTechnicalExcelPaste}
                      onBlur={() => setShowHoistTechPasteBox(false)}
                    />
                  )}
                  {canIncludeHoistPrice && (
                    <label
                      className="form-label"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "flex-start",
                        gap: "8px",
                        width: "auto",
                        cursor: "pointer",
                        margin: "6px 0",
                      }}
                    >
                      <input
                        type="checkbox"
                        style={{ width: "auto", margin: 0 }}
                        checked={includeHoistPrice}
                        onChange={(event) =>
                          setIncludeHoistPrice(event.target.checked)
                        }
                      />
                      <span>Also add the hoist rate to the price schedule</span>
                    </label>
                  )}
                </>
              )}

              {additionalTechnicalSheets.map((sheet, index) => (
                <section className="info-card" key={sheet.editorId}>
                  <div className="card-head-row">
                    <h4>
                      {sheet.technicalTab
                        ? sheet.technicalTab + " · " + sheet.title
                        : "Technical Sheet " + (index + 2)}
                    </h4>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{
                        color: "var(--negative-ink)",
                        borderColor: "rgba(239,68,68,0.45)",
                      }}
                      onClick={() =>
                        setAdditionalTechnicalSheets((sheets) =>
                          sheets.filter((_, i) => i !== index),
                        )
                      }
                    >
                      🗑️ Remove Technical Sheet
                    </button>
                  </div>
                  <label className="form-group">
                    <span className="form-label">Requirement name</span>
                    <input
                      className="input-field"
                      value={sheet.title}
                      onChange={(event) => {
                        const title = event.target.value;
                        updateTechnicalSheet(index, (current) => ({
                          ...current,
                          title,
                        }));
                      }}
                    />
                  </label>
                  <div className="spec-table">
                    {sheet.specs.map((spec, row) => (
                      <div className="spec-row" key={row}>
                        {["key", "value"].map((field) => (
                          <input
                            key={field}
                            className="input-field"
                            aria-label={field === "key" ? "Parameter" : "Value"}
                            value={spec[field]}
                            onBlur={(event) => {
                              if (
                                field === "value" &&
                                isTechnicalZero(event.target.value)
                              ) {
                                updateTechnicalSheet(index, (current) => ({
                                  ...current,
                                  specs: current.specs.map((entry, i) =>
                                    i === row
                                      ? { ...entry, value: "N/A" }
                                      : entry,
                                  ),
                                }));
                              }
                            }}
                            onChange={(event) => {
                              const value = event.target.value;
                              updateTechnicalSheet(index, (current) => ({
                                ...current,
                                specs: current.specs.map((entry, i) =>
                                  i === row
                                    ? { ...entry, [field]: value }
                                    : entry,
                                ),
                              }));
                            }}
                          />
                        ))}
                        <button
                          type="button"
                          className="btn-icon-del"
                          aria-label="Remove parameter"
                          onClick={() =>
                            updateTechnicalSheet(index, (current) => ({
                              ...current,
                              specs: current.specs.filter((_, i) => i !== row),
                            }))
                          }
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                      updateTechnicalSheet(index, (current) => ({
                        ...current,
                        specs: [
                          ...current.specs,
                          { key: "Additional Spec", value: "" },
                        ],
                      }))
                    }
                  >
                    + Add Parameter
                  </button>
                  {(productType === "Double Girder EOT (DGEOT)" || productType === "Single Girder EOT (SGEOT)") && (
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "8px", alignItems: "center" }}>
                      {[
                        { url: "/sgeot-visual.jpg", label: "SGEOT Image" },
                        { url: "/sgeot-installed.jpg", label: "SGEOT Malgudi Installed" },
                        { url: "/clh01-hoist.jpg", label: "CLH 01 Hoist (1T)" },
                        { url: "/clh05-hoist.jpg", label: "CLH 05 Hoist (5T)" },
                        { url: "/clh10-hoist.jpg", label: "CLH 10 Hoist (10T)" },
                      ].map((opt) => (
                        <button
                          key={opt.url}
                          type="button"
                          className="btn-secondary"
                          style={{
                            fontSize: "11.5px",
                            padding: "4px 9px",
                            border: sheet.image === opt.url ? "2px solid #2563eb" : undefined,
                            fontWeight: sheet.image === opt.url ? 700 : 500,
                          }}
                          onClick={() =>
                            setAdditionalTechnicalSheets((previous) =>
                              previous.map((entry) =>
                                entry.editorId === sheet.editorId ? { ...entry, image: opt.url } : entry,
                              ),
                            )
                          }
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {productType === "Jib Crane" && (
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "8px", alignItems: "center" }}>
                      {[
                        { url: "/jib-manual.png", label: "1. Manual Jib Crane" },
                        { url: "/jib-motorized.png", label: "2. Motorized Jib Crane" },
                      ].map((opt) => (
                        <button
                          key={opt.url}
                          type="button"
                          className="btn-secondary"
                          style={{
                            fontSize: "11.5px",
                            padding: "4px 9px",
                            border: sheet.image === opt.url ? "2px solid #2563eb" : undefined,
                            fontWeight: sheet.image === opt.url ? 700 : 500,
                          }}
                          onClick={() =>
                            setAdditionalTechnicalSheets((previous) =>
                              previous.map((entry) =>
                                entry.editorId === sheet.editorId ? { ...entry, image: opt.url } : entry,
                              ),
                            )
                          }
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <TechnicalAnnexureImage
                    src={sheet.image}
                    reference={sheet.kind === "hoist" ? hoistReferenceImage(sheet.specs) : ""}
                    onChange={(image) =>
                      setAdditionalTechnicalSheets((previous) =>
                        previous.map((entry) =>
                          entry.editorId === sheet.editorId
                            ? { ...entry, image }
                            : entry,
                        ),
                      )
                    }
                  />
                </section>
              ))}

              {isModularCrane(productType) && (
                <section className="info-card">
                  <label>
                    <input
                      type="checkbox"
                      checked={includeKbkReferencePhoto}
                      onChange={(event) =>
                        setIncludeKbkReferencePhoto(event.target.checked)
                      }
                    />{" "}
                    Include LCS reference photo after the technical sheets
                  </label>
                  {includeKbkReferencePhoto && (
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "8px", alignItems: "center" }}>
                      {[
                        { url: "/kbk-installation-reference.png", label: "1. Installed LCS System" },
                        { url: "/lcs-system-model.jpg", label: "2. LCS 3D System Model" },
                        { url: "/lcs-carlstahl-single.png", label: "3. Carl Stahl LCS Single Girder" },
                        { url: "/lcs-carlstahl-double.png", label: "4. Carl Stahl LCS Double Girder" },
                        { url: "/lcs-steel-rail.png", label: "5. LCS Without Hoist (Steel Rail)" },
                        { url: "/lcs-steel-profile.png", label: "6. LCS Steel Rail Profile" },
                        { url: "/lcs-carlstahl-hoist.png", label: "7. Carl Stahl Craftsman LCS Hoist" },
                        { url: "/lcs-support-structure-steel.jpg", label: "8. LCS with Steel Rail (Red)" },
                      ].map((opt) => {
                        const active = (kbkReferenceImage || "/kbk-installation-reference.png") === opt.url;
                        return (
                          <button
                            key={opt.url}
                            type="button"
                            className="btn-secondary"
                            onClick={() => setKbkReferenceImage(opt.url)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "6px 10px",
                              border: active ? "2px solid #2563eb" : "1px solid var(--border-color, #cbd5e1)",
                              background: active ? "rgba(37, 99, 235, 0.1)" : undefined,
                              fontWeight: active ? 700 : 500,
                              fontSize: "12px",
                            }}
                          >
                            <img
                              src={opt.url}
                              alt={opt.label}
                              style={{ width: "44px", height: "34px", objectFit: "contain", background: "#fff", borderRadius: "4px" }}
                            />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <label style={{ display: "block", marginTop: "10px" }}>
                    <input
                      type="checkbox"
                      checked={includeKbkSupportPhoto}
                      onChange={(event) =>
                        setIncludeKbkSupportPhoto(event.target.checked)
                      }
                    />{" "}
                    Include LCS Support Structure photo (can be combined with LCS image above)
                  </label>
                  {includeKbkSupportPhoto && (
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "8px", alignItems: "center" }}>
                      {[
                        { url: "/lcs-support-structure.png", label: "Support Structure (Aluminum Rail)" },
                        { url: "/lcs-support-structure-steel.jpg", label: "Support Structure (Steel Rail – Red)" },
                      ].map((opt) => {
                        const active = (kbkSupportImage || "/lcs-support-structure.png") === opt.url;
                        return (
                          <button
                            key={opt.url}
                            type="button"
                            className="btn-secondary"
                            onClick={() => setKbkSupportImage(opt.url)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "6px 10px",
                              border: active ? "2px solid #2563eb" : "1px solid var(--border-color, #cbd5e1)",
                              background: active ? "rgba(37, 99, 235, 0.1)" : undefined,
                              fontWeight: active ? 700 : 500,
                              fontSize: "12px",
                            }}
                          >
                            <img
                              src={opt.url}
                              alt={opt.label}
                              style={{ width: "44px", height: "34px", objectFit: "contain", background: "#fff", borderRadius: "4px" }}
                            />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {!isHoistProduct && leads.length > 0 && (() => {
                const currentRefs = new Set(
                  String(leadRef || "")
                    .split(",")
                    .map((s) => s.trim().toUpperCase())
                    .filter(Boolean),
                );
                const curComp = String(customerName || "").trim().toLowerCase();
                const availableLeads = leads.filter((l) => {
                  const ref = `LEAD-${getLeadSr(l) || ""}`.toUpperCase();
                  return !currentRefs.has(ref);
                });
                if (!availableLeads.length) return null;
                const sortedLeads = [...availableLeads].sort((a, b) => {
                  const aSame = String(a["Company Name"] || a["Company"] || "").trim().toLowerCase() === curComp ? 0 : 1;
                  const bSame = String(b["Company Name"] || b["Company"] || "").trim().toLowerCase() === curComp ? 0 : 1;
                  return aSame - bSame;
                });
                return (
                  <div
                    className="info-card"
                    style={{
                      display: "grid",
                      gap: "8px",
                      borderColor: "rgba(59,130,246,0.35)",
                      background: "rgba(59,130,246,0.06)",
                    }}
                  >
                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        cursor: "pointer",
                        fontSize: "12.5px",
                        fontWeight: 700,
                        color: "var(--link-ink)",
                      }}
                    >
                      <input
                        type="checkbox"
                        style={{ width: "auto", margin: 0 }}
                        checked={showSecondRfqPicker}
                        onChange={(e) => setShowSecondRfqPicker(e.target.checked)}
                      />
                      📑 Add 2nd Quotation / Technical Sheet from Another RFQ
                    </label>
                    {showSecondRfqPicker && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          flexWrap: "wrap",
                        }}
                      >
                        <select
                          id="step2MergeRfqSel"
                          className="select-field"
                          style={{ flex: "1 1 280px", minWidth: "220px" }}
                          defaultValue=""
                        >
                          <option value="">-- Select another RFQ / Inquiry to add as Technical Sheet 2 --</option>
                          {sortedLeads.map((l, i) => {
                            const sr = getLeadSr(l) || i + 1;
                            const comp = l["Company Name"] || l["Company"] || "";
                            const sameTag = comp.trim().toLowerCase() === curComp && curComp ? "★ Same Customer | " : "";
                            return (
                              <option key={`s2-${sr}-${i}`} value={sr}>
                                {sameTag}#{sr} | {comp} — {l["Product Type"]} {l["Capacity / Specs"] ? `(${String(l["Capacity / Specs"]).slice(0, 40)})` : ""}
                              </option>
                            );
                          })}
                        </select>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ fontWeight: 700, borderColor: "#3b82f6", color: "var(--link-ink)" }}
                          onClick={() => {
                            const sel = document.getElementById("step2MergeRfqSel");
                            const sr = sel?.value;
                            if (!sr) return;
                            const target = sortedLeads.find((l) => String(getLeadSr(l)) === String(sr));
                            if (target) {
                              mergeAdditionalLeadToQuotation(target);
                              sel.value = "";
                            }
                          }}
                        >
                          ➕ Add Technical Sheet from RFQ
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="wizard-nav-footer">
                {!isHoistProduct && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={addTechnicalSheet}
                  >
                    + Add Technical Sheet
                  </button>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={isSaving}
                  onClick={handleSaveQuotation}
                >
                  {isSaving ? "Saving..." : "💾 Save Draft"}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={goPrevStep}
                >
                  ← Back: RFQ Sheet
                </button>
                <button
                  type="button"
                  className="submit-btn"
                  style={{ width: "auto", padding: "11px 24px" }}
                  onClick={goNextStep}
                >
                  Next: Price Schedule &amp; Terms →
                </button>
              </div>
            </div>
          </div>

          {showRatePanel && !isOtherProduct && (
            <RateSheetPanel
              userSession={userSession}
              activeProductType={productType}
              rateSheets={rateSheets}
              onUpdateRateSheet={handleUpdateRateSheet}
              onApplyNonEotSheet={handleApplyNonEotSheet}
              rfqInputs={{
                ...rfqInputs,
                bridges: techRefOptions.bridges,
                hoistsPerBridge: techRefOptions.hoistsPerBridge,
              }}
              onUpdateLcsParams={(patch) => {
                const nextOpts = { ...techRefOptions };
                let changed = false;
                if (patch.span !== undefined) setCalcSpan(patch.span);
                if (patch.bay !== undefined) setCalcBay(patch.bay);
                if (patch.bridges !== undefined) {
                  nextOpts.bridges = Math.max(1, Number(patch.bridges) || 1);
                  changed = true;
                }
                if (patch.hoistsPerBridge !== undefined) {
                  nextOpts.hoistsPerBridge = Math.max(1, Number(patch.hoistsPerBridge) || 1);
                  changed = true;
                }
                if (changed) setTechRefOptions(nextOpts);
                if (isModularCrane(productType)) {
                  const updated = buildTechRefResult({
                    span: patch.span !== undefined ? patch.span : calcSpan,
                    bay: patch.bay !== undefined ? patch.bay : calcBay,
                    options: nextOpts,
                  });
                  if (updated) setSpecs(updated.specs.map((s) => ({ ...s })));
                }
              }}
              kbkCosting={kbkCosting}
              eotSummary={liveEotWorking?.summary}
              includedComponents={isEotSelected ? includedComponents : null}
              onComponentChange={toggleComponent}
              panelChoice={scopeOptions.panelChoice || "auto"}
              selectedPanel={selectedPanel}
              onPanelChange={panelChoice => setScopeOptions(prev => ({ ...prev, panelChoice }))}
              manualSchedule={priceMode !== "single" || (items.length > 0 && items !== generatedEotItems.current)}
              eotPlateOverrides={eotPlateOverrides}
              onEotPlateOverridesChange={setEotPlateOverrides}
              selectedHoist={isHoistProduct ? selectedHoist : null}
              onHoistMountingChange={isHoistProduct ? applyHoistMounting : null}
              primarySpecs={specs}
              additionalTechnicalSheets={additionalTechnicalSheets}
              items={items}
            />
          )}
        </div>
      )}

      {isHoistProduct && (
        <HoistImageSync
          key={productType}
          specs={specs}
          image={primaryTechnicalImage}
          onChange={setPrimaryTechnicalImage}
        />
      )}

      {/* ── WIZARD STEP 3: PRICE SCHEDULE, SCOPE & STC ── */}
      {subTab === "builder" && step === 3 && (
        <div className="builder-grid">
          {showSparesPicker && (
            <SparePartsPicker
              onAdd={(lines) => setItems((rows) => addSpareLines(rows, lines, serviceFormat === "SPARES"))}
              onClose={() => setShowSparesPicker(false)}
            />
          )}
          <div className="info-card">
            <div
              className="card-head-row"
              style={{ flexWrap: "wrap", gap: "10px" }}
            >
              <h3 style={{ margin: 0 }}>
                Step {isService ? 2 : 3}A: Commercial Price Schedule &amp; GST
              </h3>
              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <div className="quote-mode-toggle">
                  <button
                    type="button"
                    className={`mode-pill ${priceMode === "single" ? "active" : ""}`}
                    onClick={() => setPriceMode("single")}
                  >
                    Single Offer
                  </button>
                  <button
                    type="button"
                    className={`mode-pill ${priceMode === "multi" ? "active" : ""}`}
                    onClick={() => setPriceMode("multi")}
                  >
                    🏭 Multi-Area / Bay-wise
                  </button>
                </div>
                {priceMode === "single" && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: "11.5px", padding: "6px 10px" }}
                    onClick={() =>
                      setCommercialColumnsMode((m) =>
                        m === "simple" ? "full" : "simple",
                      )
                    }
                    title="Switch between Full columns (Qty/UOM/Rate/Total) and Simple (Sr. No. | Description | Amount)"
                  >
                    {commercialColumnsMode === "simple"
                      ? "📋 Columns: Sr. No. | Description | Amount"
                      : "📋 Columns: Full (Qty/UOM/Rate/Total)"}
                  </button>
                )}
                {priceMode === "single" ? (
                  <>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => addItemRow(0)}
                      title="Insert new line item at top"
                    >
                      + Top Row
                    </button>
                    {isService && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setShowSparesPicker(true)}
                        title="Search Carl Stahl spare parts and hoists with prices"
                      >
                        🔩 Add Spare Parts
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => addItemRow(items.length)}
                    >
                      + Add Line Item
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => addAreaSection(0)}
                      title="Insert new Area / Bay section at top"
                    >
                      + Top Bay
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => addAreaSection(areaSections.length)}
                    >
                      + Add Area / Bay Section
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "11.5px", padding: "6px 10px" }}
                  onClick={() => setShowAddColumnBar((v) => !v)}
                  title="Add a custom column to the commercial table & PDF"
                >
                  + Add Column {customColumns.length > 0 ? `(${customColumns.length})` : ""}
                </button>
              </div>
            </div>
            {(showAddColumnBar || customColumns.length > 0) && (
              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  alignItems: "center",
                  flexWrap: "wrap",
                  marginTop: "10px",
                  padding: "8px 12px",
                  background: "rgba(16, 185, 129, 0.08)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  borderRadius: "8px",
                }}
              >
                <strong style={{ fontSize: "12px", color: "#065f46" }}>
                  📊 Extra Columns:
                </strong>
                {customColumns.map((col) => (
                  <span
                    key={col.id}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      background: "var(--card-bg, #fff)",
                      border: "1px solid rgba(16, 185, 129, 0.45)",
                      borderRadius: "6px",
                      padding: "2px 6px",
                    }}
                  >
                    <input
                      className="input-field"
                      style={{
                        width: "120px",
                        padding: "3px 6px",
                        fontSize: "11.5px",
                        fontWeight: 600,
                      }}
                      value={col.label}
                      onChange={(e) => renameCustomColumn(col.id, e.target.value)}
                      placeholder="Column header"
                    />
                    <button
                      type="button"
                      className="btn-icon-del"
                      style={{ width: "22px", height: "22px", fontSize: "11px" }}
                      onClick={() => removeCustomColumn(col.id)}
                      title={`Remove column "${col.label}"`}
                    >
                      ✕
                    </button>
                  </span>
                ))}
                {showAddColumnBar && (
                  <span style={{ display: "inline-flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                    <input
                      autoFocus
                      className="input-field"
                      style={{ width: "170px", padding: "5px 8px", fontSize: "12px" }}
                      value={newColumnLabel}
                      onChange={(e) => setNewColumnLabel(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustomColumn(newColumnLabel);
                        }
                      }}
                      placeholder="e.g. Make / Capacity / Delivery"
                    />
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: "11.5px", padding: "5px 10px" }}
                      onClick={() => addCustomColumn(newColumnLabel)}
                    >
                      Add
                    </button>
                  </span>
                )}
              </div>
            )}
            <div
              style={{
                display: "flex",
                gap: "8px",
                alignItems: "center",
                marginTop: "10px",
                flexWrap: "wrap",
                padding: "8px 12px",
                background: "rgba(59, 130, 246, 0.06)",
                border: "1px solid rgba(59, 130, 246, 0.25)",
                borderRadius: "8px",
              }}
            >
              <strong style={{ fontSize: "12px", color: "#1e3a8a" }}>
                🧮 Working Costing:
              </strong>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: "11.5px", padding: "6px 12px" }}
                onClick={handleGenerateStandardWorkingInCommercial}
              >
                ⚡ Generate Standard Supply &amp; Working
              </button>
              {savedCostingWorkings.length > 0 && (
                <select
                  className="select-field"
                  style={{
                    flex: 1,
                    minWidth: "220px",
                    fontSize: "12px",
                    padding: "6px 10px",
                  }}
                  defaultValue=""
                  onChange={(e) => {
                    handleLoadCostingWorkingIntoCommercial(e.target.value);
                    e.target.value = "";
                  }}
                >
                  <option value="" disabled>
                    -- Or Load Saved Costing Engine Working --
                  </option>
                  {savedCostingWorkings.map((w) => (
                    <option key={w.workingRef} value={w.workingRef}>
                      {w.workingRef} — {w.customerName || "Direct"} (
                      {w.productFamily || "EOT"})
                    </option>
                  ))}
                </select>
              )}
            </div>
            {workingModal &&
              (() => {
                const preview = computeModalWorkingPreview(workingModal);
                return (
                  <div
                    role="dialog"
                    aria-modal="true"
                    style={{
                      position: "fixed",
                      inset: 0,
                      background: "rgba(15, 23, 42, 0.55)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 1000,
                      padding: "16px",
                    }}
                    onClick={() => setWorkingModal(null)}
                  >
                    <div
                      className="info-card"
                      style={{
                        width: "100%",
                        maxWidth: "820px",
                        maxHeight: "85vh",
                        overflowY: "auto",
                        margin: 0,
                        padding: "16px",
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div
                        className="card-head-row"
                        style={{ marginBottom: "10px" }}
                      >
                        <h4 style={{ margin: 0 }}>
                          🧮 Standard Working Sheet ({productType} —{" "}
                          {preview.isJib
                            ? `${jibCostInputs.capacityKg / 1000}T × ${jibCostInputs.span}m`
                            : `${calcCap || 1}T × ${calcSpan || 6}m`})
                        </h4>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setWorkingModal(null)}
                        >
                          ✕ Close
                        </button>
                      </div>

                      {preview.isJib ? (
                        <JibCostPanel
                          inputs={jibCostInputs}
                          state={jibCost}
                          onChange={(change) =>
                            setWorkingModal((m) => ({ ...m, jib: { ...m.jib, ...change } }))
                          }
                        />
                      ) : preview.isKbk ? (
                        <>
                          <div
                            className="calc-checks"
                            style={{ marginBottom: "8px" }}
                          >
                            <label>
                              Travel:{" "}
                              <select
                                className="select-field"
                                style={{
                                  width: "auto",
                                  display: "inline-block",
                                  padding: "3px 8px",
                                  fontSize: "12px",
                                }}
                                value={workingModal.travel || "manual"}
                                onChange={(e) =>
                                  setWorkingModal((m) => ({
                                    ...m,
                                    travel: e.target.value,
                                  }))
                                }
                              >
                                <option value="manual">Manual</option>
                                <option value="motorised">
                                  Motorised (+Friction Drive)
                                </option>
                              </select>
                            </label>
                            <label>
                              No. of CT:{" "}
                              <input
                                type="number"
                                min={1}
                                className="input-field"
                                style={{
                                  width: "56px",
                                  display: "inline-block",
                                  padding: "3px 6px",
                                  fontSize: "12px",
                                }}
                                value={workingModal.bridges ?? techRefOptions.bridges ?? 1}
                                onChange={(e) => {
                                  const val = Math.max(1, Math.round(Number(e.target.value) || 1));
                                  setWorkingModal((m) => ({ ...m, bridges: val }));
                                }}
                              />
                            </label>
                            <label>
                              Hoists / Bridge:{" "}
                              <input
                                type="number"
                                min={1}
                                className="input-field"
                                style={{
                                  width: "56px",
                                  display: "inline-block",
                                  padding: "3px 6px",
                                  fontSize: "12px",
                                }}
                                value={workingModal.hoistsPerBridge ?? techRefOptions.hoistsPerBridge ?? 1}
                                onChange={(e) => {
                                  const val = Math.max(1, Math.round(Number(e.target.value) || 1));
                                  setWorkingModal((m) => ({ ...m, hoistsPerBridge: val }));
                                }}
                              />
                            </label>
                            <label>
                              <input
                                type="checkbox"
                                checked={workingModal.withStructure}
                                onChange={(e) =>
                                  setWorkingModal((m) => ({
                                    ...m,
                                    withStructure: e.target.checked,
                                  }))
                                }
                              />{" "}
                              With Support Structure
                            </label>
                            <label>
                              <input
                                type="checkbox"
                                checked={workingModal.includeIc}
                                onChange={(e) =>
                                  setWorkingModal((m) => ({
                                    ...m,
                                    includeIc: e.target.checked,
                                  }))
                                }
                              />{" "}
                              Include I&amp;C
                            </label>
                            <label>
                              <input
                                type="checkbox"
                                checked={workingModal.includeTransport}
                                onChange={(e) =>
                                  setWorkingModal((m) => ({
                                    ...m,
                                    includeTransport: e.target.checked,
                                  }))
                                }
                              />{" "}
                              Include Transportation
                            </label>
                          </div>
                          <div
                            className="form-row-3"
                            style={{ marginBottom: "10px" }}
                          >
                            <div
                              className="form-group"
                              style={{ marginBottom: 0 }}
                            >
                              <label className="form-label">
                                LCS Markup (%)
                              </label>
                              <input
                                type="number"
                                className="input-field"
                                value={workingModal.kbkMarkupPct}
                                onChange={(e) =>
                                  setWorkingModal((m) => ({
                                    ...m,
                                    kbkMarkupPct: e.target.value,
                                  }))
                                }
                              />
                            </div>
                            <div
                              className="form-group"
                              style={{ marginBottom: 0 }}
                            >
                              <label className="form-label">
                                Structure Markup (%)
                              </label>
                              <input
                                type="number"
                                className="input-field"
                                value={workingModal.structureMarginPct}
                                onChange={(e) =>
                                  setWorkingModal((m) => ({
                                    ...m,
                                    structureMarginPct: e.target.value,
                                  }))
                                }
                              />
                            </div>
                            <div
                              className="form-group"
                              style={{ marginBottom: 0 }}
                            >
                              <label className="form-label">
                                LCS Rate Override (₹, optional)
                              </label>
                              <input
                                type="number"
                                className="input-field"
                                placeholder="Auto"
                                value={workingModal.kbkPriceOverride}
                                onChange={(e) =>
                                  setWorkingModal((m) => ({
                                    ...m,
                                    kbkPriceOverride: e.target.value,
                                  }))
                                }
                              />
                            </div>
                            {workingModal.withStructure && (
                              <div
                                className="form-group"
                                style={{ marginBottom: 0 }}
                              >
                                <label className="form-label">
                                  Structure Override (₹, optional)
                                </label>
                                <input
                                  type="number"
                                  className="input-field"
                                  placeholder="Auto"
                                  value={workingModal.supportRateOverride}
                                  onChange={(e) =>
                                    setWorkingModal((m) => ({
                                      ...m,
                                      supportRateOverride: e.target.value,
                                    }))
                                  }
                                />
                              </div>
                            )}
                            {workingModal.includeIc && (
                              <div
                                className="form-group"
                                style={{ marginBottom: 0 }}
                              >
                                <label className="form-label">
                                  I&amp;C Override (₹, optional)
                                </label>
                                <input
                                  type="number"
                                  className="input-field"
                                  placeholder="Auto"
                                  value={workingModal.icOverride}
                                  onChange={(e) =>
                                    setWorkingModal((m) => ({
                                      ...m,
                                      icOverride: e.target.value,
                                    }))
                                  }
                                />
                              </div>
                            )}
                            {workingModal.includeTransport && (
                              <div
                                className="form-group"
                                style={{ marginBottom: 0 }}
                              >
                                <label className="form-label">
                                  Transport Override (₹, optional)
                                </label>
                                <input
                                  type="number"
                                  className="input-field"
                                  placeholder="Auto"
                                  value={workingModal.transportOverride}
                                  onChange={(e) =>
                                    setWorkingModal((m) => ({
                                      ...m,
                                      transportOverride: e.target.value,
                                    }))
                                  }
                                />
                              </div>
                            )}
                          </div>
                          {workingModal.withStructure &&
                            preview.structureWorking && (
                              <div
                                style={{
                                  fontSize: "12px",
                                  marginBottom: "10px",
                                  padding: "6px 10px",
                                  background: "#f8fafc",
                                  border: "1px solid #cbd5e1",
                                  borderRadius: "6px",
                                }}
                              >
                                <strong>Structure Working:</strong>{" "}
                                {preview.structureWorking.noOfColumns} Columns
                                (raw {preview.structureWorking.rawColumns}{" "}
                                floored) | Weight:{" "}
                                {preview.structureWorking.totalWeightKg.toFixed(
                                  1,
                                )}{" "}
                                kg | 1 SET:{" "}
                                {formatINR(
                                  preview.structureWorking.structureTotal,
                                )}
                              </div>
                            )}
                        </>
                      ) : (
                        <>
                          <div
                            className="form-row-3"
                            style={{ marginBottom: "10px" }}
                          >
                            {preview.isHoist &&
                              !productType.includes("Wire Rope Hoist") &&
                              calcHoistMake === "Malgudi" && (
                                <div
                                  className="form-group"
                                  style={{ marginBottom: 0 }}
                                >
                                  <label className="form-label">
                                    Brand / Series (Malgudi)
                                  </label>
                                  <select
                                    className="select-field"
                                    value={workingModal.malgudiBrand || "all"}
                                    onChange={(e) =>
                                      setWorkingModal((m) => ({
                                        ...m,
                                        malgudiBrand: e.target.value,
                                        perMtrOverride: "",
                                        kbkPriceOverride: "",
                                      }))
                                    }
                                  >
                                    <option value="all">
                                      All (TEJ &amp; Loadmate)
                                    </option>
                                    <option value="tej">
                                      TEJ (TCH Series)
                                    </option>
                                    <option value="loadmate">
                                      Loadmate (EURO / SE)
                                    </option>
                                  </select>
                                </div>
                              )}
                            {preview.isHoist &&
                              !productType.includes("Wire Rope Hoist") && (
                                <div
                                  className="form-group"
                                  style={{ marginBottom: 0 }}
                                >
                                  <label className="form-label">
                                    Mounting / Trolley
                                  </label>
                                  <select
                                    className="select-field"
                                    value={workingModal.hoistMounting || "hook"}
                                    onChange={(e) =>
                                      setWorkingModal((m) => ({
                                        ...m,
                                        hoistMounting: e.target.value,
                                        mountingTouched: true,
                                        perMtrOverride: "",
                                        kbkPriceOverride: "",
                                      }))
                                    }
                                  >
                                    <option value="hook">
                                      Just Hoist (Hook Mounted)
                                    </option>
                                    {calcHoistMake === "Carlstahl" &&
                                      Number(calcCap) <= 0.5 && (
                                        <option value="lcs_s2">
                                          LCS Single Hole (2-Way Pendant)
                                        </option>
                                      )}
                                    {calcHoistMake === "Carlstahl" &&
                                      Number(calcCap) <= 0.5 && (
                                        <option value="lcs_s4">
                                          LCS Single Hole (4-Way Pendant)
                                        </option>
                                      )}
                                    {calcHoistMake === "Carlstahl" &&
                                      Number(calcCap) <= 0.5 && (
                                        <option value="lcs_s6">
                                          LCS Single Hole (6-Way Pendant)
                                        </option>
                                      )}
                                    {calcHoistMake === "Carlstahl" && (
                                      <option value="lcs_d2">
                                        LCS Double Hole (2-Way Pendant)
                                      </option>
                                    )}
                                    {calcHoistMake === "Carlstahl" && (
                                      <option value="lcs_d4">
                                        LCS Double Hole (4-Way Pendant)
                                      </option>
                                    )}
                                    {calcHoistMake === "Carlstahl" && (
                                      <option value="lcs_d6">
                                        LCS Double Hole (6-Way Pendant)
                                      </option>
                                    )}
                                    {calcHoistMake === "Malgudi" && (
                                      <option value="push">
                                        Push-Pull Trolley (Loadmate)
                                      </option>
                                    )}
                                    <option value="geared">
                                      Geared / Manual Trolley
                                    </option>
                                    <option value="electric">
                                      {calcHoistMake === "Carlstahl"
                                        ? "Motorized / Power Trolley (4-Way)"
                                        : "Motorized / Electric Trolley"}
                                    </option>
                                    {calcHoistMake === "Carlstahl" && (
                                      <option value="electric6">
                                        Motorized / Power Trolley (6-Way)
                                      </option>
                                    )}
                                  </select>
                                </div>
                              )}
                            <div
                              className="form-group"
                              style={{ marginBottom: 0 }}
                            >
                              <label className="form-label">
                                {preview.isHoist
                                  ? "Hoist Markup (%)"
                                  : "Profit Margin (%)"}
                              </label>
                              <input
                                type="number"
                                className="input-field"
                                value={workingModal.eotMarginPct}
                                onChange={(e) =>
                                  setWorkingModal((m) => ({
                                    ...m,
                                    eotMarginPct: e.target.value,
                                  }))
                                }
                              />
                            </div>
                            {preview.isHoist &&
                              preview.hoistMeta?.defaultPerMtr > 0 && (
                                <div
                                  className="form-group"
                                  style={{ marginBottom: 0 }}
                                >
                                  <label className="form-label">
                                    Extra Lift Per Mtr (₹/m)
                                  </label>
                                  <input
                                    type="number"
                                    className="input-field"
                                    placeholder={String(
                                      preview.hoistMeta.defaultPerMtr,
                                    )}
                                    value={workingModal.perMtrOverride ?? ""}
                                    onChange={(e) =>
                                      setWorkingModal((m) => ({
                                        ...m,
                                        perMtrOverride: e.target.value,
                                      }))
                                    }
                                  />
                                </div>
                              )}
                            {preview.isHoist && (
                              <div
                                className="form-group"
                                style={{ marginBottom: 0 }}
                              >
                                <label className="form-label">
                                  Hoist Unit Rate Override (₹, optional)
                                </label>
                                <input
                                  type="number"
                                  className="input-field"
                                  placeholder="Auto"
                                  value={workingModal.kbkPriceOverride}
                                  onChange={(e) =>
                                    setWorkingModal((m) => ({
                                      ...m,
                                      kbkPriceOverride: e.target.value,
                                    }))
                                  }
                                />
                              </div>
                            )}
                          </div>
                          {preview.isHoist &&
                            productType.includes("Wire Rope Hoist") && (
                              <div
                                className="calc-checks"
                                style={{
                                  marginBottom: "10px",
                                  paddingTop: 0,
                                  color: "#0f172a",
                                }}
                              >
                                <label>
                                  <input
                                    type="checkbox"
                                    checked={Boolean(
                                      workingModal.includeWirePendant,
                                    )}
                                    onChange={(e) =>
                                      setWorkingModal((m) => ({
                                        ...m,
                                        includeWirePendant: e.target.checked,
                                      }))
                                    }
                                  />{" "}
                                  Include Separate Pendant
                                </label>
                                <label>
                                  <input
                                    type="checkbox"
                                    checked={Boolean(
                                      workingModal.includeWirePanel,
                                    )}
                                    onChange={(e) =>
                                      setWorkingModal((m) => ({
                                        ...m,
                                        includeWirePanel: e.target.checked,
                                      }))
                                    }
                                  />{" "}
                                  Include Separate Control Panel
                                </label>
                              </div>
                            )}
                          {preview.isHoist && preview.hoistMeta && (
                            <div
                              style={{
                                fontSize: "12px",
                                marginBottom: "10px",
                                padding: "6px 10px",
                                background: "#f8fafc",
                                border: "1px solid #cbd5e1",
                                borderRadius: "6px",
                              }}
                            >
                              <strong>Auto-Fetched Hoist Working:</strong>{" "}
                              {preview.hoistMeta.hasCatalogRate ? (
                                <>
                                  Base ({preview.hoistMeta.baseLift}m):{" "}
                                  {formatINR(preview.hoistMeta.catalogBase)}
                                  {preview.hoistMeta.extraMeters > 0 &&
                                    ` + Extra Lift (${preview.hoistMeta.extraMeters}m × ${formatINR(preview.hoistMeta.perMtr)}/m)`}
                                  {` = ${formatINR(preview.hoistMeta.autoHoistPrice)}`}
                                  {Number(workingModal.eotMarginPct) > 0 &&
                                    ` + ${workingModal.eotMarginPct}% Markup = ${formatINR(preview.hoistMeta.unitRate)}`}
                                </>
                              ) : (
                                <>
                                  Technical Sheet Model:{" "}
                                  <strong>{preview.hoistMeta.model}</strong>{" "}
                                  {preview.hoistMeta.fromExistingItem
                                    ? `(Loaded Commercial Price: ${formatINR(preview.hoistMeta.unitRate)})`
                                    : preview.hoistMeta.fromSavedRate
                                      ? `(Saved Model Unit Price: ${formatINR(preview.hoistMeta.unitRate)})`
                                      : `(No catalog rate for D-Series — enter Unit Rate Override below to use & save it)`}
                                </>
                              )}
                            </div>
                          )}
                        </>
                      )}
                      {preview.isEot && (
                        <div className="calc-checks">
                          <label>
                            <input
                              type="checkbox"
                              checked={workingModal.eotSupply.includeRail}
                              onChange={(event) =>
                                setWorkingModal({
                                  ...workingModal,
                                  eotSupply: {
                                    ...workingModal.eotSupply,
                                    includeRail: event.target.checked,
                                  },
                                })
                              }
                            />{" "}
                            Include Runway Rail
                          </label>
                          <label>
                            <input
                              type="checkbox"
                              checked={workingModal.eotSupply.includeBusbar}
                              onChange={(event) =>
                                setWorkingModal({
                                  ...workingModal,
                                  eotSupply: {
                                    ...workingModal.eotSupply,
                                    includeBusbar: event.target.checked,
                                  },
                                })
                              }
                            />{" "}
                            Include DSL Bus Bar
                          </label>
                          <label>
                            <input
                              type="checkbox"
                              checked={workingModal.eotSupply.includeGantry}
                              onChange={(event) =>
                                setWorkingModal({
                                  ...workingModal,
                                  eotSupply: {
                                    ...workingModal.eotSupply,
                                    includeGantry: event.target.checked,
                                  },
                                })
                              }
                            />{" "}
                            Include Gantry Girder
                          </label>
                        </div>
                      )}
                      {preview.warning && (
                        <div
                          className="alert-box alert-danger"
                          style={{ marginBottom: "10px", fontSize: "12.5px" }}
                        >
                          ⚠️ {preview.warning}
                        </div>
                      )}

                      {preview.isEot || preview.isKbk ? (
                        <WorkingCostTable
                          title={
                            preview.isEot
                              ? "EOT Working Cost"
                              : "LCS Working Cost"
                          }
                          rows={preview.rows}
                          total={preview.total}
                        />
                      ) : (
                        <div
                          className="table-scroll"
                          style={{ marginBottom: "12px" }}
                        >
                          <table className="quotes-table">
                            <thead>
                              <tr>
                                <th>Sr</th>
                                <th>Description</th>
                                <th>Qty</th>
                                <th>UOM</th>
                                <th style={{ textAlign: "right" }}>
                                  Unit Price (₹)
                                </th>
                                <th style={{ textAlign: "right" }}>
                                  Total (₹)
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {preview.rows.map((r, i) => (
                                <tr key={i}>
                                  <td>{i + 1}</td>
                                  <td>{r.description}</td>
                                  <td>{r.qty}</td>
                                  <td>{r.uom || "NOS"}</td>
                                  <td style={{ textAlign: "right" }}>
                                    {formatINR(r.unitPrice)}
                                  </td>
                                  <td style={{ textAlign: "right" }}>
                                    <strong>
                                      {formatINR(
                                        (r.qty || 0) * (r.unitPrice || 0),
                                      )}
                                    </strong>
                                  </td>
                                </tr>
                              ))}
                              <tr
                                style={{
                                  fontWeight: 700,
                                  background: "#f1f5f9",
                                }}
                              >
                                <td colSpan="5" style={{ textAlign: "right" }}>
                                  Total Basic Cost
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  {formatINR(preview.total)}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      )}

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          gap: "8px",
                        }}
                      >
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setWorkingModal(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="submit-btn"
                          style={{ width: "auto", padding: "8px 18px" }}
                          disabled={!preview.rows.length}
                          onClick={() => {
                            setPriceMode("single");
    setCustomColumns([]);
    setShowAddColumnBar(false);
    setNewColumnLabel("");
                            if (preview.isEot) {
                              const {
                                includeRail,
                                includeBusbar,
                                includeGantry,
                              } = workingModal.eotSupply;
                              setEotSupply({ includeRail, includeBusbar });
                              setCalcIncludeGantry(includeGantry);
                              setCalcProfitPct(workingModal.eotMarginPct);
                              applyGeneratedEotWorking(preview.lineItems);
                            } else {
                              const nextItems = preview.rows.map((r) => ({
                                itemName: r.description,
                                description: [
                                  r.span ? `Span: ${r.span}` : "",
                                  r.liftHeight ? `HOL: ${r.liftHeight}` : "",
                                  r.bayLength ? `Bay: ${r.bayLength}m` : "",
                                ]
                                  .filter(Boolean)
                                  .join(" | "),
                                quantity: r.qty || 1,
                                unit: r.uom || "NOS",
                                unitPrice: r.unitPrice || 0,
                              }));
                              setItems(nextItems);
                              persistSavedHoistUnitPrices(
                                nextItems,
                                preview.hoistMeta?.rateKey,
                                workingModal.kbkPriceOverride || preview.hoistMeta?.unitRate,
                              );
                            }
                            setWorkingModal(null);
                            setStatusMessage({
                              type: "info",
                              text: `✅ Applied ${preview.rows.length} working line item(s) (${formatINR(preview.total)}) to Commercial Schedule.`,
                            });
                          }}
                        >
                          Apply to Commercial Schedule →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            {/* Excel Commercial Import + Paste */}
            <div
              className="image-drop-bar"
              style={{ marginTop: "10px", marginBottom: "12px" }}
            >
              <div className="image-drop-zone" style={{ flex: 1 }}>
                <div>
                  <strong>
                    📊 Import Commercial Excel (.xlsx / .xls / .csv)
                  </strong>
                  <div style={{ fontSize: "11px", color: "var(--muted-ink)" }}>
                    Supports bay-wise prices, plus technical and costing tabs in
                    one workbook.
                  </div>
                </div>
                <label
                  className="btn-secondary"
                  style={{
                    fontSize: "11.5px",
                    padding: "5px 12px",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  Upload Excel
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      handleCommercialExcelUpload(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <div
                className="image-drop-zone"
                role="button"
                tabIndex={0}
                onClick={handleCommercialPasteClick}
                onPaste={handleCommercialExcelPaste}
                style={{ cursor: "pointer" }}
              >
                <div>
                  <strong>📋 Paste Commercial Excel</strong>
                  <div style={{ fontSize: "11px", color: "var(--muted-ink)" }}>
                    Copy rows from Excel &amp; click here (or press{" "}
                    <strong>Ctrl+V</strong>) to extract line items
                  </div>
                </div>
              </div>
            </div>
            {showCommPasteBox && (
              <textarea
                autoFocus
                rows={3}
                className="input-field"
                style={{ marginBottom: "10px", fontSize: "12px" }}
                placeholder="Browser blocked direct clipboard read. Press Ctrl+V here to paste your copied Commercial Excel rows..."
                onPaste={handleCommercialExcelPaste}
                onBlur={() => setShowCommPasteBox(false)}
              />
            )}

            {priceMode === "single" ? (
              <div className="items-table">
                {items.map((item, idx) => (
                  <React.Fragment key={idx}>
                    <div className="item-row">
                      <input
                        className="input-field"
                        value={item.itemName}
                        onChange={(e) =>
                          handleItemChange(idx, "itemName", e.target.value)
                        }
                      />
                      <input
                        className="input-field"
                        value={item.description}
                        onChange={(e) =>
                          handleItemChange(idx, "description", e.target.value)
                        }
                      />
                      <input
                        type="number"
                        className="input-field"
                        value={item.quantity}
                        onChange={(e) =>
                          handleItemChange(idx, "quantity", e.target.value)
                        }
                        min="1"
                      />
                      <input
                        className="input-field"
                        value={item.unit}
                        onChange={(e) =>
                          handleItemChange(idx, "unit", e.target.value)
                        }
                      />
                      <input
                        type="number"
                        className="input-field"
                        value={item.unitPrice}
                        onChange={(e) =>
                          handleItemChange(idx, "unitPrice", e.target.value)
                        }
                      />
                      <div className="line-total-cell">
                        {formatQuoteMoney((item.quantity || 0) * (item.unitPrice || 0), quoteCurrency, usdExchangeRate)}
                      </div>
                      <div style={{ display: "flex", gap: "3px", justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          className="btn-row-insert"
                          onClick={() => addItemRow(idx)}
                          title="Insert row above"
                        >
                          +↑
                        </button>
                        <button
                          type="button"
                          className="btn-row-insert"
                          onClick={() => addItemRow(idx + 1)}
                          title="Insert row below"
                        >
                          +↓
                        </button>
                        <button
                          type="button"
                          className="btn-icon-del"
                          onClick={() => removeItemRow(idx)}
                          title="Remove row"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    {customColumns.length > 0 && (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                          gap: "8px",
                          padding: "6px 10px",
                          marginTop: "-4px",
                          background: "rgba(16, 185, 129, 0.05)",
                          borderRadius: "6px",
                          border: "1px dashed rgba(16, 185, 129, 0.3)",
                        }}
                      >
                        {customColumns.map((col) => (
                          <label key={col.id} style={{ display: "flex", flexDirection: "column", gap: "2px", fontSize: "11px" }}>
                            <span style={{ color: "var(--muted-ink)", fontWeight: 600 }}>{col.label}</span>
                            <input
                              className="input-field"
                              style={{ padding: "4px 8px", fontSize: "12px" }}
                              value={item.customValues?.[col.id] || ""}
                              onChange={(e) => handleItemCustomChange(idx, col.id, e.target.value)}
                              placeholder={col.label}
                            />
                          </label>
                        ))}
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                  marginTop: "10px",
                }}
              >
                {areaSections.map((sec, areaIdx) => {
                  const secTotal = sec.rows.reduce(
                    (s, r) => s + (r.qty || 0) * (r.unitPrice || 0),
                    0,
                  );
                  return (
                    <div key={areaIdx} className="area-editor-card">
                      <div
                        className="card-head-row"
                        style={{ marginBottom: "8px" }}
                      >
                        <input
                          className="input-field"
                          style={{ fontWeight: 700, maxWidth: "340px" }}
                          value={sec.areaName}
                          onChange={(e) =>
                            updateAreaName(areaIdx, e.target.value)
                          }
                          placeholder="Area / Bay Name (e.g. Ring Rolling Area)"
                        />
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            alignItems: "center",
                          }}
                        >
                          <strong
                            style={{ fontSize: "12.5px", color: "#10b981" }}
                          >
                            Project Cost: {formatQuoteMoney(secTotal, quoteCurrency, usdExchangeRate)}
                          </strong>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: "11.5px" }}
                            onClick={() => addAreaRow(areaIdx, 0)}
                            title="Insert row at top of this Bay"
                          >
                            + Top Row
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: "11.5px" }}
                            onClick={() => addAreaRow(areaIdx)}
                          >
                            + Add Row
                          </button>
                          <button
                            type="button"
                            className="btn-row-insert"
                            onClick={() => addAreaSection(areaIdx)}
                            title="Insert new Bay section above"
                          >
                            +Bay ↑
                          </button>
                          <button
                            type="button"
                            className="btn-row-insert"
                            onClick={() => addAreaSection(areaIdx + 1)}
                            title="Insert new Bay section below"
                          >
                            +Bay ↓
                          </button>
                          {areaSections.length > 1 && (
                            <button
                              type="button"
                              className="btn-icon-del"
                              onClick={() => removeAreaSection(areaIdx)}
                              title="Remove Area"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ overflowX: "auto" }}>
                        <table className="area-edit-table">
                          <thead>
                            <tr>
                              <th>SL</th>
                              <th>{isModularCrane(productType) ? "LCS System / Equipment" : isEotSelected ? "EOT Crane / Equipment Option" : "Equipment / Description"}</th>
                              <th style={{ width: "65px" }}>Qty</th>
                              <th style={{ width: "80px" }}>Span</th>
                              <th style={{ width: "80px" }}>Lift Ht</th>
                              <th style={{ width: "80px" }}>Bay Len</th>
                              {customColumns.map((col) => (
                                <th key={col.id} style={{ minWidth: "105px" }}>
                                  <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                                    <span>{col.label}</span>
                                    <button
                                      type="button"
                                      onClick={() => removeCustomColumn(col.id)}
                                      style={{ border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", padding: 0, fontSize: "11px" }}
                                      title="Remove column"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                </th>
                              ))}
                              <th style={{ width: "115px" }}>Unit Price (₹)</th>
                              <th style={{ width: "110px" }}>Total (₹)</th>
                              <th style={{ width: "96px" }} />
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
                                    onChange={(e) =>
                                      updateAreaRow(
                                        areaIdx,
                                        rIdx,
                                        "description",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="Equipment description..."
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    min="1"
                                    className="input-field"
                                    value={r.qty}
                                    onChange={(e) =>
                                      updateAreaRow(
                                        areaIdx,
                                        rIdx,
                                        "qty",
                                        e.target.value,
                                      )
                                    }
                                  />
                                </td>
                                <td>
                                  <input
                                    className="input-field"
                                    value={r.span}
                                    onChange={(e) =>
                                      updateAreaRow(
                                        areaIdx,
                                        rIdx,
                                        "span",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="6.5m"
                                  />
                                </td>
                                <td>
                                  <input
                                    className="input-field"
                                    value={r.liftHeight}
                                    onChange={(e) =>
                                      updateAreaRow(
                                        areaIdx,
                                        rIdx,
                                        "liftHeight",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="6m"
                                  />
                                </td>
                                <td>
                                  <input
                                    className="input-field"
                                    value={r.bayLength}
                                    onChange={(e) =>
                                      updateAreaRow(
                                        areaIdx,
                                        rIdx,
                                        "bayLength",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="13.00"
                                  />
                                </td>
                                {customColumns.map((col) => (
                                  <td key={col.id}>
                                    <input
                                      className="input-field"
                                      value={r.customValues?.[col.id] || ""}
                                      onChange={(e) =>
                                        updateAreaCustomCol(
                                          areaIdx,
                                          rIdx,
                                          col.id,
                                          e.target.value,
                                        )
                                      }
                                      placeholder={col.label}
                                    />
                                  </td>
                                ))}
                                <td>
                                  <input
                                    type="number"
                                    className="input-field"
                                    value={r.unitPrice}
                                    onChange={(e) =>
                                      updateAreaRow(
                                        areaIdx,
                                        rIdx,
                                        "unitPrice",
                                        e.target.value,
                                      )
                                    }
                                  />
                                </td>
                                <td
                                  style={{
                                    fontWeight: 600,
                                    textAlign: "right",
                                  }}
                                >
                                  {formatQuoteMoney((r.qty || 0) * (r.unitPrice || 0), quoteCurrency, usdExchangeRate)}
                                </td>
                                <td>
                                  <div style={{ display: "flex", gap: "3px", justifyContent: "flex-end" }}>
                                    <button
                                      type="button"
                                      className="btn-row-insert"
                                      onClick={() => addAreaRow(areaIdx, rIdx)}
                                      title="Insert row above"
                                    >
                                      +↑
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-row-insert"
                                      onClick={() => addAreaRow(areaIdx, rIdx + 1)}
                                      title="Insert row below"
                                    >
                                      +↓
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-icon-del"
                                      onClick={() => removeAreaRow(areaIdx, rIdx)}
                                      title="Remove row"
                                    >
                                      ✕
                                    </button>
                                  </div>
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
                  <label className="form-label">Discount (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    className="input-field"
                    title="Discount % (0 by default)"
                    placeholder="0"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Markup (%)</label>
                  <div style={{ display: "grid", gridTemplateColumns: "minmax(68px, 1fr) auto", gap: "6px", alignItems: "center" }}>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className="input-field"
                      title="Markup %"
                      placeholder="0"
                      value={markupPercent}
                      onChange={(e) => setMarkupPercent(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ whiteSpace: "nowrap", padding: "8px 12px", fontSize: "0.78rem" }}
                      onClick={() => {
                        const m = Number(markupPercent) || 0;
                        if (m <= 0) {
                          setStatusMessage({ type: "warning", text: "Enter a Markup % greater than 0 before clicking Apply." });
                          return;
                        }
                        if (priceMode === "area") {
                          setAreaSections((prev) =>
                            prev.map((sec) => ({
                              ...sec,
                              rows: (sec.rows || []).map((r) => ({
                                ...r,
                                unitPrice: Math.round((Number(r.unitPrice) || 0) * (1 + m / 100)),
                              })),
                            })),
                          );
                        } else {
                          setItems((prev) =>
                            prev.map((it) => ({
                              ...it,
                              unitPrice: Math.round((Number(it.unitPrice) || 0) * (1 + m / 100)),
                            })),
                          );
                        }
                        setStatusMessage({ type: "success", text: `Applied ${m}% markup to line items.` });
                      }}
                    >
                      Apply
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Packing &amp; Forwarding (₹){quoteCurrency === "USD" && Number(packingForwarding) > 0 ? ` = ${formatQuoteMoney(packingForwarding, "USD", usdExchangeRate)}` : ""}
                  </label>
                  <input
                    type="number"
                    className="input-field"
                    value={packingForwarding}
                    onChange={(e) => setPackingForwarding(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Quotation Currency</label>
                  <select
                    className="select-field"
                    value={quoteCurrency}
                    onChange={(e) => {
                      const nextCur = e.target.value;
                      setQuoteCurrency(nextCur);
                      if (nextCur === "USD") {
                        setGstType("EXPORT");
                        setGstRate(0);
                      } else if (gstType === "EXPORT") {
                        setGstType("CGST+SGST");
                        setGstRate(18);
                      }
                    }}
                  >
                    <option value="INR">Domestic — INR (₹)</option>
                    <option value="USD">International / Export — USD ($)</option>
                  </select>
                </div>
                {quoteCurrency === "USD" && (
                  <div className="form-group">
                    <label className="form-label">Exchange Rate (1 USD = ₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      className="input-field"
                      value={usdExchangeRate}
                      onChange={(e) => setUsdExchangeRate(e.target.value)}
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">GST Type</label>
                  <select
                    className="select-field"
                    value={gstType}
                    onChange={(e) => setGstType(e.target.value)}
                  >
                    <option value="CGST+SGST">CGST + SGST (Maharashtra)</option>
                    <option value="IGST">IGST (Out of State)</option>
                    <option value="EXPORT">Export / Zero-Rated (0% GST)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GST % &amp; Validity</label>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "8px",
                    }}
                  >
                    <input
                      type="number"
                      className="input-field"
                      value={gstRate}
                      onChange={(e) => setGstRate(e.target.value)}
                    />
                    <input
                      type="number"
                      className="input-field"
                      value={validityDays}
                      onChange={(e) => setValidityDays(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="totals-summary">
                <div className="summary-line">
                  <span>Basic Project Cost:</span>
                  <strong>{formatQuoteMoney(subtotal, quoteCurrency, usdExchangeRate)}</strong>
                </div>
                {discountAmount > 0 && (
                  <div className="summary-line" style={{ color: "#10b981" }}>
                    <span>Discount ({discountRate}%):</span>
                    <strong>- {formatQuoteMoney(discountAmount, quoteCurrency, usdExchangeRate)}</strong>
                  </div>
                )}
                {Number(packingForwarding) > 0 && (
                  <div className="summary-line">
                    <span>Packing &amp; Forwarding:</span>
                    <strong>{formatQuoteMoney(packingForwarding, quoteCurrency, usdExchangeRate)}</strong>
                  </div>
                )}
                {Number(gstAmount) > 0 && (
                  <div className="summary-line">
                    <span>
                      {gstType} ({gstRate}%):
                    </span>
                    <strong>{formatQuoteMoney(gstAmount, quoteCurrency, usdExchangeRate)}</strong>
                  </div>
                )}
                <div className="summary-line grand">
                  <span>{quoteCurrency === "USD" ? "Grand Total (USD):" : "Grand Total (Incl. GST):"}</span>
                  <strong>{formatQuoteMoney(grandTotal, quoteCurrency, usdExchangeRate)}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="info-card">
            <h3>
              Step {isService ? 2 : 3}B: Payment Terms, Delivery, Signatories &amp; ANNEXURE-STC
            </h3>

            <div className="form-row-2" style={{ marginBottom: "12px" }}>
              <div className="form-group">
                <label className="form-label">
                  Payment Terms Preset (Multi-Option)
                </label>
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
                  style={{ marginTop: "6px" }}
                  value={paymentTerm}
                  onChange={(e) => setPaymentTerm(e.target.value)}
                  placeholder="Edit payment terms..."
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Delivery Period / Days (Preset &amp; Editable)
                </label>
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
                  style={{ marginTop: "6px" }}
                  value={deliveryTerm}
                  onChange={(e) => setDeliveryTerm(e.target.value)}
                  placeholder="e.g. 4 weeks (30 days) from PO..."
                />
              </div>
            </div>

            <div className="form-row-3" style={{ marginBottom: "12px" }}>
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

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "6px",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <span
                style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}
              >
                Scope of Supply (Our Scope &amp; Customer Scope)
              </span>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "11.5px", padding: "5px 10px" }}
                  onClick={() => {
                    setSupplierScope(DEFAULT_SUPPLIER_SCOPE);
                    setCustomerScope(DEFAULT_CUSTOMER_SCOPE);
                    setStatusMessage({
                      type: "info",
                      text: "✅ Restored Standard Scope of Supply (Our Scope & Customer Scope).",
                    });
                  }}
                  title="Restore standard Our Scope & Customer Scope"
                >
                  ↺ Standard Scope
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "11.5px", padding: "5px 10px" }}
                  onClick={() => handleScopePasteClick("both")}
                  onPaste={(e) => handleScopePasteEvent(e, "both")}
                  title="Copy 1-col or 2-col (Our Scope | Customer Scope) rows from Excel and click here"
                >
                  📋 Paste Scope Excel
                </button>
              </div>
            </div>
            {showScopePasteBox && (
              <textarea
                autoFocus
                rows={3}
                className="input-field"
                style={{ marginBottom: "10px", fontSize: "12px" }}
                placeholder="Browser blocked direct clipboard read. Press Ctrl+V here to paste your copied Scope Excel table..."
                onPaste={(e) => handleScopePasteEvent(e, "both")}
                onBlur={() => setShowScopePasteBox(false)}
              />
            )}

            <div className="form-row-2">
              <div className="form-group">
                {shareModalError && (
                  <div
                    role="alert"
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      background: "rgba(239, 68, 68, 0.12)",
                      border: "1px solid rgba(239, 68, 68, 0.45)",
                      color: "#ef4444",
                      fontSize: "12.5px",
                      fontWeight: 600,
                    }}
                  >
                    ⚠️ {shareModalError}
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "4px",
                  }}
                >
                  <label className="form-label" style={{ marginBottom: 0 }}>
                    Our Scope
                  </label>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: "11px", padding: "2px 8px" }}
                    onClick={() => handleScopePasteClick("supplier")}
                  >
                    📋 Paste
                  </button>
                </div>
                <textarea
                  className="input-field textarea-field"
                  rows={4}
                  value={supplierNotes}
                  onChange={(e) => setSupplierScope(e.target.value)}
                  onPaste={(e) => handleScopePasteEvent(e, "supplier")}
                />
                {scopeDetails && <p className="scope-hint">{scopeDetails}</p>}
              </div>
              <div className="form-group">
                {shareModalError && (
                  <div
                    role="alert"
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      background: "rgba(239, 68, 68, 0.12)",
                      border: "1px solid rgba(239, 68, 68, 0.45)",
                      color: "#ef4444",
                      fontSize: "12.5px",
                      fontWeight: 600,
                    }}
                  >
                    ⚠️ {shareModalError}
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "4px",
                  }}
                >
                  <label className="form-label" style={{ marginBottom: 0 }}>
                    Customer Scope (Note)
                  </label>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: "11px", padding: "2px 8px" }}
                    onClick={() => handleScopePasteClick("customer")}
                  >
                    📋 Paste
                  </button>
                </div>
                <textarea
                  className="input-field textarea-field"
                  rows={4}
                  value={customerScope}
                  onChange={(e) => setCustomerScope(e.target.value)}
                  onPaste={(e) => handleScopePasteEvent(e, "customer")}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">
                General Terms &amp; Conditions (ANNEXURE-STC)
              </label>
              <textarea
                className="input-field textarea-field"
                rows={5}
                value={commercialTerms}
                onChange={(e) => setCommercialTerms(e.target.value)}
              />
            </div>

            <div className="wizard-nav-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={goPrevStep}
              >
                {isService ? "← Back: RFQ & customer" : "← Back: Technical & Costing"}
              </button>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={isSaving}
                  onClick={handleSaveQuotation}
                >
                  💾 Save Draft
                </button>
                <button
                  type="button"
                  className="submit-btn"
                  style={{ width: "auto", padding: "11px 24px" }}
                  onClick={goNextStep}
                >
                  Next: Final Full Quotation →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── WIZARD STEP 4: FINAL FULL QUOTATION (SAVE + PRINT/PDF) ── */}
      {subTab === "builder" && step === 4 && (
        <div>
          <div
            className="no-print"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              marginBottom: "16px",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                display: "flex",
                gap: "16px",
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={includeIntroPage}
                  onChange={(e) => setIncludeIntroPage(e.target.checked)}
                />
                Include Intro Page (Page 1)
              </label>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={includeProductGalleryPage}
                  onChange={(e) =>
                    setIncludeProductGalleryPage(e.target.checked)
                  }
                />
                Include Product Showcase Page (Page 2)
              </label>
              {!servicePreview && <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={showDiagramInOffer}
                  onChange={(e) => setShowDiagramInOffer(e.target.checked)}
                />
                Show Schematic Diagram
              </label>}
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={salesSignoffAllPages}
                  onChange={(e) => {
                    setSalesSignoffAllPages(e.target.checked);
                    setSalesSignoffPages({});
                  }}
                />
                Sales Dept Signoff on Every Page
              </label>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => navigateToStep(3)}
              >
                ← Edit Commercials
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={isSaving}
                onClick={handleSaveQuotation}
              >
                {isSaving ? "Saving..." : "💾 Save Draft"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handlePrintWithQuoteTitle}
              >
                🖨️ Print / Save as PDF
              </button>
              <WordDownloadButton
                name={previewData.quoteNumber}
                getSheet={() => {
                  fitTechnicalAnnexures(printSheetRef.current);
                  return printSheetRef.current;
                }}
              />
              <button
                type="button"
                className="submit-btn"
                style={{ width: "auto", padding: "10px 20px" }}
                onClick={openShareModal}
              >
                📧 Send / Share Quotation
              </button>
            </div>
          </div>

          {showShareModal && (
            <div
              className="no-print modal-backdrop"
              onClick={() => setShowShareModal(false)}
            >
              <div
                className="share-modal-card"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="card-head-row" style={{ marginBottom: "12px" }}>
                  <h3 style={{ margin: 0 }}>
                    📧 Send / Share Quotation via Email
                  </h3>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setShowShareModal(false)}
                  >
                    ✕ Close
                  </button>
                </div>

                <div
                  className="alert-box alert-info"
                  style={{ marginBottom: "12px", fontSize: "12px" }}
                >
                  Step 1: Click{" "}
                  <strong>Save PDF ({previewData.quoteNumber}.pdf)</strong>{" "}
                  below, then click <strong>Open Email Draft</strong> and attach
                  the saved PDF.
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
                    <label className="form-label">
                      CC{leadOwner ? ` (Lead Owner: ${leadOwner})` : ""}
                    </label>
                    <input
                      className="input-field"
                      value={mailCc}
                      onChange={(e) => setMailCc(e.target.value)}
                    />
                    <div
                      style={{
                        display: "flex",
                        gap: "6px",
                        marginTop: "5px",
                        flexWrap: "wrap",
                      }}
                    >
                      {[
                        "sales1@malgudicranes.com",
                        "sales2@malgudicranes.com",
                      ].map((addr) => {
                        const active = mailCc.toLowerCase().includes(addr);
                        return (
                          <button
                            key={addr}
                            type="button"
                            className="btn-secondary"
                            style={{
                              fontSize: "11px",
                              padding: "3px 8px",
                              background: active ? "#dbeafe" : undefined,
                              borderColor: active ? "#2563eb" : undefined,
                              color: active ? "#1d4ed8" : undefined,
                            }}
                            onClick={() => {
                              const list = mailCc
                                .split(/[;,]/)
                                .map((s) => s.trim())
                                .filter(Boolean);
                              const next = active
                                ? list.filter((x) => x.toLowerCase() !== addr)
                                : [...list, addr];
                              setMailCc(next.join("; "));
                            }}
                          >
                            {active ? "✓ " : "+ "}
                            {addr.split("@")[0]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      BCC (Default: Sales Mail)
                    </label>
                    <input
                      className="input-field"
                      value={mailBcc}
                      onChange={(e) => setMailBcc(e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Email Subject (Includes Quotation No.)
                  </label>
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

                {shareModalError && (
                  <div
                    role="alert"
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      background: "rgba(239, 68, 68, 0.12)",
                      border: "1px solid rgba(239, 68, 68, 0.45)",
                      color: "#ef4444",
                      fontSize: "12.5px",
                      fontWeight: 600,
                    }}
                  >
                    ⚠️ {shareModalError}
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    justifyContent: "flex-end",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      navigator.clipboard?.writeText(mailBody);
                      setStatusMessage({
                        type: "info",
                        text: "Email body copied to clipboard.",
                      });
                    }}
                  >
                    📋 Copy Body
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handlePrintWithQuoteTitle}
                  >
                    📄 Save PDF ({previewData.quoteNumber}.pdf)
                  </button>
                  <button
                    type="button"
                    className="submit-btn"
                    style={{ width: "auto", padding: "10px 20px" }}
                    disabled={isPreparingEmail || isSaving}
                    onClick={handleLaunchEmailDraft}
                  >
                    {isPreparingEmail
                      ? "⏳ Generating PDF & Attaching..."
                      : "✉️ Auto-Attach PDF & Open Outlook Draft"}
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

          {/* Screenshot Drop / Paste / Upload Bar for Showcase Image */}
          {includeProductGalleryPage && (
            <div className="no-print image-drop-bar">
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
                    style={{
                      marginTop: "4px",
                      padding: "4px 8px",
                      fontSize: "11.5px",
                    }}
                    value={galleryCaption}
                    onChange={(e) => setGalleryCaption(e.target.value)}
                    placeholder="Edit showcase caption..."
                  />
                </div>
                <div
                  style={{ display: "flex", gap: "6px", alignItems: "center" }}
                >
                  <label
                    className="btn-secondary"
                    style={{
                      fontSize: "11.5px",
                      padding: "5px 10px",
                      cursor: "pointer",
                    }}
                  >
                    Change
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) =>
                        readImageFile(e.target.files?.[0], setGalleryImageUrl)
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: "11.5px", padding: "5px 8px" }}
                    onClick={() => setGalleryImageUrl(defaultGallery)}
                    title="Reset showcase image"
                  >
                    ↺
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Authorized Signature Bar (Upload / Paste / Apply to All Pages) */}
          <div className="no-print image-drop-bar">
            <div
              className="image-drop-zone"
              tabIndex={0}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                readImageFile(e.dataTransfer.files?.[0], updateSignatureImage);
              }}
              onPaste={(e) => handleImagePaste(e, updateSignatureImage)}
              style={{ borderColor: "#0f766e", background: "rgba(15, 118, 110, 0.05)" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1, minWidth: 0 }}>
                <strong>✍️ Authorized Signature</strong>
                {signatureImageUrl ? (
                  <img
                    src={signatureImageUrl}
                    alt="Signature preview"
                    style={{
                      maxHeight: "32px",
                      maxWidth: "120px",
                      objectFit: "contain",
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "4px",
                      padding: "2px 6px",
                    }}
                  />
                ) : (
                  <span style={{ color: "#64748b", fontSize: "11.5px" }}>
                    Upload / paste signature, or click "+ Insert Signature" on any page
                  </span>
                )}
              </div>
              <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                <input
                  ref={signatureInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    readImageFile(e.target.files?.[0], updateSignatureImage);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "11.5px", padding: "5px 10px" }}
                  onClick={() => signatureInputRef.current?.click()}
                >
                  {signatureImageUrl ? "Change Signature" : "Upload Signature"}
                </button>
                {signatureImageUrl && (
                  <>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{
                        fontSize: "11.5px",
                        padding: "5px 10px",
                        background: signatureAllPages ? "#dcfce7" : undefined,
                        borderColor: signatureAllPages ? "#16a34a" : undefined,
                        color: signatureAllPages ? "#15803d" : undefined,
                      }}
                      onClick={() => {
                        setSignatureAllPages(true);
                        setSignaturePages({});
                      }}
                    >
                      ✓ Insert on All Pages
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: "11.5px", padding: "5px 10px" }}
                      onClick={() => {
                        setSignatureAllPages(false);
                        setSignaturePages({});
                      }}
                    >
                      Remove from All Pages
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: "11.5px", padding: "5px 8px" }}
                      onClick={() => {
                        updateSignatureImage("");
                        setSignatureAllPages(false);
                        setSignaturePages({});
                      }}
                      title="Clear saved signature image"
                    >
                      ✕
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="print-sheet" ref={printSheetRef}>
            {includeIntroPage && (
              <div className="print-intro-page print-page-bordered">
                <div className="intro-top-bar">
                  <div className="intro-logo-wrap">
                    {renderCompanyLetterhead()}
                  </div>
                  <div className="intro-address">
                    <div>{companyAddress}</div>
                    <div style={{ marginTop: "4px", fontWeight: 600 }}>
                      {previewData.quoteDate}
                    </div>
                  </div>
                </div>

                <div className="intro-company-banner">{companyName}</div>
                <div
                  style={{
                    fontSize: "11px",
                    color: "#4b5563",
                    marginBottom: "14px",
                  }}
                >
                  {[companyAddress, companyContact].filter(Boolean).join(" | ")}
                </div>

                {isMalgudi && !profile.introduction ? (
                  <>
                    <h3 className="intro-heading">INTRODUCTION</h3>
                    <p className="intro-para">
                      <strong>Malgudi Cranes and Equipments Pvt. Ltd.</strong>,
                      established in 2003 (formerly known as Malgudi
                      Associates), is a trusted name in the field of lifting and
                      material handling solutions. With over two decades of
                      expertise, we have evolved into a precision-driven
                      manufacturer and supplier, committed to delivering safe,
                      reliable, and efficient crane systems tailored to
                      industrial needs.
                    </p>

                    <div className="intro-two-col">
                      <div>
                        <h4 className="intro-subheading">
                          Our Product Portfolio Includes:
                        </h4>
                        <ul className="intro-list">
                          <li>EOT Cranes (Single / Double Girder)</li>
                          <li>Jib Cranes (Pillar / Wall Mounted)</li>
                          <li>Goliath &amp; Gantry Cranes</li>
                          <li>
                            Underslung Cranes, LCS Modular Systems,
                            Manipulators
                          </li>
                          <li>Customized Material Handling Solutions</li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="intro-subheading">
                          Each of Our Solutions is Backed By:
                        </h4>
                        <ul className="intro-list">
                          <li>
                            ✔ Precision engineering and adherence to IS/ISO
                            standards.
                          </li>
                          <li>
                            ✔ In-house design &amp; fabrication capabilities.
                          </li>
                          <li>
                            ✔ Comprehensive installation, testing, and
                            commissioning support.
                          </li>
                          <li>
                            ✔ Commitment to after-sales service and AMC support.
                          </li>
                        </ul>
                      </div>
                    </div>

                    <p className="intro-para">
                      We assure you of our dedication to quality, safety, and
                      timely delivery, while ensuring value-driven solutions
                      aligned with your operational requirements.
                    </p>

                    <h3 className="intro-heading" style={{ marginTop: "16px" }}>
                      Our Success Story
                    </h3>
                    <p className="intro-para">
                      Founded in 2003 as M/s Malgudi Associates, we began our
                      journey with a vision to serve industries with innovative
                      lifting and material handling systems. In 2023, we
                      transformed into{" "}
                      <strong>Malgudi Cranes &amp; Equipment Pvt. Ltd.</strong>,
                      strengthening our presence as a registered MSME (Udyam
                      Reg. No.: <strong>UDYAM-MH-26-0869153</strong>) and
                      expanding our offerings with advanced technologies.
                    </p>

                    <h4 className="intro-subheading">
                      Over the Years, We Have:
                    </h4>
                    <ul className="intro-list">
                      <li>
                        Successfully delivered cranes and hoists across multiple
                        industries.
                      </li>
                      <li>
                        Built long-standing relationships with clients through
                        service reliability.
                      </li>
                      <li>
                        Established a skilled engineering and service team to
                        ensure end-to-end execution.
                      </li>
                      <li>
                        Achieved compliance with statutory registrations (Udyam,
                        GST, PAN, ESIC).
                      </li>
                    </ul>

                    <p className="intro-quote">
                      Our growth story reflects our dedication to engineering
                      excellence, safety, and customer satisfaction.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="intro-heading">Introduction</h3>
                    <p
                      className="intro-para"
                      style={{ whiteSpace: "pre-wrap" }}
                    >
                      {profile.introduction ||
                        "Sample introduction. Add your company background and capabilities in Company Settings."}
                    </p>
                  </>
                )}

                {renderQuotationFooter("intro")}
              </div>
            )}

            {includeProductGalleryPage && (
              <div className="print-gallery-page print-page-bordered">
                <div className="print-letterhead print-letterhead-compact">
                  <div className="print-letterhead-brand">
                    {renderCompanyLetterhead()}
                  </div>
                  <div
                    className="print-letterhead-addr"
                    style={{ fontSize: "9.5px" }}
                  >
                    {compactCompanyContact && (
                      <div>{compactCompanyContact}</div>
                    )}
                    <div>
                      Offer Ref: <strong>{previewData.quoteNumber}</strong>
                    </div>
                  </div>
                </div>

                <h4
                  style={{
                    textAlign: "center",
                    color: "#1e3a8a",
                    margin: "8px 0 6px",
                    fontSize: "14px",
                    letterSpacing: "0.5px",
                  }}
                >
                  OUR PRODUCTS &amp; MANUFACTURING SHOWCASE
                </h4>
                <p
                  style={{
                    textAlign: "center",
                    fontSize: "11px",
                    color: "#475569",
                    margin: "0 0 10px",
                  }}
                >
                  {galleryCaption}
                </p>

                <div
                  className="print-gallery-img-wrap"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    readImageFile(
                      e.dataTransfer.files?.[0],
                      setGalleryImageUrl,
                    );
                  }}
                >
                  {galleryImageUrl && (
                    <img
                      src={galleryImageUrl}
                      alt="Company products showcase"
                      className="print-gallery-img"
                    />
                  )}
                </div>

                {renderQuotationFooter("gallery")}
              </div>
            )}

            <div className="print-main-offer-page print-page-bordered">
              <div className="print-letterhead">
                <div className="print-letterhead-brand">
                  {renderCompanyLetterhead()}
                </div>
                <div className="print-letterhead-addr">
                  <div
                    style={{
                      fontWeight: 700,
                      color: "#1e3a8a",
                      fontSize: "12px",
                    }}
                  >
                    {companyName}
                  </div>
                  <div>
                    {[companyAddress, registration].filter(Boolean).join(" | ")}
                  </div>
                  {companyContact && <div>{companyContact}</div>}
                </div>
              </div>

              <div className="print-quotation-title-banner">
                <div className="print-quotation-heading">QUOTATION</div>
                <div className="print-quotation-ref-bar">
                  <span>
                    REF: <strong>{previewData.quoteNumber}</strong>
                  </span>
                  <span>
                    Validity: <strong>{previewData.validityDays} Days</strong>
                  </span>
                </div>
              </div>

              <div className="print-customer">
                <div>
                  <strong>To,</strong>
                  <br />
                  <strong>{previewData.customerName}</strong>
                  <br />
                  {previewData.customerAddress && (
                    <div style={{ whiteSpace: "pre-wrap" }}>
                      {previewData.customerAddress}
                    </div>
                  )}
                  <div>
                    {[previewData.customerLocation, previewData.customerState]
                      .filter(Boolean)
                      .join(", ")}
                  </div>
                  {previewData.contactPerson && (
                    <>
                      Kind Attn: {previewData.contactPerson}
                      <br />
                    </>
                  )}
                  {previewData.customerPhone && (
                    <div>
                      Contact:{" "}
                      <a
                        href={`tel:${String(previewData.customerPhone).replace(/\s+/g, "")}`}
                        style={{ color: "#1d4ed8", textDecoration: "none" }}
                      >
                        {previewData.customerPhone}
                      </a>
                    </div>
                  )}
                  {previewData.customerEmail && (
                    <div>
                      Email:{" "}
                      <a
                        href={`mailto:${previewData.customerEmail}`}
                        style={{
                          color: "#1d4ed8",
                          textDecoration: "underline",
                        }}
                      >
                        {previewData.customerEmail}
                      </a>
                    </div>
                  )}
                  {enquiryDate && (
                    <div
                      style={{
                        marginTop: "3px",
                        fontSize: "11.5px",
                        color: "#334155",
                      }}
                    >
                      <strong>Enquiry Date:</strong> {enquiryDate}
                    </div>
                  )}
                </div>
              </div>

              <div
                className="print-subject"
                style={{
                  background: "#eff6ff",
                  borderLeft: "4px solid #1e3a8a",
                  padding: "6px 10px",
                  borderRadius: "4px",
                }}
              >
                <strong>Sub:</strong>{" "}
                <strong style={{ color: "#1e3a8a" }}>{printedSubject}</strong>
              </div>

              <p
                style={{
                  fontSize: "12px",
                  marginBottom: "10px",
                  lineHeight: 1.55,
                }}
              >
                Dear Sir,
                <br />
                We thank you for your enquiry for{" "}
                <strong>{enquirySubject}</strong>. Based on the details of your
                enquiry, we have considered your specific requirements and are
                pleased to submit {servicePreview ? "our service quotation with pricing, scope and terms." : <>our detailed techno-commercial offer as per
                the enclosed <strong>ANNEXURE-1 (TD)</strong> &amp;{" "}
                <strong>ANNEXURE-STC</strong>.</>}
              </p>

              {showDiagramInOffer && (
                <EquipmentDiagram
                  productType={previewData.productType}
                  capacity={
                    parseTechnicalSheets(previewData.technicalSpecsJson)
                      .rfqInputs?.cap ?? calcCap
                  }
                  span={calcSpan}
                  hol={calcHol}
                  hoistMake={calcHoistMake}
                  compact
                />
              )}

              <table className="print-table" style={{ marginTop: "10px" }}>
                <thead>
                  <tr>
                    <th style={{ width: "25%" }}>ANNEXURES</th>
                    <th>DESCRIPTION</th>
                  </tr>
                </thead>
                <tbody>
                  {!servicePreview && <tr>
                    <td>
                      <strong>1. TD</strong>
                    </td>
                    <td>
                      Detailed offer, covering technical details (
                      {previewData.productType})
                    </td>
                  </tr>}
                  <tr>
                    <td>
                      <strong>{servicePreview ? 1 : 2}. PRICE &amp; STC</strong>
                    </td>
                    <td>
                      Commercial Price Schedule, Scope of Supply &amp; General
                      Standard Terms and Conditions
                    </td>
                  </tr>
                </tbody>
              </table>

              <p
                style={{
                  fontSize: "11.5px",
                  marginTop: "12px",
                  lineHeight: 1.5,
                }}
              >
                {servicePreview ? "The price schedule and terms form part of this service quotation." : "The above two Annexures form an integral part of our offer."} We
                shall be at your disposal for any technical / commercial
                clarification and/or information with respect to this offer.
              </p>

              <div className="print-sales-signoff">
                <div>Thank you,</div>
                <div>Yours truly,</div>
                {renderSignoffSignature("main-offer")}
                <div className="print-sales-company">{companyName}</div>
                <div className="print-sales-dept">SALES DEPARTMENT</div>
                {companyContact && <div>{companyContact}</div>}
              </div>
              {renderQuotationFooter("main-offer", { skipInlineSignoff: true })}
            </div>

            {printTechnicalSheets.map((sheet, index) => (
              <React.Fragment key={index}>
                <div className="print-tech-page print-page-bordered">
                  <div className="print-letterhead print-letterhead-compact">
                    <div className="print-letterhead-brand">
                      {renderCompanyLetterhead()}
                    </div>
                    <div
                      className="print-letterhead-addr"
                      style={{ fontSize: "9.5px" }}
                    >
                      {compactCompanyContact && (
                        <div>{compactCompanyContact}</div>
                      )}
                      <div>
                        REF: <strong>{previewData.quoteNumber}</strong> | Date:{" "}
                        {previewData.quoteDate}
                      </div>
                    </div>
                  </div>
                  <h4
                    style={{
                      marginTop: "6px",
                      marginBottom: "6px",
                      padding: "6px 10px",
                      background: "#eff6ff",
                      borderLeft: "4px solid #1e3a8a",
                      color: "#1e3a8a",
                      borderRadius: "4px",
                      fontWeight: 800,
                    }}
                  >
                    ANNEXURE – 1
                    {printTechnicalSheets.length > 1 ? `.${index + 1}` : ""} :
                    TECHNICAL SPECIFICATIONS (
                    {sheet.title.trim() || `Technical Sheet ${index + 1}`})
                  </h4>
                  {renderTechnicalTable(sheet)}
                  <div
                    className="print-annexure-images"
                    style={{
                      "--annexure-image-height": (
                        sheet.requirements ?? [sheet]
                      ).some((entry) => entry.specs.length > 17)
                        ? "50mm"
                        : "68mm",
                    }}
                  >
                    {(sheet.requirements ?? [sheet]).flatMap(
                      (requirement, imageIndex) => {
                        const imgs = [
                          ...(requirement.image ? [requirement.image] : []),
                          ...(Array.isArray(requirement.extraImages) ? requirement.extraImages : []),
                        ];
                        return imgs.map((imgSrc, subIdx) => (
                          <figure key={`${imageIndex}-${subIdx}`}>
                            {sheet.requirements && subIdx === 0 && (
                              <figcaption>
                                {imageIndex === 0
                                  ? "Requirement 1"
                                  : requirement.title ||
                                    `Requirement ${imageIndex + 1}`}
                              </figcaption>
                            )}
                            <img
                              src={imgSrc}
                              alt="Technical annexure reference"
                            />
                          </figure>
                        ));
                      },
                    )}
                    {!isHoistPrint &&
                      isKbkOffer &&
                      previewTechnical.includeKbkReferencePhoto === true &&
                      index === 0 && (
                        <figure>
                          <img
                            src={previewTechnical.kbkReferenceImage || "/kbk-installation-reference.png"}
                            alt="Installed LCS crane system"
                          />
                          <figcaption>
                            <center></center>
                          </figcaption>
                        </figure>
                      )}
                    {!isHoistPrint &&
                      isKbkOffer &&
                      previewTechnical.includeKbkSupportPhoto === true &&
                      index === 0 && (
                        <figure>
                          <img
                            src={previewTechnical.kbkSupportImage || "/lcs-support-structure.png"}
                            alt="LCS Support Structure"
                          />
                        </figure>
                      )}
                  </div>
                  {renderQuotationFooter(`tech-${index}`)}
                </div>
              </React.Fragment>
            ))}

            {(() => {
              const renderScopeAndFooter = (pageKey) => (
                <>
                  <div className="print-scope-sections">
                    <div>
                      <h4>OUR SCOPE</h4>
                      <pre className="print-pre">
                        {previewData.supplierScope}
                      </pre>
                      {runwayScopeText && (
                        <p className="print-pre">
                          <strong>Runway supply (Included):</strong>{" "}
                          {runwayScopeText}
                        </p>
                      )}
                    </div>
                    <div>
                      <h4>NOTE (CUSTOMER SCOPE)</h4>
                      <pre className="print-pre">
                        {previewData.customerScope}
                      </pre>
                    </div>
                  </div>
                  {renderQuotationFooter(pageKey)}
                </>
              );

              if (
                priceMode === "multi" &&
                Array.isArray(areaSections) &&
                areaSections.length > 0
              ) {
                const measured =
                  bayPageSizes.reduce((sum, count) => sum + count, 0) === areaSections.length;
                let nextBay = 0;
                const bayChunks = (measured ? bayPageSizes : [areaSections.length]).map((count) => {
                  nextBay += count;
                  return areaSections.slice(nextBay - count, nextBay);
                });
                return bayChunks.map((chunk, chunkIdx) => {
                  const isFirst = chunkIdx === 0;
                  const isLast = chunkIdx === bayChunks.length - 1;
                  return (
                    <div
                      key={`multi-comm-${chunkIdx}`}
                      className="print-commercial-page print-bay-page print-page-bordered"
                    >
                      {renderCommercialLetterhead()}
                      <h4 style={{ marginTop: "6px" }}>
                        SCOPE &amp; COMMERCIAL PRICE SCHEDULE
                        {!isFirst ? " (Contd.)" : ""}
                      </h4>
                      {isFirst && commercialScreenshotUrl && (
                        <div
                          className="print-product-image-box"
                          style={{ marginBottom: "8px" }}
                        >
                          <img
                            src={commercialScreenshotUrl}
                            alt="Commercial Schedule"
                            style={{
                              width: "100%",
                              maxHeight: "150mm",
                              objectFit: "contain",
                            }}
                          />
                        </div>
                      )}
                      <div>
                        {chunk.map((sec, aIdx) => {
                          const secTotal = sec.rows.reduce(
                            (s, r) => s + (r.qty || 0) * (r.unitPrice || 0),
                            0,
                          );
                          return (
                            <table
                              key={aIdx}
                              className="print-table print-multi-area-table"
                              style={{ marginBottom: "8px" }}
                            >
                              <thead>
                                <tr>
                                  <th
                                    colSpan={9 + customColumns.length}
                                    style={{
                                      textAlign: "center",
                                      background: "#ffffff",
                                      color: "#0f172a",
                                      fontWeight: 800,
                                      fontSize: "11.5px",
                                    }}
                                  >
                                    {sec.areaName}
                                  </th>
                                </tr>
                                <tr className="print-commercial-heading">
                                  <th style={{ width: "5%" }}>SL NO</th>
                                  <th>{isKbkOffer ? "LCS System / Option" : isEotSelected ? "EOT Crane Option" : "Equipment / Description"}</th>
                                  <th
                                    style={{ width: "7%", textAlign: "center" }}
                                  >
                                    Qty
                                  </th>
                                  <th
                                    style={{ width: "6%", textAlign: "center" }}
                                  >
                                    UOM
                                  </th>
                                  <th
                                    style={{ width: "8%", textAlign: "center" }}
                                  >
                                    Span (mtr)
                                  </th>
                                  <th
                                    style={{ width: "8%", textAlign: "center" }}
                                  >
                                    Lift Ht (mtr)
                                  </th>
                                  <th
                                    style={{ width: "8%", textAlign: "center" }}
                                  >
                                    Bay Len
                                  </th>
                                  {customColumns.map((col) => (
                                    <th key={col.id} style={{ textAlign: "center" }}>
                                      {col.label}
                                    </th>
                                  ))}
                                  <th
                                    style={{ width: "13%", textAlign: "right" }}
                                  >
                                    {previewCurrency === "USD" ? "Unit price (USD)" : "Unit price (Rs.)"}
                                  </th>
                                  <th
                                    style={{ width: "13%", textAlign: "right" }}
                                  >
                                    {previewCurrency === "USD" ? "Total Price (USD)" : "Total Price (Rs.)"}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {sec.rows.map((r, rIdx) => (
                                  <tr key={rIdx}>
                                    <td style={{ textAlign: "center" }}>
                                      {rIdx + 1}
                                    </td>
                                    <td>{r.description}</td>
                                    <td
                                      style={{
                                        textAlign: "center",
                                        fontWeight: 600,
                                      }}
                                    >
                                      {r.qty}
                                    </td>
                                    <td
                                      style={{
                                        textAlign: "center",
                                        fontWeight: 600,
                                      }}
                                    >
                                      {r.uom || "NOS"}
                                    </td>
                                    <td style={{ textAlign: "center" }}>
                                      {r.span || "-"}
                                    </td>
                                    <td style={{ textAlign: "center" }}>
                                      {r.liftHeight || "-"}
                                    </td>
                                    <td style={{ textAlign: "center" }}>
                                      {r.bayLength || "-"}
                                    </td>
                                    {customColumns.map((col) => (
                                      <td key={col.id} style={{ textAlign: "center" }}>
                                        {r.customValues?.[col.id] || "-"}
                                      </td>
                                    ))}
                                    <td style={{ textAlign: "right" }}>
                                      {fmtPreviewMoney(r.unitPrice)}
                                    </td>
                                    <td
                                      style={{
                                        textAlign: "right",
                                        fontWeight: 600,
                                      }}
                                    >
                                      {fmtPreviewMoney(
                                        (r.qty || 0) * (r.unitPrice || 0),
                                      )}
                                    </td>
                                  </tr>
                                ))}
                                <tr
                                  className="print-project-cost"
                                  style={{ fontWeight: 700 }}
                                >
                                  <td
                                    colSpan={8 + customColumns.length}
                                    style={{ textAlign: "center" }}
                                  >
                                    PROJECT COST
                                  </td>
                                  <td style={{ textAlign: "right" }}>
                                    {fmtPreviewMoney(secTotal)}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          );
                        })}
                        {isLast && (
                          <table className="print-table print-bay-totals">
                            <tbody>
                              <tr className="print-project-cost">
                                <td
                                  style={{ textAlign: "right", width: "78%" }}
                                >
                                  <strong>
                                    COMBINED PROJECT COST (Basic Ex-Works)
                                  </strong>
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <strong>
                                    {fmtPreviewMoney(previewData.subtotal)}
                                  </strong>
                                </td>
                              </tr>
                              {Number(previewData.discountAmount) > 0 && (
                                <tr>
                                  <td style={{ textAlign: "right" }}>
                                    Less: Discount ({previewData.discountPercent}%)
                                  </td>
                                  <td style={{ textAlign: "right" }}>
                                    - {fmtPreviewMoney(previewData.discountAmount)}
                                  </td>
                                </tr>
                              )}
                              {Number(previewData.packingForwarding) > 0 && (
                                <tr>
                                  <td style={{ textAlign: "right" }}>
                                    Packing &amp; Forwarding
                                  </td>
                                  <td style={{ textAlign: "right" }}>
                                    {fmtPreviewMoney(previewData.packingForwarding)}
                                  </td>
                                </tr>
                              )}
                              {Number(previewData.gstAmount) > 0 && Number(previewData.gstRate) > 0 && (
                                <tr>
                                  <td style={{ textAlign: "right" }}>
                                    {previewData.gstType} @ {previewData.gstRate}%
                                  </td>
                                  <td style={{ textAlign: "right" }}>
                                    {fmtPreviewMoney(previewData.gstAmount)}
                                  </td>
                                </tr>
                              )}
                              <tr
                                style={{
                                  background: "#f3f4f6",
                                  fontWeight: 700,
                                }}
                              >
                                <td style={{ textAlign: "right" }}>
                                  {previewCurrency === "USD" ? "GRAND TOTAL (USD)" : "GRAND TOTAL (Incl. GST)"}
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  {fmtPreviewMoney(previewData.grandTotal)}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        )}
                      </div>
                      {isLast
                        ? renderScopeAndFooter(`commercial-bay-${chunkIdx}`)
                        : renderQuotationFooter(`commercial-bay-${chunkIdx}`)}
                    </div>
                  );
                });
              }

              const distinctAreas = [];
              printCommercialItems.forEach((it) => {
                if (it.area && !distinctAreas.includes(it.area))
                  distinctAreas.push(it.area);
              });
              const itemChunks = [];
              if (distinctAreas.length >= 4) {
                const splitArea = distinctAreas[3];
                const splitIdx = printCommercialItems.findIndex(
                  (it) => it.area === splitArea,
                );
                if (splitIdx > 0) {
                  itemChunks.push(printCommercialItems.slice(0, splitIdx));
                  itemChunks.push(printCommercialItems.slice(splitIdx));
                } else {
                  itemChunks.push(printCommercialItems);
                }
              } else {
                itemChunks.push(printCommercialItems);
              }

              let runningIdx = 0;
              return itemChunks.map((chunkItems, chunkIdx) => {
                const isFirst = chunkIdx === 0;
                const isLast = chunkIdx === itemChunks.length - 1;
                const startIdx = runningIdx;
                runningIdx += chunkItems.length;
                return (
                  <div
                    key={`single-comm-${chunkIdx}`}
                    className="print-commercial-page print-page-bordered"
                  >
                    {renderCommercialLetterhead()}
                    <h4 style={{ marginTop: "6px" }}>
                      SCOPE &amp; COMMERCIAL PRICE SCHEDULE
                      {!isFirst ? " (Contd.)" : ""}
                    </h4>
                    {isFirst && commercialScreenshotUrl && (
                      <div
                        className="print-product-image-box"
                        style={{ marginBottom: "8px" }}
                      >
                        <img
                          src={commercialScreenshotUrl}
                          alt="Commercial Schedule"
                          style={{
                            width: "100%",
                            maxHeight: "150mm",
                            objectFit: "contain",
                          }}
                        />
                      </div>
                    )}
                    <table className="print-table">
                      <thead>
                        <tr className="print-commercial-heading">
                          <th style={{ width: "8%" }}>Sr. No.</th>
                          <th>Description</th>
                          {commercialColumnsMode !== "simple" && (
                            <>
                              <th>Qty</th>
                              <th>UOM</th>
                            </>
                          )}
                          {customColumns.map((col) => (
                            <th key={col.id}>{col.label}</th>
                          ))}
                          {commercialColumnsMode !== "simple" && (
                            <th style={{ textAlign: "right" }}>{previewCurrency === "USD" ? "Rate (USD)" : "Rate (₹)"}</th>
                          )}
                          <th style={{ textAlign: "right", width: "18%" }}>
                            {commercialColumnsMode === "simple"
                              ? (previewCurrency === "USD" ? "Amount (USD)" : "Amount (₹)")
                              : (previewCurrency === "USD" ? "Total (USD)" : "Total (₹)")}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {chunkItems.map((it, idx) => (
                          <React.Fragment key={startIdx + idx}>
                            {it.area &&
                              it.area !== chunkItems[idx - 1]?.area && (
                                <tr className="technical-scope-row">
                                  <th
                                    colSpan={
                                      (commercialColumnsMode === "simple" ? 3 : 6) + customColumns.length
                                    }
                                  >
                                    {it.area}
                                  </th>
                                </tr>
                              )}
                            <tr>
                              <td>{startIdx + idx + 1}</td>
                              <td>
                                <strong>{it.printName}</strong>
                                {it.description && (
                                  <div
                                    style={{
                                      fontSize: "10.5px",
                                      color: "#4b5563",
                                    }}
                                  >
                                    {it.description}
                                  </div>
                                )}
                              </td>
                              {commercialColumnsMode !== "simple" && (
                                <>
                                  <td>{it.quantity}</td>
                                  <td>{it.unit}</td>
                                </>
                              )}
                              {customColumns.map((col) => (
                                <td key={col.id}>
                                  {it.customValues?.[col.id] || "-"}
                                </td>
                              ))}
                              {commercialColumnsMode !== "simple" && (
                                <td style={{ textAlign: "right" }}>
                                  {fmtPreviewMoney(it.unitPrice)}
                                </td>
                              )}
                              <td style={{ textAlign: "right" }}>
                                {fmtPreviewMoney(
                                  it.lineTotal ?? it.quantity * it.unitPrice,
                                )}
                              </td>
                            </tr>
                          </React.Fragment>
                        ))}
                        {isLast && Number(previewData.packingForwarding) > 0 && (
                          <tr>
                            <td>{startIdx + chunkItems.length + 1}</td>
                            <td>
                              <strong>Packing &amp; Forwarding</strong>
                            </td>
                            {commercialColumnsMode !== "simple" && (
                              <>
                                <td>1</td>
                                <td>LOT</td>
                              </>
                            )}
                            {customColumns.map((col) => (
                              <td key={col.id}>-</td>
                            ))}
                            {commercialColumnsMode !== "simple" && (
                              <td style={{ textAlign: "right" }}>
                                {fmtPreviewMoney(previewData.packingForwarding)}
                              </td>
                            )}
                            <td style={{ textAlign: "right" }}>
                              {fmtPreviewMoney(previewData.packingForwarding)}
                            </td>
                          </tr>
                        )}
                        {isLast && (
                          <>
                            <tr className="print-project-cost">
                              <td
                                colSpan={
                                  (commercialColumnsMode === "simple" ? 2 : 5) + customColumns.length
                                }
                                style={{ textAlign: "right" }}
                              >
                                <strong>PROJECT COST (Basic Ex-Works)</strong>
                              </td>
                              <td style={{ textAlign: "right" }}>
                                <strong>
                                  {fmtPreviewMoney((Number(previewData.subtotal) || 0) + (Number(previewData.packingForwarding) || 0))}
                                </strong>
                              </td>
                            </tr>
                            {Number(previewData.gstAmount) > 0 && Number(previewData.gstRate) > 0 && (
                              <tr>
                                <td
                                  colSpan={
                                    (commercialColumnsMode === "simple" ? 2 : 5) + customColumns.length
                                  }
                                  style={{ textAlign: "right" }}
                                >
                                  {previewData.gstType} @ {previewData.gstRate}%
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  {fmtPreviewMoney(previewData.gstAmount)}
                                </td>
                              </tr>
                            )}
                            <tr
                              style={{ background: "#f3f4f6", fontWeight: 700 }}
                            >
                              <td
                                colSpan={
                                  (commercialColumnsMode === "simple" ? 2 : 5) + customColumns.length
                                }
                                style={{ textAlign: "right" }}
                              >
                                {previewCurrency === "USD" ? "GRAND TOTAL (USD)" : "GRAND TOTAL (Incl. GST)"}
                              </td>
                              <td style={{ textAlign: "right" }}>
                                {fmtPreviewMoney(previewData.grandTotal)}
                              </td>
                            </tr>
                          </>
                        )}
                      </tbody>
                    </table>
                    {isLast
                      ? renderScopeAndFooter(`commercial-${chunkIdx}`)
                      : renderQuotationFooter(`commercial-${chunkIdx}`)}
                  </div>
                );
              });
            })()}
            <div className="print-terms-page print-page-bordered">
              {renderCommercialLetterhead()}
              <h4
                className="print-stc-title"
                style={{
                  background: "#eff6ff",
                  borderLeft: "4px solid #1e3a8a",
                  padding: "5px 10px",
                  color: "#1e3a8a",
                  borderRadius: "4px",
                }}
              >
                Annexure STC — General Terms &amp; Conditions
              </h4>
              <div className="print-stc-customer">
                {previewData.customerName || "Customer Name"}
              </div>
              <dl className="print-stc-details">
                <div>
                  <dt>Customer enquiry date</dt>
                  <dd>{enquiryDate || "Not recorded"}</dd>
                </div>
                <div>
                  <dt>Offer number</dt>
                  <dd>{previewData.quoteNumber}</dd>
                </div>
              </dl>
              <h4 className="print-stc-terms-heading">
                General Terms and Conditions
              </h4>
              <div className="print-terms-copy">
                {formatPaymentTerms(previewData.commercialTerms)
                  .split(/\r?\n/)
                  .filter((line) => line.trim())
                  .map((line, index) => (
                    <p key={index}>{line}</p>
                  ))}
              </div>

              <div className="print-terms-signoff">
                <div className="print-mutual-agreement">
                  <div>
                    <strong>
                      Payment terms to be discussed &amp; mutually agreed
                      between:
                    </strong>
                  </div>
                  <div
                    style={{
                      color: "#b91c1c",
                      fontWeight: 700,
                      marginTop: "3px",
                    }}
                  >
                    {companyName.toUpperCase()}{" "}
                    <span style={{ color: "#0f172a", fontWeight: 500 }}>
                      AND
                    </span>{" "}
                    {String(
                      previewData.customerName || "CUSTOMER",
                    ).toUpperCase()}
                  </div>
                </div>

                <div
                  className="print-sales-signoff"
                  style={{ marginTop: "10px" }}
                >
                  {renderSignoffSignature("terms")}
                  <div className="print-sales-company">{companyName}</div>
                  <div className="print-sales-dept">SALES DEPARTMENT</div>
                  {companyContact && <div>{companyContact}</div>}
                </div>

                <div className="print-footer">
                  <div>
                    <strong>PREPARED BY:</strong>{" "}
                    {preparedBy || previewData.createdBy || userSession.name}
                  </div>
                  {techApprovedBy && (
                    <div>
                      <strong>TECHNICAL APPROVED BY:</strong> {techApprovedBy}
                    </div>
                  )}
                  {quoteApprovedBy && (
                    <div>
                      <strong>QUOTATION APPROVED BY:</strong> {quoteApprovedBy}
                    </div>
                  )}
                </div>
              </div>
              {renderQuotationFooter("terms", { skipInlineSignoff: true })}
            </div>
          </div>
        </div>
      )}

      {/* ── SAVED QUOTATIONS TAB ── */}
      {subTab === "saved" && (() => {
        const sentQuotes = savedQuotes.filter((q) => String(q.status || "").toUpperCase() === "SENT");
        const draftQuotes = savedQuotes.filter((q) => String(q.status || "").toUpperCase() !== "SENT");
        const sharedValue = sentQuotes.reduce((s, q) => s + (Number(q.grandTotal) || 0), 0);
        const seqNums = savedQuotes
          .filter((q) => !isDirectQuotation(q) && (isServiceRole || !isServiceQuoteRecord(q)))
          .map((q) => Number(String(q.quoteNumber || "").match(/^(\d+)/)?.[1]))
          .filter((n) => Number.isFinite(n) && n >= (isServiceRole ? 302 : 610));
        const missingSeqs = [];
        if (seqNums.length >= 2) {
          const minS = Math.min(...seqNums), maxS = Math.max(...seqNums);
          const setS = new Set(seqNums);
          for (let i = minS; i <= maxS; i++) if (!setS.has(i)) missingSeqs.push(i);
        }
        const minSeriesSeq = isServiceRole ? 302 : 610;
        const savedQuoteNums = new Set(savedQuotes.map((q) => normalizeQuoteNumber(q.quoteNumber)));
        const savedSeqRevKeys = new Set(savedQuotes.map((q) => getQuoteSeqRevKey(q.quoteNumber)).filter(Boolean));
        const zeroAmountSavedNums = new Set(
          savedQuotes.filter((q) => !(Number(q.grandTotal) > 0)).map((q) => normalizeQuoteNumber(q.quoteNumber)),
        );
        const nonSoftwareQuotes = savedQuotes.filter((q) => !isSoftwareQuote(q));
        const duplicateSavedQuotes = (() => {
          const groups = new Map();
          for (const q of savedQuotes) {
            const k = getQuoteSeqRevKey(q.quoteNumber);
            if (!k) continue;
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(q);
          }
          const score = (q) => {
            const isNative = isSoftwareQuote(q) && !String(q.technicalSpecsJson || "").includes('"importedFromPdf":true');
            return (isNative ? 1000 : 0) + (Number(q.grandTotal) > 0 ? 100 : 0) + (String(q.status).toUpperCase() === "SENT" ? 10 : 0);
          };
          const dups = [];
          for (const list of groups.values()) {
            if (list.length <= 1) continue;
            list.sort((a, b) => score(b) - score(a) || (a.id || 0) - (b.id || 0));
            dups.push(...list.slice(1));
          }
          return dups;
        })();
        const folderMissingFiles = (folderQuotesInfo.files || []).filter((f) => {
          if (!f.seq || f.seq < minSeriesSeq) return false;
          const fileKey = `${f.seq}-R${f.rev || 0}`;
          return !savedQuoteNums.has(normalizeQuoteNumber(f.quoteNumber)) && !savedSeqRevKeys.has(fileKey);
        });
        const folderResyncZeroFiles = (folderQuotesInfo.files || []).filter(
          (f) => f.seq && f.seq >= minSeriesSeq && zeroAmountSavedNums.has(normalizeQuoteNumber(f.quoteNumber)),
        );
        const productOpts = [...new Set(savedQuotes.map((q) => normalizeProductCategory(q.productType, q.quoteNumber)).filter(Boolean))].sort();
        const qTerm = savedSearch.trim().toLowerCase();
        const filteredSaved = savedQuotes
          .filter((q) => {
            const st = String(q.status || "DRAFT").toUpperCase();
            if (savedStatusFilter === "SENT" && st !== "SENT") return false;
            if (savedStatusFilter === "DRAFT" && st === "SENT") return false;
            if (!matchesProductFilter(q, savedProductFilter)) return false;
            if (savedSourceFilter === "SOFTWARE" && !isSoftwareQuote(q)) return false;
            if (savedSourceFilter === "MANUAL" && isSoftwareQuote(q)) return false;
            if (qTerm && ![q.quoteNumber, q.customerName, q.customerLocation, q.productType, q.status].join(" ").toLowerCase().includes(qTerm)) return false;
            return true;
          })
          .sort((a, b) => {
            if (savedSort === "VAL_DESC") return (Number(b.grandTotal) || 0) - (Number(a.grandTotal) || 0);
            if (savedSort === "SEQ_DESC") return (Number(String(b.quoteNumber || "").match(/^(\d+)/)?.[1]) || 0) - (Number(String(a.quoteNumber || "").match(/^(\d+)/)?.[1]) || 0);
            return String(b.quoteDate || "").localeCompare(String(a.quoteDate || "")) || (b.id || 0) - (a.id || 0);
          });

        return (
        <div className="info-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "12px" }}>
            <div>
              <h3 style={{ margin: 0 }}>📂 Saved Quotations — {companyName}</h3>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {folderResyncZeroFiles.length > 0 && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "12.5px", borderColor: "#f59e0b", color: "#d97706" }}
                  disabled={syncingFolder}
                  onClick={() => syncMissingFromFolder(folderResyncZeroFiles)}
                >
                  {syncingFolder ? "⏳ Re-syncing..." : `🔄 Re-sync ₹0 Amounts (${folderResyncZeroFiles.length})`}
                </button>
              )}
              {duplicateSavedQuotes.length > 0 && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "12.5px", borderColor: "#dc2626", color: "#dc2626", background: "rgba(239,68,68,0.08)" }}
                  disabled={syncingFolder}
                  onClick={() => removeDuplicateQuotes(duplicateSavedQuotes)}
                >
                  🧹 Remove Duplicates ({duplicateSavedQuotes.length})
                </button>
              )}
              {nonSoftwareQuotes.length > 0 && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "12.5px", borderColor: "#ef4444", color: "#dc2626" }}
                  disabled={syncingFolder}
                  onClick={() => removeNonSoftwareQuotes(nonSoftwareQuotes)}
                >
                  🧹 Keep Software Only ({nonSoftwareQuotes.length})
                </button>
              )}
              {folderMissingFiles.length > 0 && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "12.5px", borderColor: "#10b981", color: "#10b981" }}
                  disabled={syncingFolder}
                  onClick={() => syncMissingFromFolder(folderMissingFiles)}
                >
                  {syncingFolder ? "⏳ Syncing..." : `🔄 Sync ${folderMissingFiles.length} Unsynced from Folder`}
                </button>
              )}
              <button
                type="button"
                className="btn-primary"
                style={{ width: "auto", padding: "7px 14px", fontSize: "12.5px" }}
                onClick={() => setUploadMissingModal({
                  quoteNumber: missingSeqs.length ? `${missingSeqs[0]}-CUSTOMER-SGEOT-5T-${new Date().getDate()}-${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][new Date().getMonth()]}-${String(new Date().getFullYear()).slice(-2)}` : "",
                  customerName: "",
                  productType: "Single Girder EOT (SGEOT)",
                  quoteDate: new Date().toISOString().slice(0, 10),
                  grandTotal: "",
                  detectStatus: "",
                  error: "",
                })}
              >
                📤 Upload Missing Quotation
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "10px", marginBottom: "12px" }}>
            <div onClick={() => setSavedStatusFilter("ALL")} style={{ cursor: "pointer", padding: "10px 12px", borderRadius: "10px", border: "1px solid var(--border-subtle)", background: "var(--surface-2)" }}>
              <div style={{ fontSize: "11px", color: "var(--muted-ink)", fontWeight: 600 }}>TOTAL SAVED</div>
              <div style={{ fontSize: "20px", fontWeight: 800 }}>{savedQuotes.length}</div>
            </div>
            <div onClick={() => setSavedStatusFilter(savedStatusFilter === "SENT" ? "ALL" : "SENT")} style={{ cursor: "pointer", padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(16,185,129,0.4)", background: "rgba(16,185,129,0.08)" }}>
              <div style={{ fontSize: "11px", color: "#10b981", fontWeight: 700 }}>SENT (SHARED)</div>
              <div style={{ fontSize: "20px", fontWeight: 800, color: "#10b981" }}>{sentQuotes.length}</div>
            </div>
            <div onClick={() => setSavedStatusFilter(savedStatusFilter === "DRAFT" ? "ALL" : "DRAFT")} style={{ cursor: "pointer", padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(245,158,11,0.45)", background: "rgba(245,158,11,0.08)" }}>
              <div style={{ fontSize: "11px", color: "#f59e0b", fontWeight: 700 }}>DRAFTS (PENDING)</div>
              <div style={{ fontSize: "20px", fontWeight: 800, color: "#f59e0b" }}>{draftQuotes.length}</div>
            </div>
            <div style={{ padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(59,130,246,0.35)", background: "rgba(59,130,246,0.07)" }}>
              <div style={{ fontSize: "11px", color: "#3b82f6", fontWeight: 700 }}>SHARED VALUE (INCL. GST)</div>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#3b82f6" }}>{formatINR(sharedValue)}</div>
            </div>
            <div style={{ padding: "10px 12px", borderRadius: "10px", border: `1px solid ${missingSeqs.length ? "rgba(239,68,68,0.45)" : "rgba(16,185,129,0.3)"}`, background: missingSeqs.length ? "rgba(239,68,68,0.08)" : "rgba(16,185,129,0.06)" }}>
              <div style={{ fontSize: "11px", color: missingSeqs.length ? "#ef4444" : "#10b981", fontWeight: 700 }}>MISSING SEQUENCES</div>
              <div style={{ fontSize: "13px", fontWeight: 700, color: missingSeqs.length ? "#ef4444" : "#10b981", marginTop: "4px" }}>
                {missingSeqs.length ? missingSeqs.slice(0, 6).join(", ") + (missingSeqs.length > 6 ? "…" : "") : "None (All intact)"}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginBottom: "12px" }}>
            <input
              type="search"
              name="saved_quotes_search"
              autoComplete="new-password"
              data-lpignore="true"
              readOnly
              onFocus={(e) => e.target.removeAttribute("readOnly")}
              className="input-field"
              style={{ flex: "1 1 240px", minWidth: "200px" }}
              placeholder="🔍 Search quote no, customer, product..."
              value={savedSearch}
              onChange={(e) => setSavedSearch(e.target.value)}
            />
            <select className="select-field" style={{ width: "auto" }} value={savedStatusFilter} onChange={(e) => setSavedStatusFilter(e.target.value)}>
              <option value="ALL">All Status</option>
              <option value="SENT">SENT Only</option>
              <option value="DRAFT">DRAFT Only</option>
            </select>
            <select className="select-field" style={{ width: "auto" }} value={savedProductFilter} onChange={(e) => setSavedProductFilter(e.target.value)}>
              <option value="ALL">All Products</option>
              {productOpts.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select className="select-field" style={{ width: "auto" }} value={savedSourceFilter} onChange={(e) => setSavedSourceFilter(e.target.value)}>
              <option value="ALL">All Sources</option>
              <option value="SOFTWARE">ERP Software Only</option>
              <option value="MANUAL">Manual / Synced</option>
            </select>
            <select className="select-field" style={{ width: "auto" }} value={savedSort} onChange={(e) => setSavedSort(e.target.value)}>
              <option value="DATE_DESC">Latest Date</option>
              <option value="SEQ_DESC">Quote No. Desc</option>
              <option value="VAL_DESC">Highest Value</option>
            </select>
            {(savedSearch || savedStatusFilter !== "ALL" || savedProductFilter !== "ALL" || savedSourceFilter !== "ALL") && (
              <button type="button" className="btn-secondary" onClick={() => { setSavedSearch(""); setSavedStatusFilter("ALL"); setSavedProductFilter("ALL"); setSavedSourceFilter("ALL"); }}>
                ↺ Reset
              </button>
            )}
          </div>

          {filteredSaved.length === 0 ? (
            <p style={{ color: "var(--muted-ink)", fontSize: "14px" }}>
              {savedQuotes.length === 0 ? "No quotations saved yet for this company. Create one from the Quotation Wizard!" : "No saved quotations match your search/filters."}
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
                  {filteredSaved.map((q) => {
                    const isSent = String(q.status || "").toUpperCase() === "SENT";
                    return (
                    <tr key={q.id || q.quoteNumber}>
                      <td style={{ fontFamily: "monospace", color: "var(--link-ink)" }}>
                        {q.quoteNumber}
                      </td>
                      <td>{q.quoteDate}</td>
                      <td>
                        <strong>{q.customerName}</strong>
                        {q.customerLocation && (
                          <div
                            title={q.customerLocation}
                            style={{
                              fontSize: "11px",
                              color: "var(--muted-ink)",
                              maxWidth: "230px",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {q.customerLocation}
                          </div>
                        )}
                      </td>
                      <td>{normalizeProductCategory(q.productType, q.quoteNumber)}</td>
                      {(() => {
                        const qTech = parseTechnicalSheets(q.technicalSpecsJson);
                        const qCur = qTech.quoteCurrency === "USD" ? "USD" : "INR";
                        const qFx = Number(qTech.usdExchangeRate) > 0 ? Number(qTech.usdExchangeRate) : 85;
                        return (
                          <>
                            <td style={{ whiteSpace: "nowrap" }}>{formatQuoteMoney(q.subtotal, qCur, qFx)}</td>
                            <td style={{ whiteSpace: "nowrap" }}>
                              <strong>{formatQuoteMoney(q.grandTotal, qCur, qFx)}</strong>
                            </td>
                          </>
                        );
                      })()}
                      <td>
                        <span
                          className="badge-pill"
                          style={{
                            background: isSent ? "rgba(16,185,129,0.16)" : "rgba(245,158,11,0.18)",
                            color: isSent ? "#10b981" : "#f59e0b",
                            border: `1px solid ${isSent ? "rgba(16,185,129,0.4)" : "rgba(245,158,11,0.45)"}`,
                            fontWeight: 700,
                          }}
                        >
                          {q.status || "DRAFT"}
                        </span>
                        {isLocalQuote(q) && (
                          <div style={{ fontSize: "11px" }}>
                            Saved on this browser
                          </div>
                        )}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => openSavedQuoteInStep4(q)}
                        >
                          View / Print
                        </button>
                        {(() => {
                          const qKey = getQuoteSeqRevKey(q.quoteNumber);
                          const folderMatch = (folderQuotesInfo.files || []).find(
                            (f) => normalizeQuoteNumber(f.quoteNumber) === normalizeQuoteNumber(q.quoteNumber) || (qKey && `${f.seq}-R${f.rev || 0}` === qKey),
                          );
                          if (!folderMatch) return null;
                          return (
                            <button
                              type="button"
                              onClick={() => openHubFile(`${hubApi}/admin/quotation-folders/view?fileName=${encodeURIComponent(folderMatch.fileName)}&category=${isServiceRole ? "SERVICE" : "SALES"}`)}
                              className="btn-secondary"
                              style={{ marginLeft: "6px" }}
                              title={`Open original PDF: ${folderMatch.fileName}`}
                            >
                              📄 PDF
                            </button>
                          );
                        })()}
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ marginLeft: "6px", color: "#b91c1c" }}
                          disabled={deletingQuote !== null || q.id == null}
                          onClick={() => deleteSavedQuote(q)}
                        >
                          {deletingQuote === q.id ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  );})}
                </tbody>
              </table>
            </div>
          )}

          {uploadMissingModal && (
            <div role="dialog" aria-modal="true" style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: "16px" }} onClick={() => setUploadMissingModal(null)}>
              <div className="info-card" style={{ width: "100%", maxWidth: "500px", margin: 0, padding: "18px" }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <h4 style={{ margin: 0 }}>📤 Upload Missing Quotation</h4>
                  <button type="button" className="btn-secondary" onClick={() => setUploadMissingModal(null)}>✕ Close</button>
                </div>
                <form onSubmit={submitUploadMissingQuote} style={{ display: "grid", gap: "10px" }}>
                  <div>
                    <label className="form-label">Select Quotation PDF (auto-reads cost &amp; details)</label>
                    <input type="file" accept=".pdf" className="input-field" onChange={(ev) => parseSavedPdfForUpload(ev.target.files?.[0])} />
                    {uploadMissingModal.detectStatus && <div style={{ fontSize: "11.5px", color: "#10b981", marginTop: "4px", fontWeight: 600 }}>{uploadMissingModal.detectStatus}</div>}
                  </div>
                  <div>
                    <label className="form-label">Quotation No</label>
                    <input required className="input-field" value={uploadMissingModal.quoteNumber} onChange={(ev) => setUploadMissingModal((m) => ({ ...m, quoteNumber: ev.target.value }))} />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <div>
                      <label className="form-label">Customer Name</label>
                      <input required className="input-field" value={uploadMissingModal.customerName} onChange={(ev) => setUploadMissingModal((m) => ({ ...m, customerName: ev.target.value }))} />
                    </div>
                    <div>
                      <label className="form-label">Product Type</label>
                      <input className="input-field" value={uploadMissingModal.productType} onChange={(ev) => setUploadMissingModal((m) => ({ ...m, productType: ev.target.value }))} />
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <div>
                      <label className="form-label">Quotation Date</label>
                      <input type="date" className="input-field" value={uploadMissingModal.quoteDate} onChange={(ev) => setUploadMissingModal((m) => ({ ...m, quoteDate: ev.target.value }))} />
                    </div>
                    <div>
                      <label className="form-label">Total Value Incl. GST (₹)</label>
                      <input type="number" step="0.01" className="input-field" value={uploadMissingModal.grandTotal} onChange={(ev) => setUploadMissingModal((m) => ({ ...m, grandTotal: ev.target.value }))} />
                    </div>
                  </div>
                  {uploadMissingModal.error && <div style={{ color: "#ef4444", fontSize: "12px", fontWeight: 600 }}>{uploadMissingModal.error}</div>}
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                    <button type="button" className="btn-secondary" onClick={() => setUploadMissingModal(null)}>Cancel</button>
                    <button type="submit" className="btn-primary" style={{ width: "auto", padding: "8px 16px" }}>Save Quotation</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
        );
      })()}
    </div>
  );
}
