// Turns the quotation on screen into a Word file. The browser has already laid the pages out,
// so the sizes, gaps, colours and column widths are read from there.
import { docxFiles, field, paragraph, picture, run, spacer, table, zip } from "../data/docxFile";

const PAGE_EDGE = 37.8; // 10 mm, as in the printed quotation
const MAX_GAP = 40; // sign-offs are pushed to the page end in print; in Word that space stays free for edits
const SIDES = ["Top", "Left", "Bottom", "Right"];

const px = (value) => parseFloat(value) || 0;

/** "rgb(…)" to RRGGBB on a white page, or "" when see-through. */
function hex(color) {
  const [r, g, b, a = 1] = (String(color).match(/[\d.]+/g) || []).map(Number);
  if (b === undefined || a === 0) return "";
  return [r, g, b].map((v) => Math.round(v * a + 255 * (1 - a)).toString(16).padStart(2, "0")).join("").toUpperCase();
}

const perSide = (read) => Object.fromEntries(SIDES.map((side) => [side.toLowerCase(), read(side)]));
const bordersOf = (style) =>
  perSide((side) => ({
    width: style[`border${side}Style`] === "none" ? 0 : px(style[`border${side}Width`]),
    style: style[`border${side}Style`],
    color: hex(style[`border${side}Color`]) || "FFFFFF",
  }));
const paddingOf = (style) => perSide((side) => px(style[`padding${side}`]));
const inner = (el, style = getComputedStyle(el)) => {
  const rect = el.getBoundingClientRect();
  return {
    left: rect.left + px(style.borderLeftWidth) + px(style.paddingLeft),
    right: rect.right - px(style.borderRightWidth) - px(style.paddingRight),
    top: rect.top + px(style.borderTopWidth) + px(style.paddingTop),
    bottom: rect.bottom - px(style.borderBottomWidth) - px(style.paddingBottom),
  };
};
const alignOf = (style) => {
  const align = style.textAlign.replace("-webkit-", "");
  return ["center", "right", "justify"].includes(align) ? align : align === "end" ? "right" : "left";
};
const isInline = (node) => {
  if (node.nodeType === Node.TEXT_NODE) return true;
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  return node.tagName === "BR" || /^(inline|contents)/.test(getComputedStyle(node).display);
};
const isShown = (node) =>
  node.nodeType === Node.TEXT_NODE ||
  (node.nodeType === Node.ELEMENT_NODE && !["none"].includes(getComputedStyle(node).display) && getComputedStyle(node).position !== "absolute");
const hasContent = (el) => Boolean(el.textContent.trim() || el.matches("img, svg") || el.querySelector("img, svg"));

/** Collects the pictures used in the file; the same picture is stored once. */
function createPictures() {
  const stored = new Map();
  let id = 0;
  const viaCanvas = async (source, width, height) => {
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    canvas.getContext("2d").drawImage(source, 0, 0, width, height);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  };
  const load = async (el) => {
    if (el.tagName === "IMG") {
      const res = await fetch(el.currentSrc || el.src).catch(() => null);
      if (!res?.ok || !el.naturalWidth) throw new Error("A picture in the quotation could not be loaded.");
      const blob = await res.blob();
      return /^image\/(png|jpeg)$/.test(blob.type) ? blob : viaCanvas(el, el.naturalWidth, el.naturalHeight);
    }
    const rect = el.getBoundingClientRect();
    const copy = el.cloneNode(true);
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    copy.setAttribute("width", rect.width);
    copy.setAttribute("height", rect.height);
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
    await image.decode();
    return viaCanvas(image, Math.round(rect.width * 2), Math.round(rect.height * 2));
  };
  return {
    async prepare(root) {
      for (const el of root.querySelectorAll("img, svg")) {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) continue;
        const key = el.tagName === "IMG" ? el.src : el;
        if (!stored.has(key)) {
          const blob = await load(el);
          stored.set(key, {
            relId: `rIdP${stored.size + 1}`,
            extension: blob.type === "image/jpeg" ? "jpeg" : "png",
            bytes: new Uint8Array(await blob.arrayBuffer()),
          });
        }
      }
    },
    draw(el, limit) {
      const file = stored.get(el.tagName === "IMG" ? el.src : el);
      if (!file) return "";
      const rect = el.getBoundingClientRect();
      const [w, h] = el.tagName === "IMG" ? [el.naturalWidth, el.naturalHeight] : [rect.width, rect.height];
      const scale = Math.min(Math.min(rect.width, limit) / w, rect.height / h);
      return picture({ id: ++id, relId: file.relId, width: w * scale, height: h * scale, alt: el.alt });
    },
    list: () => [...stored.values()],
  };
}

