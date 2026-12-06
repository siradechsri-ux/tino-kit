import { getToolBySlug } from '@/data/toolsRegistry';
import type { ToolHub, ToolItem } from '@/types/tool';

export interface DetectedDropResult {
  sourceType: 'file' | 'text';
  title: string;
  sizeBytes: number;
  kindId: string;
  kindTh: string;
  kindEn: string;
  summaryTh: string;
  summaryEn: string;
  previewText: string;
  recommendedTools: ToolItem[];
}

function resolveTools(pairs: Array<[ToolHub, string]>): ToolItem[] {
  const out: ToolItem[] = [];
  const seen = new Set<string>();
  for (const [hub, slug] of pairs) {
    const tool = getToolBySlug(slug, hub);
    if (tool && !seen.has(tool.id)) {
      seen.add(tool.id);
      out.push(tool);
    }
  }
  return out;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function detectTextPayload(raw: string): DetectedDropResult {
  const text = raw.trim();
  const sizeBytes = new TextEncoder().encode(raw).length;
  const previewText = text.slice(0, 260) + (text.length > 260 ? '…' : '');

  // 1. JWT token (3 dot-separated base64url segments starting with eyJ)
  if (/^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(text)) {
    return {
      sourceType: 'text',
      title: 'JWT Token',
      sizeBytes,
      kindId: 'jwt',
      kindTh: 'โทเค็น JWT',
      kindEn: 'JWT Token',
      summaryTh: 'ตรวจพบรูปแบบ JSON Web Token (Header.Payload.Signature)',
      summaryEn: 'Detected a JSON Web Token (Header.Payload.Signature)',
      previewText,
      recommendedTools: resolveTools([
        ['developer', 'jwt-decoder'],
        ['security', 'jwt-inspect'],
        ['developer', 'base64-decode'],
        ['security', 'jwt-generator'],
      ]),
    };
  }

  // 2. JSON object or array
  if (
    (text.startsWith('{') && text.endsWith('}')) ||
    (text.startsWith('[') && text.endsWith(']'))
  ) {
    try {
      JSON.parse(text);
      return {
        sourceType: 'text',
        title: 'JSON Data',
        sizeBytes,
        kindId: 'json',
        kindTh: 'ข้อมูล JSON (ถูกต้อง)',
        kindEn: 'Valid JSON',
        summaryTh: 'ตรวจพบเอกสาร JSON ที่ถูกต้อง สามารถจัดหน้า แปลง CSV/YAML/TS หรือคิวรี JSONPath ได้',
        summaryEn: 'Valid JSON detected — format, explore tree, convert to CSV/YAML/TypeScript, or query.',
        previewText,
        recommendedTools: resolveTools([
          ['data', 'json-formatter'],
          ['data', 'json-viewer'],
          ['data', 'json-to-csv'],
          ['data', 'yaml-json'],
          ['data', 'json-to-typescript'],
          ['data', 'json-path'],
        ]),
      };
    } catch {
      return {
        sourceType: 'text',
        title: 'JSON (Syntax Error)',
        sizeBytes,
        kindId: 'json-invalid',
        kindTh: 'JSON (พบ Syntax Error)',
        kindEn: 'JSON (Syntax Error)',
        summaryTh: 'ข้อความคล้าย JSON แต่มีข้อผิดพลาด ลองเปิดใน JSON Validator เพื่อหาตำแหน่งบรรทัด',
        summaryEn: 'Looks like JSON with a syntax error — open JSON Validator to locate the exact line.',
        previewText,
        recommendedTools: resolveTools([
          ['data', 'json-validator'],
          ['data', 'json-formatter'],
          ['data', 'json-escape'],
        ]),
      };
    }
  }

  // 3. URL (HTTP/HTTPS)
  if (/^https?:\/\/\S+$/i.test(text)) {
    const hasTracking = /[?&](utm_|fbclid|gclid)/i.test(text);
    const isGitHub = /github\.com\//i.test(text);
    return {
      sourceType: 'text',
      title: 'URL / Link',
      sizeBytes,
      kindId: 'url',
      kindTh: hasTracking ? 'ลิงก์ URL (มีพารามิเตอร์ติดตาม)' : 'ลิงก์ URL',
      kindEn: hasTracking ? 'URL (Tracking Params Detected)' : 'URL / Link',
      summaryTh: hasTracking
        ? 'พบพารามิเตอร์ติดตาม (UTM / fbclid / gclid) สามารถล้างลิงก์ แยกพารามิเตอร์ หรือสร้าง QR ได้'
        : 'ตรวจพบลิงก์เว็บ สามารถแยกส่วนประกอบ สร้าง QR Code หรือเข้ารหัส URL ได้',
      summaryEn: hasTracking
        ? 'Tracking parameters found — clean URL, inspect query params, or build a QR code.'
        : 'Web URL detected — inspect components, create a QR code, or encode/decode.',
      previewText,
      recommendedTools: resolveTools([
        ...(hasTracking ? ([['security', 'url-cleaner']] as Array<[ToolHub, string]>) : []),
        ...(isGitHub ? ([['developer', 'github-url-parser']] as Array<[ToolHub, string]>) : []),
        ['developer', 'url-parser'],
        ['utilities', 'qr-generator'],
        ['developer', 'query-string-parser'],
        ['developer', 'utm-builder'],
      ]),
    };
  }

  // 4. cURL command
  if (/^curl\s+/i.test(text)) {
    return {
      sourceType: 'text',
      title: 'cURL Command',
      sizeBytes,
      kindId: 'curl',
      kindTh: 'คำสั่ง cURL',
      kindEn: 'cURL Command',
      summaryTh: 'ตรวจพบคำสั่ง cURL สามารถแปลงเป็น JavaScript fetch, Axios, Python, Go หรือ PHP ได้',
      summaryEn: 'cURL command detected — convert to fetch, Axios, Python, Go, or PHP.',
      previewText,
      recommendedTools: resolveTools([
        ['developer', 'curl-converter'],
        ['developer', 'http-client'],
        ['developer', 'fetch-generator'],
        ['developer', 'axios-generator'],
      ]),
    };
  }

  // 5. IPv4 CIDR / IPv4 / IPv6
  if (/^\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?$/.test(text)) {
    return {
      sourceType: 'text',
      title: 'IPv4 / CIDR',
      sizeBytes,
      kindId: 'ip',
      kindTh: 'ที่อยู่ IPv4 / CIDR',
      kindEn: 'IPv4 / CIDR Address',
      summaryTh: 'ตรวจพบที่อยู่ IPv4 สามารถคำนวณ Subnet, แบ่ง CIDR หรือแปลงเป็น Hex/Binary ได้',
      summaryEn: 'IPv4 address detected — calculate subnets, split CIDR blocks, or convert formats.',
      previewText,
      recommendedTools: resolveTools([
        ['developer', 'subnet-calculator'],
        ['developer', 'cidr-splitter'],
        ['developer', 'ip-converter'],
        ['developer', 'ip-range-to-cidr'],
      ]),
    };
  }

  // 6. HEX Color
  if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(text)) {
    return {
      sourceType: 'text',
      title: 'HEX Color',
      sizeBytes,
      kindId: 'color',
      kindTh: 'รหัสสี HEX',
      kindEn: 'HEX Color',
      summaryTh: 'ตรวจพบรหัสสี HEX สามารถแปลงเป็น RGB, HSL, HSV, OKLCH หรือตรวจความคมชัด WCAG ได้',
      summaryEn: 'HEX color detected — convert to RGB/HSL/OKLCH or check WCAG contrast.',
      previewText,
      recommendedTools: resolveTools([
        ['developer', 'color-tools'],
        ['developer', 'contrast-checker'],
        ['utilities', 'random-color'],
      ]),
    };
  }

  // 7. Unix Timestamp (10 or 13 digits)
  if (/^\d{10}(?:\d{3})?$/.test(text)) {
    return {
      sourceType: 'text',
      title: 'Unix Timestamp',
      sizeBytes,
      kindId: 'timestamp',
      kindTh: 'Unix Timestamp',
      kindEn: 'Unix Timestamp',
      summaryTh: 'ตรวจพบตัวเลข Epoch Timestamp สามารถแปลงเป็นวันที่ไทย/สากล และข้ามเขตเวลาได้',
      summaryEn: 'Epoch timestamp detected — convert to readable local/ISO dates and time zones.',
      previewText,
      recommendedTools: resolveTools([
        ['utilities', 'timestamp-converter'],
        ['utilities', 'timezone-converter'],
        ['utilities', 'relative-time'],
      ]),
    };
  }

  // 8. SQL query
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|WITH|ALTER)\b/i.test(text)) {
    return {
      sourceType: 'text',
      title: 'SQL Query',
      sizeBytes,
      kindId: 'sql',
      kindTh: 'คำสั่ง SQL',
      kindEn: 'SQL Query',
      summaryTh: 'ตรวจพบคำสั่ง SQL สามารถจัดหน้าให้อ่านง่ายหรือบีบอัดเป็นบรรทัดเดียวได้',
      summaryEn: 'SQL query detected — beautify indentation or minify to a single line.',
      previewText,
      recommendedTools: resolveTools([
        ['developer', 'sql-formatter'],
        ['developer', 'sql-minifier'],
        ['developer', 'sql-in-clause'],
      ]),
    };
  }

  // 9. HTML / XML
  if (/^<\s*(!doctype|html|div|section|p|h1|svg|\?xml|[a-z][\w-]*[\s>])/i.test(text)) {
    const isXml = text.startsWith('<?xml');
    return {
      sourceType: 'text',
      title: isXml ? 'XML Markup' : 'HTML Markup',
      sizeBytes,
      kindId: isXml ? 'xml' : 'html',
      kindTh: isXml ? 'เอกสาร XML' : 'โค้ด HTML',
      kindEn: isXml ? 'XML Document' : 'HTML Markup',
      summaryTh: isXml
        ? 'ตรวจพบเอกสาร XML สามารถจัดหน้าหรือตรวจความถูกต้อง Well-formed ได้'
        : 'ตรวจพบโค้ด HTML สามารถจัดหน้า บีบอัด แปลงเป็น Markdown ล้างแท็ก หรือทดลองรันสดได้',
      summaryEn: isXml
        ? 'XML markup detected — format or validate well-formed tags.'
        : 'HTML markup detected — beautify, minify, convert to Markdown, strip tags, or preview.',
      previewText,
      recommendedTools: resolveTools(
        isXml
          ? [
              ['developer', 'xml-formatter'],
              ['developer', 'xml-validator'],
            ]
          : [
              ['developer', 'html-formatter'],
              ['developer', 'html-playground'],
              ['text', 'html-to-markdown'],
              ['text', 'strip-html-tags'],
              ['developer', 'html-minifier'],
            ]
      ),
    };
  }

  // 10. CSV / TSV (at least 2 lines with consistent commas or tabs)
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length >= 2) {
    const comma0 = (lines[0].match(/,/g) ?? []).length;
    const comma1 = (lines[1].match(/,/g) ?? []).length;
    const tab0 = (lines[0].match(/\t/g) ?? []).length;
    const tab1 = (lines[1].match(/\t/g) ?? []).length;
    if ((comma0 >= 1 && comma0 === comma1) || (tab0 >= 1 && tab0 === tab1)) {
      const isTsv = tab0 >= 1 && tab0 === tab1;
      return {
        sourceType: 'text',
        title: isTsv ? 'TSV Table' : 'CSV Table',
        sizeBytes,
        kindId: isTsv ? 'tsv' : 'csv',
        kindTh: isTsv ? 'ตาราง TSV' : 'ข้อมูลตาราง CSV',
        kindEn: isTsv ? 'TSV Dataset' : 'CSV Dataset',
        summaryTh: `ตรวจพบข้อมูลตาราง ${lines.length} บรรทัด สามารถทำความสะอาด วิเคราะห์ สร้างกราฟ หรือแปลงเป็น JSON/SQL ได้`,
        summaryEn: `Detected ${lines.length}-line tabular data — clean, analyze, chart, or convert to JSON/SQL.`,
        previewText,
        recommendedTools: resolveTools([
          ['data', 'csv-studio'],
          ['data', 'csv-to-json'],
          ['data', 'csv-analyzer'],
          ['data', 'csv-chart'],
          ['data', 'csv-to-sql'],
          ...(isTsv ? ([['data', 'tsv-to-csv']] as Array<[ToolHub, string]>) : []),
        ]),
      };
    }
  }

  // 11. Markdown
  if (/^#{1,6}\s+.+/m.test(text) || /```[\s\S]*```/.test(text) || /\[.+?\]\(https?:\/\/.+?\)/.test(text)) {
    return {
      sourceType: 'text',
      title: 'Markdown Document',
      sizeBytes,
      kindId: 'markdown',
      kindTh: 'เอกสาร Markdown',
      kindEn: 'Markdown Document',
      summaryTh: 'ตรวจพบไวยากรณ์ Markdown สามารถเปิดพรีวิวสด แปลงเป็น HTML/PDF หรือสร้างสารบัญ TOC ได้',
      summaryEn: 'Markdown syntax detected — live preview, convert to HTML/PDF, or generate TOC.',
      previewText,
      recommendedTools: resolveTools([
        ['text', 'markdown-editor'],
        ['text', 'markdown-to-html'],
        ['text', 'markdown-toc'],
        ['text', 'markdown-to-pdf'],
        ['text', 'markdown-formatter'],
      ]),
    };
  }

  // 12. Base64 string
  if (text.length >= 16 && text.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(text)) {
    return {
      sourceType: 'text',
      title: 'Base64 String',
      sizeBytes,
      kindId: 'base64',
      kindTh: 'สตริง Base64',
      kindEn: 'Base64 String',
      summaryTh: 'ตรวจพบข้อความรูปแบบ Base64 สามารถถอดรหัสกลับเป็นข้อความหรือถอดรหัส AES-256 ได้',
      summaryEn: 'Base64 string detected — decode back to UTF-8 text or decrypt AES-256.',
      previewText,
      recommendedTools: resolveTools([
        ['developer', 'base64-decode'],
        ['security', 'decrypt-text'],
        ['developer', 'base64'],
      ]),
    };
  }

  // 13. Fallback: Plain Text
  return {
    sourceType: 'text',
    title: 'Plain Text',
    sizeBytes,
    kindId: 'text',
    kindTh: 'ข้อความทั่วไป (Plain Text)',
    kindEn: 'Plain Text',
    summaryTh: `ความยาว ${text.length.toLocaleString()} ตัวอักษร — เลือกวิเคราะห์ นับคำ ล้างข้อความ ปิดบังข้อมูลส่วนตัว หรือเข้ารหัสได้`,
    summaryEn: `${text.length.toLocaleString()} characters — analyze, clean, convert case, redact PII, or encrypt.`,
    previewText,
    recommendedTools: resolveTools([
      ['text', 'text-analyzer'],
      ['text', 'text-cleaner'],
      ['text', 'case-converter'],
      ['security', 'text-redactor'],
      ['security', 'encrypt-text'],
      ['developer', 'hash-generator'],
    ]),
  };
}

