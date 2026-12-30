import JSZip from "jszip";

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function colRefToIndex(ref: string): number {
  const letters = ref.replace(/\d+$/, "").toUpperCase();
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

/**
 * Extracts tabular rows from an .xlsx ArrayBuffer using JSZip (zero extra dependencies).
 * Handles sharedStrings, inline strings, numeric/boolean cells, and sparse cell references (e.g. r="C5").
 */
export async function extractXlsxRows(buf: ArrayBuffer | Uint8Array): Promise<string[][]> {
  const zip = await JSZip.loadAsync(buf);

  const shared: string[] = [];
  const sharedFile = zip.file("xl/sharedStrings.xml");
  if (sharedFile) {
    const xml = await sharedFile.async("string");
    const siMatches = xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g);
    for (const m of siMatches) {
      const tMatches = [...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]);
      shared.push(decodeXmlEntities(tMatches.join("")));
    }
  }

  const sheetFiles = Object.keys(zip.files)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort();

  if (sheetFiles.length === 0) return [];

  const parseSheet = async (sheetPath: string): Promise<string[][]> => {
    const sheetXml = await zip.file(sheetPath)!.async("string");
    const rows: string[][] = [];
    const rowMatches = sheetXml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g);
    for (const rm of rowMatches) {
      const cells: string[] = [];
      const cellMatches = rm[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g);
      for (const cm of cellMatches) {
        const attrs = cm[1];
        const body = cm[2];
        const rMatch = attrs.match(/\br="([A-Za-z]+\d+)"/);
        const tMatch = attrs.match(/\bt="([^"]+)"/);
        const t = tMatch ? tMatch[1] : "";
        const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        let val = "";
        if (vMatch) {
          val = vMatch[1];
          if (t === "s") {
            const idx = Number(val);
            val = Number.isFinite(idx) && shared[idx] !== undefined ? shared[idx] : val;
          } else {
            val = decodeXmlEntities(val);
          }
        } else {
          const isMatches = [...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]);
          val = decodeXmlEntities(isMatches.join(""));
        }
        if (rMatch) {
          const colIdx = colRefToIndex(rMatch[1]);
          while (cells.length < colIdx) cells.push("");
          cells[colIdx] = val;
        } else {
          cells.push(val);
        }
      }
      if (cells.some((c) => c.trim() !== "")) {
        rows.push(cells);
      }
    }
    return rows;
  };

  // Pick the sheet with the most non-empty rows (handles multi-tab workbooks like eToro/CoinDCX)
  let bestRows: string[][] = [];
  for (const sf of sheetFiles) {
    const r = await parseSheet(sf);
    if (r.length > bestRows.length) {
      bestRows = r;
    }
  }
  return bestRows;
}

/**
 * Converts extracted XLSX rows into RFC-4180 CSV text so downstream parsers can process it uniformly.
 */
export function rowsToCsvText(rows: string[][]): string {
  return rows
    .map((r) =>
      r
        .map((c) => {
          const s = String(c ?? "");
          return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(",")
    )
    .join("\n");
}

/**
 * Extracts tabular rows from text-based PDF account statements (e.g. DXtrade, TradeLocker).
 * Handles uncompressed and FlateDecode streams with (...) Tj / TJ operators.
 */
export async function extractPdfStatementRows(buf: ArrayBuffer | Uint8Array): Promise<string[][]> {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const latin1 = new TextDecoder("latin1").decode(bytes);
  const lines: string[] = [];

  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(latin1)) !== null) {
    const rawStr = match[1];
    let decoded = rawStr;
    // Try FlateDecode decompression if stream looks compressed and DecompressionStream is available
    if (!/\)\s*Tj/.test(rawStr) && typeof DecompressionStream !== "undefined") {
      try {
        const rawBytes = new Uint8Array(rawStr.length);
        for (let i = 0; i < rawStr.length; i++) rawBytes[i] = rawStr.charCodeAt(i) & 0xff;
        const ds = new DecompressionStream("deflate");
        const writer = ds.writable.getWriter();
        writer.write(rawBytes);
        writer.close();
        const outBuf = await new Response(ds.readable).arrayBuffer();
        decoded = new TextDecoder("latin1").decode(outBuf);
      } catch {
        // Not deflate or failed, keep raw
      }
    }

    const tjMatches = decoded.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g);
    for (const tm of tjMatches) {
      const text = tm[1]
        .replace(/\\\(/g, "(")
        .replace(/\\\)/g, ")")
        .replace(/\\\\/g, "\\")
        .trim();
      if (text) lines.push(text);
    }
  }

  if (lines.length === 0) return [];

  // Split whitespace-aligned columns (2+ spaces) into tabular rows
  const rows: string[][] = [];
  for (const line of lines) {
    const cols = line.split(/\s{2,}/).map((c) => c.trim()).filter(Boolean);
    if (cols.length > 0) rows.push(cols);
  }
  return rows;
}
