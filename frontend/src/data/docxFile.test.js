import test from "node:test";
import assert from "node:assert/strict";
import { docxFiles, esc, field, paragraph, run, table, zip } from "./docxFile.js";

const margins = { top: 100, bottom: 80, left: 57, right: 57, header: 55, footer: 55 };

test("text is safe for XML and line breaks are kept", () => {
  assert.equal(esc('A & B < "C"\u0001'), "A &amp; B &lt; &quot;C&quot;");
  assert.match(run("one\ntwo", { size: 12 }), /one<\/w:t><w:br\/><w:t xml:space="preserve">two/);
});

test("page number fields keep the text size after Word updates them", () => {
  const xml = field("PAGE", { size: 10 });
  assert.equal(xml.match(/<w:r>/g).length, xml.match(/<w:sz w:val="15"\/>/g).length);
});

test("every quotation page is its own section with a border on four sides", () => {
  const page = { body: paragraph(run("x")), header: "", footer: "", margins };
  const xml = docxFiles({ pages: [page, page, page], frame: { color: "1E293B", width: 1.5, distance: 37.8 } })["word/document.xml"];
  assert.equal(xml.match(/<w:type w:val="nextPage"\/>/g).length, 3);
  for (const side of ["top", "left", "bottom", "right"]) {
    assert.equal(xml.match(new RegExp(`<w:${side} w:val="single" w:sz="9" w:space="28"`, "g")).length, 3);
  }
});

test("merged cells get the width of their columns", () => {
  const xml = table({ columns: [100, 50], rows: [{ cells: [{ span: 2, content: paragraph(run("Total")) }] }] });
  assert.match(xml, /<w:tcW w:w="2250" w:type="dxa"\/><w:gridSpan w:val="2"\/>/);
});

test("the zip has the right checksum, sizes and file count", () => {
  const [local, data, central, end] = zip({ "a.txt": "123456789" }).map((part) => Buffer.from(part));
  assert.equal(local.readUInt32LE(14), 0xcbf43926); // known CRC-32 of 123456789
  assert.equal(local.readUInt32LE(22), 9);
  assert.equal(data.toString(), "123456789");
  assert.equal(central.readUInt32LE(0), 0x02014b50);
  assert.equal(end.readUInt16LE(10), 1);
  assert.equal(end.readUInt32LE(16), local.length + data.length);
});
