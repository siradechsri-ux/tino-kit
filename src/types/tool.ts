export type ToolHub =
  | 'images'
  | 'pdf'
  | 'data'
  | 'developer'
  | 'text'
  | 'design'
  | 'career'
  | 'files'
  | 'utilities'
  | 'business'
  | 'social'
  | 'security'
  | 'media';

export type ActiveToolHub = 'data' | 'developer' | 'text' | 'utilities' | 'security';

export type DataCategory = 'CSV' | 'JSON' | 'YAML' | 'SQL' | 'Stats' | 'Mock';

export type UtilityCategory =
  | 'Converter'
  | 'Calculator'
  | 'Finance'
  | 'Date & Time'
  | 'QR & Barcode'
  | 'Random'
  | 'Timers'
  | 'Health & Life'
  | 'Design & CSS'
  | 'Audio';

export type DeveloperCategory =
  | 'Encoding'
  | 'Regex'
  | 'Formatters'
  | 'JSON & Data'
  | 'Web & HTTP'
  | 'Network & Unix'
  | 'Git & SemVer'
  | 'Playgrounds'
  | 'Reference'
  | 'Assets & CSS'
  | 'Security & Keys';

export type TextCategory =
  | 'Markdown'
  | 'Counters'
  | 'Case'
  | 'Clean & Lines'
  | 'Extract & Diff'
  | 'Unicode & Fancy'
  | 'PDF & Privacy';

export type SecurityCategory =
  | 'Passwords & Keys'
  | 'Encryption'
  | 'Hashing & Files'
  | 'JWT & Auth'
  | 'Metadata & Privacy'
  | 'PDF Security';

export type ToolCategory =
  | DataCategory
  | UtilityCategory
  | DeveloperCategory
  | TextCategory
  | SecurityCategory;

export type ToolIconName =
  | 'Braces'
  | 'Table2'
  | 'ArrowLeftRight'
  | 'Sparkles'
  | 'FileCode2'
  | 'Database'
  | 'Calculator'
  | 'Ruler'
  | 'TrendingUp'
  | 'Clock'
  | 'BarChart3'
  | 'GitCompare'
  | 'QrCode'
  | 'Barcode'
  | 'Dices'
  | 'Timer'
  | 'HeartPulse'
  | 'LayoutGrid'
  | 'Volume2'
  | 'Binary'
  | 'Shield'
  | 'Lock'
  | 'KeyRound'
  | 'Fingerprint'
  | 'Type'
  | 'FileText'
  | 'Terminal'
  | 'Globe'
  | 'GitBranch'
  | 'Regex'
  | 'Palette'
  | 'EyeOff';

export interface ToolItem {
  id: string;
  slug: string;
  hub: ToolHub;
  name: string;
  englishName: string;
  description: string;
  englishDescription: string;
  category: ToolCategory;
  tags: string[];
  version: string;
  isFeatured?: boolean;
  icon: ToolIconName;
}

export type ToolMetadata = ToolItem;
