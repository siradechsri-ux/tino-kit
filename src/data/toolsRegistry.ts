import type {
  DataCategory,
  DeveloperCategory,
  SecurityCategory,
  TextCategory,
  ToolCategory,
  ToolHub,
  ToolItem,
  UtilityCategory,
} from '@/types/tool';
import type { Language } from '@/hooks/useLanguage';
import { dataToolsRegistry } from './dataTools';
import { utilitiesToolsRegistry } from './utilitiesTools';
import { developerToolsRegistry } from './developerTools';
import { textToolsRegistry } from './textTools';
import { securityToolsRegistry } from './securityTools';
import { HUB_META, HUB_ORDER, isValidHub } from './hubs';

export {
  dataToolsRegistry,
  utilitiesToolsRegistry,
  developerToolsRegistry,
  textToolsRegistry,
  securityToolsRegistry,
  HUB_META,
  HUB_ORDER,
  isValidHub,
};

export const DATA_CATEGORIES: DataCategory[] = [
  'CSV',
  'JSON',
  'YAML',
  'SQL',
  'Stats',
  'Mock',
];

export const UTILITY_CATEGORIES: UtilityCategory[] = [
  'Converter',
  'Calculator',
  'Finance',
  'Date & Time',
  'QR & Barcode',
  'Random',
  'Timers',
  'Health & Life',
  'Design & CSS',
  'Audio',
];

export const DEVELOPER_CATEGORIES: DeveloperCategory[] = [
  'Encoding',
  'Regex',
  'Formatters',
  'JSON & Data',
  'Web & HTTP',
  'Network & Unix',
  'Git & SemVer',
  'Playgrounds',
  'Reference',
  'Assets & CSS',
  'Security & Keys',
];

export const TEXT_CATEGORIES: TextCategory[] = [
  'Markdown',
  'Counters',
  'Case',
  'Clean & Lines',
  'Extract & Diff',
  'Unicode & Fancy',
  'PDF & Privacy',
];

export const SECURITY_CATEGORIES: SecurityCategory[] = [
  'Passwords & Keys',
  'Encryption',
  'Hashing & Files',
  'JWT & Auth',
  'Metadata & Privacy',
  'PDF Security',
];

export const TOOL_CATEGORIES: DataCategory[] = DATA_CATEGORIES;

export const CATEGORY_LABELS: Record<
  'All' | ToolCategory,
  { th: string; en: string }
> = {
  All: { th: 'ทั้งหมด', en: 'All' },
  // Data
  CSV: { th: 'CSV', en: 'CSV' },
  JSON: { th: 'JSON', en: 'JSON' },
  YAML: { th: 'YAML', en: 'YAML' },
  SQL: { th: 'SQL', en: 'SQL' },
  Stats: { th: 'สถิติ', en: 'Statistics' },
  Mock: { th: 'ข้อมูลจำลอง', en: 'Mock Data' },
  // Utilities
  Converter: { th: 'แปลงหน่วย', en: 'Converters' },
  Calculator: { th: 'คำนวณ', en: 'Calculators' },
  Finance: { th: 'การเงิน', en: 'Finance' },
  'Date & Time': { th: 'วันและเวลา', en: 'Date & Time' },
  'QR & Barcode': { th: 'QR / บาร์โค้ด', en: 'QR & Barcode' },
  Random: { th: 'สุ่มค่า', en: 'Random' },
  Timers: { th: 'จับเวลา', en: 'Timers' },
  'Health & Life': { th: 'สุขภาพและชีวิต', en: 'Health & Everyday' },
  'Design & CSS': { th: 'ดีไซน์ & CSS', en: 'Design & CSS' },
  Audio: { th: 'เสียง & จังหวะ', en: 'Audio' },
  // Developer
  Encoding: { th: 'เข้ารหัส / แปลงรหัส', en: 'Encoding' },
  Regex: { th: 'Regex', en: 'Regex' },
  Formatters: { th: 'จัดรูปแบบโค้ด', en: 'Formatters' },
  'JSON & Data': { th: 'JSON & ข้อมูล', en: 'JSON & Data' },
  'Web & HTTP': { th: 'เว็บ & HTTP / API', en: 'Web & HTTP' },
  'Network & Unix': { th: 'เครือข่าย & Unix', en: 'Network & Unix' },
  'Git & SemVer': { th: 'Git & SemVer', en: 'Git & SemVer' },
  Playgrounds: { th: 'สนามทดลองโค้ด', en: 'Playgrounds' },
  Reference: { th: 'คู่มืออ้างอิง', en: 'Reference' },
  'Assets & CSS': { th: 'สี / ภาพ / CSS', en: 'Assets & CSS' },
  'Security & Keys': { th: 'ความปลอดภัย & คีย์', en: 'Security & Keys' },
  // Text
  Markdown: { th: 'Markdown & LaTeX', en: 'Markdown & LaTeX' },
  Counters: { th: 'นับคำ & สถิติ', en: 'Counters' },
  Case: { th: 'แปลงตัวพิมพ์', en: 'Case' },
  'Clean & Lines': { th: 'ล้างและจัดบรรทัด', en: 'Clean & Lines' },
  'Extract & Diff': { th: 'ดึงข้อมูล & Diff', en: 'Extract & Diff' },
  'Unicode & Fancy': { th: 'ฟอนต์ & Unicode', en: 'Unicode & Fancy' },
  'PDF & Privacy': { th: 'PDF & ความเป็นส่วนตัว', en: 'PDF & Privacy' },
  // Security
  'Passwords & Keys': { th: 'รหัสผ่าน & คีย์', en: 'Passwords & Keys' },
  Encryption: { th: 'เข้ารหัส AES', en: 'Encryption' },
  'Hashing & Files': { th: 'Hash & ตรวจไฟล์', en: 'Hashing & Files' },
  'JWT & Auth': { th: 'JWT & 2FA', en: 'JWT & Auth' },
  'Metadata & Privacy': { th: 'EXIF & ความเป็นส่วนตัว', en: 'Metadata & Privacy' },
  'PDF Security': { th: 'ความปลอดภัย PDF', en: 'PDF Security' },
};

