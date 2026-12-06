'use client';

import Link from 'next/link';
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Barcode,
  Binary,
  Braces,
  Calculator,
  Clock,
  Database,
  Dices,
  EyeOff,
  FileCode2,
  FileText,
  Fingerprint,
  GitBranch,
  GitCompare,
  Globe,
  HeartPulse,
  KeyRound,
  LayoutGrid,
  Lock,
  Palette,
  QrCode,
  Regex,
  Ruler,
  Shield,
  Sparkles,
  Star,
  Table2,
  Terminal,
  Timer,
  TrendingUp,
  Type,
  Volume2,
  type LucideIcon,
} from 'lucide-react';
import type { ToolIconName, ToolItem } from '@/types/tool';
import {
  CATEGORY_COLORS,
  getCategoryLabel,
  getToolDescription,
  getToolHref,
  getToolTitle,
} from '@/data/toolsRegistry';
import { useLanguage } from '@/hooks/useLanguage';

const ICON_MAP: Record<ToolIconName, LucideIcon> = {
  Braces,
  Table2,
  ArrowLeftRight,
  Sparkles,
  FileCode2,
  Database,
  Calculator,
  Ruler,
  TrendingUp,
  Clock,
  BarChart3,
  GitCompare,
  QrCode,
  Barcode,
  Dices,
  Timer,
  HeartPulse,
  LayoutGrid,
  Volume2,
  Binary,
  Shield,
  Lock,
  KeyRound,
  Fingerprint,
  Type,
  FileText,
  Terminal,
  Globe,
  GitBranch,
  Regex,
  Palette,
  EyeOff,
};

interface ToolCardProps {
  tool: ToolItem;
  isFavorite: boolean;
  onToggleFavorite: (slug: string) => void;
}

export function ToolCard({
  tool,
  isFavorite,
  onToggleFavorite,
}: ToolCardProps) {
  const { lang, t } = useLanguage();
  const Icon = ICON_MAP[tool.icon] ?? Braces;
  const catColor = CATEGORY_COLORS[tool.category];

  return (
    <Link
      href={getToolHref(tool)}
      className="jk-card jk-card-interactive group relative flex flex-col justify-between overflow-hidden p-4"
    >
      <div>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              style={{
                backgroundColor: 'var(--cat)',
                color: 'var(--on-cat)',
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs transition-transform group-hover:scale-105"
            >
              <Icon className="h-4 w-4" />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span
                style={{
                  borderColor: `color-mix(in srgb, ${catColor} 35%, transparent)`,
                  backgroundColor: `color-mix(in srgb, ${catColor} 14%, transparent)`,
                  color: catColor,
                }}
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
              >
                <span
                  style={{ backgroundColor: catColor }}
                  className="h-1.5 w-1.5 rounded-full"
                />
                {getCategoryLabel(tool.category, lang)}
              </span>
              <span className="inline-flex items-center rounded-full border border-[var(--mint)]/30 bg-[var(--mint)]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--mint)]">
                Local
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite(tool.slug);
            }}
            className={`rounded-lg p-1.5 transition-colors ${
              isFavorite
                ? 'bg-[#f2c14e]/15 text-[#f2c14e]'
                : 'text-[var(--ink-4)] hover:bg-[var(--hover)] hover:text-[var(--ink)]'
            }`}
            aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}
          >
            <Star
              className={`h-3.5 w-3.5 ${isFavorite ? 'fill-[#f2c14e]' : ''}`}
            />
          </button>
        </div>

        <h3 className="text-sm font-bold tracking-tight text-[var(--ink)]">
          {getToolTitle(tool, lang)}
        </h3>
        {lang === 'th' && (
          <div className="mt-0.5 font-mono text-[10px] text-[var(--ink-4)]">
            {tool.englishName}
          </div>
        )}
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--ink-3)]">
          {getToolDescription(tool, lang)}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--line-soft)] pt-2.5">
        <div className="flex flex-wrap gap-1 overflow-hidden">
          {tool.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-3)]"
            >
              #{tag}
            </span>
          ))}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[var(--ink-2)] transition-colors group-hover:text-[var(--cat)]">
          <span>{t('เปิดใช้', 'Open')}</span>
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
