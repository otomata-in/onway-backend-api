/**
 * Reads CSV, TSV and cells pasted from a sheet. SheetJS is not used for these because every value
 * has to stay text: it would turn 0484 7122586 or 09656955588 into a number.
 */
export function parseDelimited(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, '');
  const separator = detectSeparator(source);
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i] as string;
    if (quoted) {
      if (char !== '"') {
        value += char;
      } else if (source[i + 1] === '"') {
        value += '"';
        i += 1;
      } else {
        quoted = false;
      }
    } else if (char === '"' && value === '') {
      quoted = true;
    } else if (char === separator) {
      row.push(value);
      value = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') {
        i += 1;
      }
      rows.push([...row, value]);
      row = [];
      value = '';
    } else {
      value += char;
    }
  }
  if (value !== '' || row.length > 0) {
    rows.push([...row, value]);
  }
  return rows;
}

function detectSeparator(text: string): string {
  const sample = text.split(/\r\n|\n|\r/).filter((line) => line.trim()).slice(0, 10).join('\n');
  const count = (separator: string) => sample.split(separator).length;
  return sample.includes('\t') ? '\t' : count(';') > count(',') ? ';' : ',';
}

/** Excel saves CSV in the Windows code page and "Unicode text" in UTF-16. */
export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(bytes);
  }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(bytes);
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