export const CATEGORY_COLORS: Record<ToolCategory, string> = {
  CSV: '#86bfa1',
  JSON: '#d9c06a',
  YAML: '#a99fcb',
  SQL: '#83b9bf',
  Stats: '#8ea2ff',
  Mock: '#c99ab0',
  Converter: '#cfa074',
  Calculator: '#8ea2ff',
  Finance: '#a9c27f',
  'Date & Time': '#d08f86',
  'QR & Barcode': '#83b9bf',
  Random: '#c99ab0',
  Timers: '#d9c06a',
  'Health & Life': '#86bfa1',
  'Design & CSS': '#a99fcb',
  Audio: '#b98ec4',
  Encoding: '#8ea2ff',
  Regex: '#d08f86',
  Formatters: '#a99fcb',
  'JSON & Data': '#a9c27f',
  'Web & HTTP': '#83b9bf',
  'Network & Unix': '#cfa074',
  'Git & SemVer': '#86bfa1',
  Playgrounds: '#d9c06a',
  Reference: '#b9a084',
  'Assets & CSS': '#c99ab0',
  'Security & Keys': '#83b9bf',
  Markdown: '#d9c06a',
  Counters: '#8ea2ff',
  Case: '#a9c27f',
  'Clean & Lines': '#86bfa1',
  'Extract & Diff': '#cfa074',
  'Unicode & Fancy': '#c99ab0',
  'PDF & Privacy': '#d08f86',
  'Passwords & Keys': '#83b9bf',
  Encryption: '#a99fcb',
  'Hashing & Files': '#86bfa1',
  'JWT & Auth': '#d9c06a',
  'Metadata & Privacy': '#cfa074',
  'PDF Security': '#d08f86',
};

export const toolsRegistry: ToolItem[] = [
  ...dataToolsRegistry,
  ...developerToolsRegistry,
  ...textToolsRegistry,
  ...utilitiesToolsRegistry,
  ...securityToolsRegistry,
];

export function getCategoriesForHub(hub: ToolHub): ToolCategory[] {
  if (hub === 'data') return DATA_CATEGORIES;
  if (hub === 'utilities') return UTILITY_CATEGORIES;
  if (hub === 'developer') return DEVELOPER_CATEGORIES;
  if (hub === 'text') return TEXT_CATEGORIES;
  if (hub === 'security') return SECURITY_CATEGORIES;
  return [];
}

export function getToolsByHub(hub: ToolHub): ToolItem[] {
  if (hub === 'data') return dataToolsRegistry;
  if (hub === 'utilities') return utilitiesToolsRegistry;
  if (hub === 'developer') return developerToolsRegistry;
  if (hub === 'text') return textToolsRegistry;
  if (hub === 'security') return securityToolsRegistry;
  return [];
}

export function getToolBySlug(
  slug: string,
  hub?: ToolHub
): ToolItem | undefined {
  return toolsRegistry.find(
    (tool) => tool.slug === slug && (hub ? tool.hub === hub : true)
  );
}

export function getToolHref(tool: ToolItem): string {
  return `/${tool.hub}/${tool.slug}`;
}

export function getToolTitle(tool: ToolItem, lang: Language): string {
  return lang === 'th' ? tool.name : tool.englishName;
}

export function getToolDescription(tool: ToolItem, lang: Language): string {
  return lang === 'th' ? tool.description : tool.englishDescription;
}

export function getCategoryLabel(
  category: 'All' | ToolCategory,
  lang: Language
): string {
  return CATEGORY_LABELS[category]?.[lang] ?? category;
}
