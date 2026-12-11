const pdfParse = require('pdf-parse');

const HEADING_PATTERNS = [
  /^(chapter|unit|module|section|part)\s+(\d+|[ivxlcdm]+)\s*[:.\-\s]+(.{3,100})$/i,
  /^(\d+(?:\.\d+){0,2})\s+([A-Z][A-Za-z0-9\s,&\-:]{3,80})$/,
];

const cleanExtractedText = (rawText) => {
  return String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const detectChaptersFromText = (text, fallbackTitle = 'Document Overview') => {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const sections = [];
  let current = { title: fallbackTitle, lines: [] };

  for (const line of lines) {
    let matchedHeading = null;

    for (const pattern of HEADING_PATTERNS) {
      const m = line.match(pattern);
      if (m) {
        matchedHeading = line;
        break;
      }
    }

    if (!matchedHeading && line.length >= 4 && line.length <= 65 && /^[A-Z][A-Z0-9\s\-:&]+$/.test(line)) {
      matchedHeading = line;
    }

    if (matchedHeading && current.lines.length >= 2) {
      sections.push({
        title: current.title,
        text: current.lines.join(' '),
      });
      current = { title: matchedHeading, lines: [] };
    } else if (matchedHeading && current.lines.length === 0) {
      current.title = matchedHeading;
    } else {
      current.lines.push(line);
    }
  }

  if (current.lines.length > 0) {
    sections.push({
      title: current.title,
      text: current.lines.join(' '),
    });
  }

  if (sections.length === 0 && text.length > 0) {
    sections.push({ title: fallbackTitle, text });
  }

  return sections.slice(0, 15);
};

const extractPdfContent = async (buffer, originalName = 'Document') => {
  const inputBytes = buffer instanceof Uint8Array && !Buffer.isBuffer(buffer)
    ? buffer
    : new Uint8Array(buffer);
  const parsed = await pdfParse(inputBytes);
  const cleanedText = cleanExtractedText(parsed.text);
  const alphaNumCount = (cleanedText.match(/[a-zA-Z0-9]/g) || []).length;
  const isScanned = alphaNumCount < 50;

  const baseName = originalName.replace(/\.pdf$/i, '');
  const sections = isScanned ? [] : detectChaptersFromText(cleanedText, baseName);

  return {
    text: cleanedText,
    pageCount: parsed.numpages || 1,
    alphaNumCount,
    isScanned,
    sections,
  };
};

module.exports = {
  extractPdfContent,
  detectChaptersFromText,
  cleanExtractedText,
};
