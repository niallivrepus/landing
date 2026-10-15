/**
 * **Purpose:** CSV / TSV / JSON / XLSX conversion in the browser. Includes a small XLSX reader (first sheet,
 * shared + inline strings, cached formula values) and writer (one sheet, inline strings, numbers as numbers),
 * zipped with fflate. No SheetJS: keeps the page light and the code auditable.
 * **Connects to:** `device-jobs.ts` (data-convert tool).
 */
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { ToolError } from "./errors";

export type Table = string[][];
export type DataFormat = "csv" | "tsv" | "json" | "xlsx";

// ---------- CSV / TSV ----------

export function parseDelimited(text: string, delimiter: string): Table {
  const rows: Table = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let i = 0;
  if (text.charCodeAt(0) === 0xfeff) i = 1;
  for (; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field === "") quoted = true;
    else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Comma unless the first line clearly uses semicolons (European Excel exports). */
export function sniffCsvDelimiter(text: string): string {
  const firstLine = text.slice(0, text.indexOf("\n") >= 0 ? text.indexOf("\n") : text.length);
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semis = (firstLine.match(/;/g) ?? []).length;
  return semis > commas ? ";" : ",";
}

export function toDelimited(table: Table, delimiter: string): string {
  const needsQuotes = new RegExp(`["\\r\\n${delimiter === "\t" ? "\\t" : delimiter}]`);
  return table
    .map((row) => row.map((cell) => (needsQuotes.test(cell) || /^\s|\s$/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(delimiter))
    .join("\r\n")
    .concat("\r\n");
}

// ---------- JSON ----------

function cellText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function jsonToTable(text: string): Table {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ToolError("That file isn't valid JSON.");
  }
  if (!Array.isArray(data)) {
    if (data && typeof data === "object") {
      // { "rows": [...] } or a single object: use the first array value, else one row.
      const firstArray = Object.values(data).find(Array.isArray);
      data = firstArray ?? [data];
    } else {
      throw new ToolError("JSON needs to be a list of rows (an array) to make a table.");
    }
  }
  const rows = data as unknown[];
  if (!rows.length) return [];
  if (rows.every(Array.isArray)) return (rows as unknown[][]).map((r) => r.map(cellText));
  const headers: string[] = [];
  for (const row of rows) {
    if (row && typeof row === "object" && !Array.isArray(row)) {
      for (const key of Object.keys(row)) if (!headers.includes(key)) headers.push(key);
    }
  }
  if (!headers.length) return rows.map((r) => [cellText(r)]);
  return [headers, ...rows.map((row) => headers.map((h) => cellText((row as Record<string, unknown>)?.[h])))];
}

export function tableToJson(table: Table): string {
  if (!table.length) return "[]\n";
  const [header, ...rows] = table;
  const keys = header!.map((h, i) => h.trim() || `column_${i + 1}`);
  const objects = rows
    .filter((row) => row.some((cell) => cell !== ""))
    .map((row) => Object.fromEntries(keys.map((key, i) => [key, row[i] ?? ""])));
  return `${JSON.stringify(objects, null, 2)}\n`;
}

// ---------- XLSX ----------

function xmlEscape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    // XML 1.0 forbids most control characters.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
}

function columnName(index: number): string {
  let name = "";
  let n = index + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

function columnIndex(ref: string): number {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** Plain decimal numbers become number cells; leading zeros, long digit strings and everything else stay text. */
function isPlainNumber(cell: string): boolean {
  return /^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(cell);
}

export function writeXlsx(table: Table): Blob {
  const rows = table
    .map((row, r) => {
      const cells = row
        .map((cell, c) => {
          if (cell === "") return "";
          const ref = `${columnName(c)}${r + 1}`;
          if (isPlainNumber(cell)) return `<c r="${ref}"><v>${cell}</v></c>`;
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(cell)}</t></is></c>`;
        })
        .join("");
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join("");
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    ),
    "xl/workbook.xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    ),
    "xl/styles.xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs></styleSheet>',
    ),
    "xl/worksheets/sheet1.xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`,
    ),
  };
  const bytes = zipSync(files, { level: 6 });
  return new Blob([bytes as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

function parseXml(text: string): Document {
  return new DOMParser().parseFromString(text, "application/xml");
}

/** Elements by local name, ignoring namespace prefixes (`x:row` and `row` alike). */
function byLocalName(root: Document | Element, name: string): Element[] {
  return Array.from(root.getElementsByTagNameNS("*", name));
}

function textOf(el: Element): string {
  // Rich text: concatenate every <t>, skipping phonetic runs (<rPh>).
  const ts = byLocalName(el, "t").filter((t) => t.parentElement?.localName !== "rPh");
  return ts.length ? ts.map((t) => t.textContent ?? "").join("") : (el.textContent ?? "");
}

export function readXlsx(bytes: Uint8Array): Table {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new ToolError("That file isn't a valid Excel (.xlsx) file. Old .xls files need to be saved as .xlsx first.");
  }
  const read = (path: string) => (files[path] ? strFromU8(files[path]!) : null);
  let sheetPath = "xl/worksheets/sheet1.xml";
  const workbook = read("xl/workbook.xml");
  const rels = read("xl/_rels/workbook.xml.rels");
  if (workbook && rels) {
    const firstSheet = byLocalName(parseXml(workbook), "sheet")[0];
    const rid = firstSheet?.getAttribute("r:id") ?? firstSheet?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
    const rel = byLocalName(parseXml(rels), "Relationship").find((r) => r.getAttribute("Id") === rid);
    const target = rel?.getAttribute("Target");
    if (target) sheetPath = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
  }
  const sheet = read(sheetPath);
  if (!sheet) throw new ToolError("Couldn't find a sheet in that Excel file.");
  const sharedXml = read("xl/sharedStrings.xml");
  const shared = sharedXml ? byLocalName(parseXml(sharedXml), "si").map(textOf) : [];
  const table: Table = [];
  for (const row of byLocalName(parseXml(sheet), "row")) {
    const r = Number(row.getAttribute("r") ?? table.length + 1) - 1;
    const cells: string[] = [];
    for (const cell of byLocalName(row, "c")) {
      const ref = cell.getAttribute("r");
      const c = ref ? columnIndex(ref) : cells.length;
      const type = cell.getAttribute("t");
      const v = byLocalName(cell, "v")[0]?.textContent ?? "";
      let value: string;
      if (type === "s") value = shared[Number(v)] ?? "";
      else if (type === "inlineStr") value = byLocalName(cell, "is")[0] ? textOf(byLocalName(cell, "is")[0]!) : "";
      else if (type === "b") value = v === "1" ? "TRUE" : "FALSE";
      else value = v;
      while (cells.length < c) cells.push("");
      cells[c] = value;
    }
    while (table.length < r) table.push([]);
    table[r] = cells;
  }
  // Square the table so CSV columns line up.
  const width = Math.max(0, ...table.map((row) => row.length));
  return table.map((row) => [...row, ...Array(width - row.length).fill("")]);
}

// ---------- dispatch ----------

export async function convertData(file: File, from: DataFormat, to: DataFormat): Promise<Blob> {
  let table: Table;
  if (from === "xlsx") table = readXlsx(new Uint8Array(await file.arrayBuffer()));
  else {
    const text = await file.text();
    if (from === "json") table = jsonToTable(text);
    else table = parseDelimited(text, from === "tsv" ? "\t" : sniffCsvDelimiter(text));
  }
  if (!table.length) throw new ToolError("That file has no rows to convert.");
  switch (to) {
    case "xlsx":
      return writeXlsx(table);
    case "json":
      return new Blob([tableToJson(table)], { type: "application/json" });
    case "tsv":
      return new Blob([toDelimited(table, "\t")], { type: "text/tab-separated-values" });
    default:
      return new Blob([toDelimited(table, ",")], { type: "text/csv" });
  }
}