function createConverter(pictures) {
  const styleOf = (el) => {
    const style = getComputedStyle(el);
    return {
      size: px(style.fontSize),
      bold: Number(style.fontWeight) >= 600,
      italic: style.fontStyle === "italic",
      underline: style.textDecorationLine.includes("underline"),
      color: hex(style.color),
      spacing: px(style.letterSpacing),
      upper: style.textTransform === "uppercase",
      keepLines: /^pre/.test(style.whiteSpace),
    };
  };

  /** Text and small pictures of one paragraph. */
  function inlineXml(nodes, width) {
    const pieces = [];
    const walk = (node) => {
      if (!isShown(node)) return;
      if (node.nodeType === Node.TEXT_NODE) {
        const style = styleOf(node.parentElement);
        let text = node.data.replace(/\r/g, "");
        if (!style.keepLines) text = text.replace(/[\s\u200b]+/g, (space) => (space.includes("\u00a0") ? space : " "));
        if (style.upper) text = text.toUpperCase();
        if (text) pieces.push({ text, style });
      } else if (node.tagName === "BR") pieces.push({ text: "\n", style: styleOf(node.parentElement), lineBreak: true });
      else if (node.matches("img, svg")) pieces.push({ xml: pictures.draw(node, width) });
      else node.childNodes.forEach(walk);
    };
    nodes.forEach(walk);
    // The browser shows no space at the start or end of a line, and only one between words.
    let atSpace = true;
    pieces.forEach((piece) => {
      if (piece.xml) { atSpace = false; return; }
      if (!piece.lineBreak && !piece.style.keepLines && atSpace) piece.text = piece.text.replace(/^ /, "");
      if (piece.text) atSpace = /[ \n]$/.test(piece.text);
    });
    for (let i = pieces.length - 1; i >= 0 && !pieces[i].xml; i--) {
      pieces[i].text = pieces[i].text.replace(/\s+$/, "");
      if (pieces[i].text) break;
    }
    return pieces.map((piece) => piece.xml || (piece.text ? run(piece.text, piece.style) : "")).join("");
  }

  function textBlock(nodes, el, area, bounds) {
    const xml = inlineXml(nodes, area.right - area.left);
    if (!xml) return [];
    const style = getComputedStyle(el);
    const size = px(style.fontSize);
    const lineHeight = px(style.lineHeight) || size * 1.33;
    const align = area.force || alignOf(style);
    const isItem = el.tagName === "LI";
    const heading = /^H[1-4]$/.test(el.tagName);
    const picturesOnly = !nodes.some((node) => node.textContent.trim());
    return [{
      ...bounds,
      xml: (before) => paragraph(xml, {
        before, size, align,
        lineHeight: picturesOnly ? 0 : lineHeight,
        left: area.force ? 0 : bounds.left - area.left,
        right: align === "left" || area.force ? 0 : area.right - bounds.right,
        bullet: isItem && getComputedStyle(el).listStyleType !== "none",
        outline: heading ? 0 : undefined,
        keepNext: heading,
      }),
    }];
  }

  /** A block picture keeps its place: left, centre or right. */
  function pictureBlock(el, area) {
    const rect = el.getBoundingClientRect();
    const xml = pictures.draw(el, area.right - area.left);
    if (!xml) return [];
    const [before, after] = [rect.left - area.left, area.right - rect.right];
    const align = area.force || (Math.abs(before - after) < 4 ? "center" : "left");
    return [{ top: rect.top, bottom: rect.bottom, xml: (gap) => paragraph(xml, { before: gap, align, left: align === "left" ? before : 0 }) }];
  }

  /** Children beside each other become the columns of a table without lines. */
  function columnsBlock(el, style, group, area, isFirst, isLast) {
    const rect = el.getBoundingClientRect();
    const box = inner(el, style);
    const borders = bordersOf(style);
    const none = { width: 0 };
    const spread = /space-between/.test(style.justifyContent);
    const rects = group.map((child) => child.getBoundingClientRect());
    const edges = rects.map((r, i) => {
      if (i === 0) return rect.left;
      return spread ? (rects[i - 1].right + r.left) / 2 : r.left;
    }).concat(rect.right);
    const top = Math.min(...rects.map((r) => r.top));
    const bottom = Math.max(...rects.map((r) => r.bottom));
    const cells = group.map((child, i) => {
      const end = i === group.length - 1;
      const padding = {
        left: i === 0 ? box.left - rect.left : 0,
        right: end ? rect.right - box.right : 0,
        top: isFirst ? px(style.paddingTop) : 0,
        bottom: isLast ? px(style.paddingBottom) : 0,
      };
      const cell = { left: edges[i] + padding.left, right: edges[i + 1] - padding.right };
      if (spread && end && rects[i].left - cell.left > 2) cell.force = "right";
      return {
        padding,
        fill: hex(style.backgroundColor),
        valign: { center: "center", "flex-end": "bottom", end: "bottom" }[style.alignItems] || "top",
        borders: {
          top: isFirst ? borders.top : none, bottom: isLast ? borders.bottom : none,
          left: i === 0 ? borders.left : none, right: end ? borders.right : none,
        },
        content: assemble(elementBlocks(child, cell), Math.max(top, rects[i].top)),
      };
    });
    return {
      table: true,
      top: isFirst ? rect.top : top,
      bottom: isLast ? rect.bottom : bottom,
      xml: () => table({ columns: edges.slice(1).map((edge, i) => edge - edges[i]), rows: [{ cells }], left: rect.left - area.left }),
    };
  }

  /** A box with a background or lines becomes a table with one cell. */
  function boxBlock(el, style, area) {
    const rect = el.getBoundingClientRect();
    const box = inner(el, style);
    return [{
      table: true, top: rect.top, bottom: rect.bottom,
      xml: () => table({
        columns: [rect.width], left: rect.left - area.left,
        rows: [{ cells: [{
          fill: hex(style.backgroundColor), borders: bordersOf(style), padding: paddingOf(style),
          content: assemble(contentBlocks(el, box), box.top),
        }] }],
      }),
    }];
  }

  function tableBlock(el, area) {
    const rect = el.getBoundingClientRect();
    const trs = [...el.rows].filter((tr) => tr.getBoundingClientRect().height > 0);
    const edges = [rect.left, rect.right];
    const add = (x) => { if (!edges.some((edge) => Math.abs(edge - x) < 1.5)) edges.push(x); };
    trs.forEach((tr) => [...tr.cells].forEach((cell) => { const r = cell.getBoundingClientRect(); add(r.left); add(r.right); }));
    edges.sort((a, b) => a - b);
    const at = (x) => edges.reduce((best, edge, i) => (Math.abs(edge - x) < Math.abs(edges[best] - x) ? i : best), 0);
    const open = []; // cells that continue into the next rows
    const rows = trs.map((tr) => {
      const cells = [];
      for (const cell of tr.cells) {
        const r = cell.getBoundingClientRect();
        const style = getComputedStyle(cell);
        const area = inner(cell, style);
        const from = at(r.left);
        const props = {
          from, span: at(r.right) - from,
          fill: [cell, tr, tr.parentElement, el].map((node) => hex(getComputedStyle(node).backgroundColor)).find(Boolean),
          borders: bordersOf(style),
          // One pixel less at the sides, because Word's letters can be a hair wider.
          padding: { ...paddingOf(style), left: Math.max(0, px(style.paddingLeft) - 1), right: Math.max(0, px(style.paddingRight) - 1) },
          valign: { middle: "center", bottom: "bottom" }[style.verticalAlign] || "top",
        };
        if (props.span < 1) continue;
        const blocks = contentBlocks(cell, area);
        const start = blocks.length ? Math.min(...blocks.map((block) => block.top)) : area.top;
        cells.push({ ...props, merge: cell.rowSpan > 1 ? "restart" : undefined, content: assemble(blocks, start) });
        if (cell.rowSpan > 1) open.push({ ...props, rowsLeft: cell.rowSpan, isNew: true });
      }
      open.forEach((cell) => {
        if (cell.isNew) cell.isNew = false;
        else if (cell.rowsLeft > 0) cells.push({ ...cell, merge: "continue", content: "" });
        cell.rowsLeft -= 1;
      });
      cells.sort((a, b) => a.from - b.from);
      // Word adds the cell padding and the line to the row height.
      const extra = Math.min(...cells.map(({ padding }) => padding.top + padding.bottom)) + 1;
      return { cells, height: Math.max(0, tr.getBoundingClientRect().height - extra), header: tr.parentElement.tagName === "THEAD" };
    });
    return [{
      table: true, top: rect.top, bottom: rect.bottom,
      xml: () => table({ columns: edges.slice(1).map((edge, i) => edge - edges[i]), rows, left: rect.left - area.left }),
    }];
  }

  function elementBlocks(el, area) {
    if (!isShown(el) || !hasContent(el)) return [];
    const style = getComputedStyle(el);
    if (el.matches("img, svg")) return pictureBlock(el, area);
    if (el.tagName === "TABLE") return tableBlock(el, area);
    const children = [...el.children].filter((child) => isShown(child) && hasContent(child));
    if (/flex|grid/.test(style.display) && children.length > 1) {
      const groups = [];
      for (const child of children) {
        const rect = child.getBoundingClientRect();
        const group = groups.at(-1);
        if (group && rect.top < group.bottom - 1 && rect.left >= group.right - 1) {
          group.items.push(child);
          group.right = rect.right;
          group.bottom = Math.max(group.bottom, rect.bottom);
        } else groups.push({ items: [child], right: rect.right, bottom: rect.bottom });
      }
      if (groups.some((group) => group.items.length > 1)) {
        return groups.map((group, i) => columnsBlock(el, style, group.items, area, i === 0, i === groups.length - 1));
      }
    }
    const hasBox = hex(style.backgroundColor) || Object.values(bordersOf(style)).some((line) => line.width > 0);
    return hasBox ? boxBlock(el, style, area) : contentBlocks(el, area);
  }

  function contentBlocks(el, area) {
    const box = inner(el);
    const nodes = [...el.childNodes].filter(isShown);
    if (nodes.every(isInline)) return textBlock(nodes, el, area, box);
    const blocks = [];
    let line = [];
    const flush = () => {
      if (line.some((node) => node.textContent.trim() || (node.matches && hasContent(node)))) {
        const range = document.createRange();
        range.setStartBefore(line[0]);
        range.setEndAfter(line.at(-1));
        const rect = range.getBoundingClientRect();
        blocks.push(...textBlock(line, el, area, { top: rect.top, bottom: rect.bottom, left: box.left, right: box.right }));
      }
      line = [];
    };
    for (const node of nodes) {
      if (isInline(node)) line.push(node);
      else { flush(); blocks.push(...elementBlocks(node, area)); }
    }
    flush();
    return blocks;
  }

  /** Puts blocks under each other with the gaps they have on screen. */
  function assemble(blocks, start) {
    let [xml, y, afterTable] = ["", start, false];
    for (const block of blocks) {
      const gap = Math.min(MAX_GAP, Math.max(0, block.top - y));
      if (block.table) {
        if (afterTable || gap >= 1.4) xml += spacer(gap);
        xml += block.xml();
      } else xml += block.xml(gap);
      afterTable = Boolean(block.table);
      y = block.bottom;
    }
    return xml + (afterTable || !xml ? spacer() : "");
  }

  return { elementBlocks, assemble, inlineXml };
}

