// Small writer for Word (.docx) files: XML pieces with sizes in CSS pixels, and the zip package around them.

export const tw = (px) => Math.round(px * 15); // twips
const emu = (px) => Math.round(px * 9525);
const FONT = "Segoe UI";
const FONT_LINE = 1.33; // natural line height of Segoe UI

export const esc = (text) =>
  String(text ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function textProps({ size = 12, bold, italic, underline, color, spacing } = {}) {
  const half = Math.max(2, Math.round(size * 1.5));
  return `<w:rPr>${[
    bold ? "<w:b/><w:bCs/>" : "",
    italic ? "<w:i/><w:iCs/>" : "",
    color ? `<w:color w:val="${color}"/>` : "",
    spacing ? `<w:spacing w:val="${tw(spacing)}"/>` : "",
    `<w:sz w:val="${half}"/><w:szCs w:val="${half}"/>`,
    underline ? '<w:u w:val="single"/>' : "",
  ].join("")}</w:rPr>`;
}

/** One piece of text. A line break in the text becomes a line break in Word. */
export function run(text, style) {
  const body = String(text).split("\n").map((part) => (part ? `<w:t xml:space="preserve">${esc(part)}</w:t>` : "")).join("<w:br/>");
  return `<w:r>${textProps(style)}${body}</w:r>`;
}

export function field(code, style) {
  return ["begin", null, "separate", "text", "end"].map((step) =>
    step === "text" ? run("1", style)
      : `<w:r>${textProps(style)}${step ? `<w:fldChar w:fldCharType="${step}"/>` : `<w:instrText xml:space="preserve"> ${code} </w:instrText>`}</w:r>`).join("");
}

export function picture({ id, relId, width, height, alt = "" }) {
  const [cx, cy] = [emu(width), emu(height)];
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Picture ${id}" descr="${esc(alt)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="Picture ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

/** lineHeight / size is kept as a multiple, so changing the font size in Word keeps the lines apart. */
export function paragraph(content, { before = 0, size = 12, lineHeight, align = "left", left = 0, right = 0, bullet, outline, keepNext } = {}) {
  const line = lineHeight ? Math.max(120, Math.round((240 * lineHeight) / (size * FONT_LINE))) : 240;
  const indent = bullet
    ? `<w:ind w:left="${tw(left)}" w:hanging="${tw(12)}"/>`
    : left > 0.5 || right > 0.5 ? `<w:ind w:left="${tw(Math.max(0, left))}" w:right="${tw(Math.max(0, right))}"/>` : "";
  return `<w:p><w:pPr>${keepNext ? "<w:keepNext/>" : ""}${bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ""}<w:spacing w:before="${tw(before)}" w:after="0" w:line="${line}" w:lineRule="auto"/>${indent}<w:jc w:val="${align === "justify" ? "both" : align}"/>${outline == null ? "" : `<w:outlineLvl w:val="${outline}"/>`}</w:pPr>${content}</w:p>`;
}

/** An empty paragraph of an exact height. Word also needs one between two tables and at the end of a cell. */
export const spacer = (height = 1.4, section = "") =>
  `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${Math.max(20, tw(height))}" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr>${section}</w:pPr></w:p>`;

const SIDES = ["top", "left", "bottom", "right"];
const border = (side, line) =>
  line?.width > 0
    ? `<w:${side} w:val="${{ dashed: "dashed", dotted: "dotted", double: "double" }[line.style] || "single"}" w:sz="${Math.max(2, Math.round(line.width * 6))}" w:space="0" w:color="${line.color}"/>`
    : `<w:${side} w:val="nil"/>`;

/**
 * columns: widths in px. Each cell: { span, merge: "restart" | "continue", fill, borders, padding, valign, content }.
 * borders and padding have the keys top, left, bottom and right.
 */
export function table({ columns, rows, left = 0 }) {
  const total = columns.reduce((sum, width) => sum + width, 0);
  const cellXml = (cell, at) => {
    const width = columns.slice(at, at + (cell.span || 1)).reduce((sum, value) => sum + value, 0);
    const props = [
      `<w:tcW w:w="${tw(width)}" w:type="dxa"/>`,
      cell.span > 1 ? `<w:gridSpan w:val="${cell.span}"/>` : "",
      cell.merge ? `<w:vMerge w:val="${cell.merge}"/>` : "",
      `<w:tcBorders>${SIDES.map((side) => border(side, cell.borders?.[side])).join("")}</w:tcBorders>`,
      cell.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${cell.fill}"/>` : "",
      `<w:tcMar>${SIDES.map((side) => `<w:${side} w:w="${Math.max(0, tw(cell.padding?.[side] || 0))}" w:type="dxa"/>`).join("")}</w:tcMar>`,
      `<w:vAlign w:val="${cell.valign || "top"}"/>`,
    ].join("");
    return `<w:tc><w:tcPr>${props}</w:tcPr>${cell.content || spacer()}</w:tc>`;
  };
  const rowXml = (row) => {
    let at = 0;
    const cells = row.cells.map((cell) => {
      const xml = cellXml(cell, at);
      at += cell.span || 1;
      return xml;
    }).join("");
    return `<w:tr><w:trPr><w:cantSplit/>${row.height ? `<w:trHeight w:val="${tw(row.height)}" w:hRule="atLeast"/>` : ""}${row.header ? "<w:tblHeader/>" : ""}</w:trPr>${cells}</w:tr>`;
  };
  return `<w:tbl><w:tblPr><w:tblW w:w="${tw(total)}" w:type="dxa"/><w:tblInd w:w="${tw(left)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${columns.map((width) => `<w:gridCol w:w="${tw(width)}"/>`).join("")}</w:tblGrid>${rows.map(rowXml).join("")}</w:tbl>`;
}

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml";

/**
 * pages: [{ body, header, footer, margins: { top, bottom, left, right, header, footer } }], all A4, each starting on a new page.
 * images: [{ relId, extension, bytes }]. frame: { color, width, distance } of the border around every page.
 */
export function docxFiles({ pages, images = [], title = "", frame }) {
  const [frameSize, frameSpace] = [Math.round((frame?.width || 1) * 6), Math.round((frame?.distance || 24) * 0.75)];
  const frameXml = frame
    ? `<w:pgBorders w:offsetFrom="page">${SIDES.map((side) => `<w:${side} w:val="single" w:sz="${frameSize}" w:space="${Math.min(31, frameSpace)}" w:color="${frame.color}"/>`).join("")}</w:pgBorders>` : "";
  const section = ({ margins: m }, i) =>
    `<w:sectPr><w:headerReference w:type="default" r:id="rIdH${i}"/><w:footerReference w:type="default" r:id="rIdF${i}"/><w:type w:val="nextPage"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="${tw(m.top)}" w:right="${tw(m.right)}" w:bottom="${tw(m.bottom)}" w:left="${tw(m.left)}" w:header="${tw(m.header)}" w:footer="${tw(m.footer)}" w:gutter="0"/>${frameXml}</w:sectPr>`;
  const last = pages.length - 1;
  const body = pages.map((page, i) => page.body + (i < last ? spacer(1.4, section(page, i)) : spacer() + section(page, i))).join("");
  const imageRels = images.map(({ relId, extension }) => `<Relationship Id="${relId}" Type="${REL}/image" Target="media/${relId}.${extension}"/>`).join("");
  const rels = (items) => `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items}</Relationships>`;
  const files = {
    "[Content_Types].xml": `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${TYPE}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${TYPE}.styles+xml"/><Override PartName="/word/settings.xml" ContentType="${TYPE}.settings+xml"/><Override PartName="/word/numbering.xml" ContentType="${TYPE}.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${pages.map((_, i) => `<Override PartName="/word/header${i}.xml" ContentType="${TYPE}.header+xml"/><Override PartName="/word/footer${i}.xml" ContentType="${TYPE}.footer+xml"/>`).join("")}</Types>`,
    "_rels/.rels": rels(`<Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>`),
    "docProps/core.xml": `${XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(title)}</dc:title></cp:coreProperties>`,
    "word/document.xml": `${XML}<w:document ${NS}><w:body>${body}</w:body></w:document>`,
    "word/styles.xml": `${XML}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:eastAsia="${FONT}" w:cs="${FONT}"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`,
    "word/settings.xml": `${XML}<w:settings ${NS}><w:zoom w:percent="100"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`,
    "word/numbering.xml": `${XML}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="240" w:hanging="180"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`,
    "word/_rels/document.xml.rels": rels(`<Relationship Id="rIdS1" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rIdS2" Type="${REL}/settings" Target="settings.xml"/><Relationship Id="rIdS3" Type="${REL}/numbering" Target="numbering.xml"/>${pages.map((_, i) => `<Relationship Id="rIdH${i}" Type="${REL}/header" Target="header${i}.xml"/><Relationship Id="rIdF${i}" Type="${REL}/footer" Target="footer${i}.xml"/>`).join("")}${imageRels}`),
  };
  pages.forEach((page, i) => {
    for (const [name, tag] of [["header", "hdr"], ["footer", "ftr"]]) {
      files[`word/${name}${i}.xml`] = `${XML}<w:${tag} ${NS}>${page[name] || spacer()}</w:${tag}>`;
      files[`word/_rels/${name}${i}.xml.rels`] = rels(imageRels);
    }
  });
  for (const { relId, extension, bytes } of images) files[`word/media/${relId}.${extension}`] = bytes;
  return files;
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc32 = (bytes) => {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** Zip without compression. files: { path: string | Uint8Array } */
export function zip(files) {
  const encoder = new TextEncoder();
  const [parts, directory] = [[], []];
  let offset = 0;
  const record = (signature, fields, name) => {
    const head = new Uint8Array(4 + fields.reduce((sum, [size]) => sum + size, 0) + name.length);
    const view = new DataView(head.buffer);
    view.setUint32(0, signature, true);
    let at = 4;
    for (const [size, value] of fields) {
      if (size === 2) view.setUint16(at, value, true); else view.setUint32(at, value, true);
      at += size;
    }
    head.set(name, at);
    return head;
  };
  for (const [path, content] of Object.entries(files)) {
    const name = encoder.encode(path);
    const data = typeof content === "string" ? encoder.encode(content) : content;
    const common = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, crc32(data)], [4, data.length], [4, data.length], [2, name.length], [2, 0]];
    const local = record(0x04034b50, common, name);
    parts.push(local, data);
    directory.push(record(0x02014b50, [[2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]], name));
    offset += local.length + data.length;
  }
  const size = directory.reduce((sum, part) => sum + part.length, 0);
  const end = record(0x06054b50, [[2, 0], [2, 0], [2, directory.length], [2, directory.length], [4, size], [4, offset], [2, 0]], new Uint8Array());
  return [...parts, ...directory, end];
}