export async function detectDroppedFile(file: File): Promise<DetectedDropResult> {
  const ext = (file.name.split('.').pop() ?? '').toLowerCase();
  const mime = (file.type || '').toLowerCase();

  // Image files
  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'avif'].includes(ext)) {
    return {
      sourceType: 'file',
      title: file.name,
      sizeBytes: file.size,
      kindId: 'image',
      kindTh: `ไฟล์รูปภาพ (${ext.toUpperCase() || 'IMAGE'})`,
      kindEn: `Image File (${ext.toUpperCase() || 'IMAGE'})`,
      summaryTh: 'ตรวจพบไฟล์รูปภาพ สามารถดู/ลบ EXIF, คาดดำปิดบัง, แปลง Base64, สแกน QR หรือทำ ASCII Art ได้ทันที',
      summaryEn: 'Image detected — inspect/strip EXIF, redact, encode to Base64, scan QR, or make ASCII art.',
      previewText: `${file.name} (${formatBytes(file.size)} · ${file.type || 'image/*'})`,
      recommendedTools: resolveTools([
        ['security', 'exif-viewer'],
        ['security', 'exif-remover'],
        ['security', 'image-redact'],
        ['developer', 'image-to-base64'],
        ['utilities', 'qr-scanner'],
        ['text', 'image-to-ascii'],
      ]),
    };
  }

  // PDF files
  if (mime === 'application/pdf' || ext === 'pdf') {
    return {
      sourceType: 'file',
      title: file.name,
      sizeBytes: file.size,
      kindId: 'pdf',
      kindTh: 'เอกสาร PDF',
      kindEn: 'PDF Document',
      summaryTh: 'ตรวจพบไฟล์ PDF สามารถดึงข้อความ ล้าง Metadata เข้ารหัสไฟล์ หรือตรวจค่า SHA-256 Checksum ได้',
      summaryEn: 'PDF detected — extract text, strip metadata, encrypt with AES-256, or verify checksum.',
      previewText: `${file.name} (${formatBytes(file.size)})`,
      recommendedTools: resolveTools([
        ['text', 'pdf-to-text'],
        ['security', 'pdf-remove-metadata'],
        ['security', 'pdf-protect'],
        ['security', 'file-hash'],
        ['security', 'file-inspector'],
      ]),
    };
  }

  // Encrypted .enc file
  if (ext === 'enc') {
    return {
      sourceType: 'file',
      title: file.name,
      sizeBytes: file.size,
      kindId: 'encrypted',
      kindTh: 'ไฟล์เข้ารหัส (.enc)',
      kindEn: 'Encrypted File (.enc)',
      summaryTh: 'ตรวจพบไฟล์ .enc สามารถถอดรหัส AES-256-GCM หรือตรวจโครงสร้างไบต์ได้',
      summaryEn: 'Encrypted .enc file detected — decrypt with AES-256-GCM or inspect raw bytes.',
      previewText: `${file.name} (${formatBytes(file.size)})`,
      recommendedTools: resolveTools([
        ['security', 'decrypt-file'],
        ['security', 'file-hash'],
        ['developer', 'hex-viewer'],
      ]),
    };
  }

  // Text-based files: inspect content too
  const textExts = [
    'json', 'csv', 'tsv', 'yaml', 'yml', 'xml', 'sql', 'md', 'markdown',
    'txt', 'html', 'htm', 'css', 'js', 'ts', 'tsx', 'log', 'env',
  ];
  if (mime.startsWith('text/') || mime.includes('json') || mime.includes('xml') || textExts.includes(ext)) {
    const content = await file.slice(0, 65536).text();
    if (ext === 'yaml' || ext === 'yml') {
      return {
        sourceType: 'file',
        title: file.name,
        sizeBytes: file.size,
        kindId: 'yaml',
        kindTh: 'ไฟล์ YAML',
        kindEn: 'YAML File',
        summaryTh: 'ตรวจพบไฟล์ YAML สามารถจัดหน้า ตรวจสอบ Syntax หรือแปลงเป็น JSON ได้ทันที',
        summaryEn: 'YAML file detected — validate, format, or convert to JSON.',
        previewText: content.slice(0, 260),
        recommendedTools: resolveTools([
          ['developer', 'yaml-formatter'],
          ['data', 'yaml-json'],
          ['security', 'file-hash'],
        ]),
      };
    }
    const detected = detectTextPayload(content);
    return {
      ...detected,
      sourceType: 'file',
      title: file.name,
      sizeBytes: file.size,
    };
  }

  // Any binary file (ZIP, Audio, Video, EXE, etc.)
  return {
    sourceType: 'file',
    title: file.name,
    sizeBytes: file.size,
    kindId: 'binary',
    kindTh: `ไฟล์ไบนารี (${ext ? `.${ext}` : 'Binary'})`,
    kindEn: `Binary File (${ext ? `.${ext}` : 'Binary'})`,
    summaryTh: 'สามารถตรวจ Magic Bytes, คำนวณ SHA-256 Checksum, เปิดดู Hex Viewer หรือเข้ารหัส AES-256-GCM ในเครื่อง',
    summaryEn: 'Inspect magic bytes, compute SHA-256 checksum, open Hex Viewer, or encrypt with AES-256-GCM.',
    previewText: `${file.name} (${formatBytes(file.size)} · ${file.type || 'application/octet-stream'})`,
    recommendedTools: resolveTools([
      ['security', 'file-inspector'],
      ['security', 'file-hash'],
      ['developer', 'hex-viewer'],
      ['security', 'encrypt-file'],
      ['developer', 'base64'],
    ]),
  };
}