const PAGE_TEXT = { size: 10, bold: true, color: "475569" };

/** Address and website, e-mails and page number, with the red and yellow mark at the right. */
function footerXml(footer, area) {
  const width = area.right - area.left;
  const text = (nodes) => [...nodes].map((node) => node.textContent.trim()).filter(Boolean);
  const plain = { size: 10, color: "334155" };
  const [address = "", website = ""] = text(footer.querySelectorAll(".quotation-footer-address > span"));
  const emails = text(footer.querySelectorAll(".quotation-footer-emails > a")).join("     ");
  const line = { top: { width: 1, style: "solid", color: "CBD5E1" } };
  const row = (left, right, fill, borders) => ({ cells: [
    { borders, valign: "center", padding: { top: 3, bottom: 1 }, content: paragraph(left, { size: 10 }) },
    { borders, valign: "center", padding: { top: 3, bottom: 1, right: 8 }, content: paragraph(right, { size: 10, align: "right" }) },
    { fill },
  ] });
  return table({ columns: [width - 174, 170, 4], rows: [
    row(run(address, plain), run(website, plain), "ED1C24", line),
    row(run(emails, plain), run("Page ", PAGE_TEXT) + field("PAGE", PAGE_TEXT) + run(" of ", PAGE_TEXT) + field("NUMPAGES", PAGE_TEXT), "FFCB05"),
  ] }) + spacer();
}

