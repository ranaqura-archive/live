// Minimal .xlsx reader (no dependencies): enough for workbooks exported by Google Sheets / Excel.
// Numeric cells are returned as plain integers when they are whole numbers ("46025.0" → "46025").
import { inflateRawSync } from "node:zlib";

/** Reads the central directory of a ZIP file and inflates entries on demand (stored + deflate, no ZIP64). */
function openZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50 && i + 22 + buf.readUInt16LE(i + 20) === buf.length) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("not a zip file");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10);
    const compressedSize = buf.readUInt32LE(p + 20);
    const nameLength = buf.readUInt16LE(p + 28);
    const extraLength = buf.readUInt16LE(p + 30);
    const commentLength = buf.readUInt16LE(p + 32);
    const offset = buf.readUInt32LE(p + 42);
    entries.set(buf.toString("utf8", p + 46, p + 46 + nameLength), { method, compressedSize, offset });
    p += 46 + nameLength + extraLength + commentLength;
  }
  const read = (name) => {
    const e = entries.get(name);
    if (!e) return null;
    const start = e.offset + 30 + buf.readUInt16LE(e.offset + 26) + buf.readUInt16LE(e.offset + 28);
    const data = buf.subarray(start, start + e.compressedSize);
    if (e.method === 0) return data;
    if (e.method === 8) return inflateRawSync(data);
    throw new Error(`unsupported zip compression method ${e.method} for ${name}`);
  };
  return read;
}

const decodeEntities = (s) =>
  s.replace(
    /&(?:#x([\da-f]+)|#(\d+)|(lt|gt|amp|quot|apos));/gi,
    (m, hex, dec, name) =>
      hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" }[name.toLowerCase()],
  );
const attr = (tag, name) => {
  const m = new RegExp(`\\b${name}="([^"]*)"`).exec(tag);
  return m ? decodeEntities(m[1]) : undefined;
};
const columnOf = (ref) => {
  let n = 0;
  for (const ch of /^[A-Z]+/.exec(ref)[0]) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};
const textOf = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((m) => decodeEntities(m[1])).join("");

/** Returns [{ name, rows: string[][] }] in workbook order. */
export function readXlsx(buffer) {
  const read = openZip(buffer);
  const workbook = read("xl/workbook.xml").toString("utf8");
  const rels = read("xl/_rels/workbook.xml.rels").toString("utf8");
  const targets = new Map(
    [...rels.matchAll(/<Relationship\b([^>]*)\/?>/g)].map((m) => [attr(m[1], "Id"), attr(m[1], "Target")]),
  );
  const sst = read("xl/sharedStrings.xml")?.toString("utf8") ?? "";
  const shared = [...sst.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));

  return [...workbook.matchAll(/<sheet\b([^>]*)\/?>/g)].map((m) => {
    const target = targets.get(attr(m[1], "r:id")) ?? "";
    const xml = read(`xl/${target.replace(/^\//, "")}`).toString("utf8");
    const rows = [];
    for (const row of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells = [];
      for (const c of row[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const type = attr(c[1], "t");
        const raw = c[2] ? /<v>([^<]*)<\/v>/.exec(c[2])?.[1] : undefined;
        let value = "";
        if (type === "s") value = raw === undefined ? "" : (shared[Number(raw)] ?? "");
        else if (type === "inlineStr") value = textOf(c[2] ?? "");
        else if (raw !== undefined) value = type === undefined || type === "n" ? String(Number(raw)) : decodeEntities(raw);
        cells[columnOf(attr(c[1], "r") ?? "A1")] = value;
      }
      rows.push(Array.from({ length: cells.length }, (_, i) => cells[i] ?? ""));
    }
    return { name: attr(m[1], "name") ?? "", rows };
  });
}