/** Makes the parts of the Word file from the quotation element. */
export async function buildQuotationDocx(sheet, title) {
  const copy = sheet.cloneNode(true);
  copy.classList.add("quotation-pdf");
  copy.querySelectorAll(".no-print").forEach((el) => el.remove());
  copy.querySelectorAll("img").forEach((img) => { img.loading = "eager"; });
  Object.assign(copy.style, { position: "fixed", left: "-10000px", top: "0", zIndex: "-1" });
  copy.setAttribute("aria-hidden", "true");
  document.body.append(copy);
  try {
    await Promise.all([...copy.querySelectorAll("img")].map((img) => img.decode().catch(() => {})));
    const pictures = createPictures();
    await pictures.prepare(copy);
    const { elementBlocks, assemble } = createConverter(pictures);
    const pages = [...copy.querySelectorAll(".print-page-bordered")].map((page) => {
      const area = inner(page);
      const rect = page.getBoundingClientRect();
      const side = PAGE_EDGE + (area.left - rect.left);
      const edge = PAGE_EDGE + (area.top - rect.top);
      const head = page.querySelector(":scope > .intro-top-bar, :scope > .print-letterhead");
      const foot = page.querySelector(":scope > .quotation-page-footer");
      const headBox = head?.getBoundingClientRect();
      const blocks = [...page.children].filter((el) => el !== head && el !== foot).flatMap((el) => elementBlocks(el, area));
      const start = headBox ? headBox.bottom : area.top;
      const gap = Math.min(MAX_GAP, Math.max(4, (blocks[0]?.top ?? start) - start));
      return {
        header: head ? assemble(elementBlocks(head, area), headBox.top) : "",
        footer: foot ? footerXml(foot, area) : "",
        body: assemble(blocks, blocks[0]?.top ?? start),
        margins: {
          left: side, right: side, header: edge, footer: edge,
          top: edge + (headBox ? headBox.height : 0) + gap,
          bottom: edge + 42,
        },
      };
    });
    if (!pages.length) throw new Error("There is no quotation to download.");
    return docxFiles({ pages, images: pictures.list(), title, frame: { color: "1E293B", width: 1.5, distance: PAGE_EDGE } });
  } finally {
    copy.remove();
  }
}

/** Downloads the quotation on screen as an editable Word file. */
export async function downloadQuotationWord(sheet, name) {
  const files = await buildQuotationDocx(sheet, name);
  const blob = new Blob(zip(files), { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${String(name || "Quotation").replace(/[\\/:*?"<>|]/g, "_")}.docx`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
