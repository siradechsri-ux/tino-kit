'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  Keyboard,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import {
  CATEGORY_COLORS,
  HUB_META,
  getCategoryLabel,
  getToolDescription,
  getToolHref,
  getToolTitle,
  getToolsByHub,
} from '@/data/toolsRegistry';
import { useToolPreferences } from '@/hooks/useLocalStorage';
import { useLanguage } from '@/hooks/useLanguage';
import { copyToClipboard, downloadFile } from '@/lib/downloadFile';
import { openShortcutsModal } from './ShortcutsModal';

interface ToolWorkspaceProps {
  tool: ToolItem;
  toolbar?: ReactNode;
  banner?: ReactNode;
  inputTitle?: string;
  inputActions?: ReactNode;
  leftPane: ReactNode;
  outputTitle?: string;
  outputActions?: ReactNode;
  rightPane: ReactNode;
  outputValue?: string;
  downloadFilename?: string;
  downloadMimeType?: string;
}

export function ToolWorkspace({
  tool,
  toolbar,
  banner,
  inputTitle,
  inputActions,
  leftPane,
  outputTitle,
  outputActions,
  rightPane,
  outputValue = '',
  downloadFilename = 'output.txt',
  downloadMimeType = 'text/plain;charset=utf-8',
}: ToolWorkspaceProps) {
  const { lang, t } = useLanguage();
  const { isFavorite, toggleFavorite, recordRecent } = useToolPreferences();
  const [copied, setCopied] = useState(false);
  const [relatedOpen, setRelatedOpen] = useState(false);
  const relatedRef = useRef<HTMLDivElement>(null);

  const favorite = isFavorite(tool.slug);
  const hubMeta = HUB_META[tool.hub];
  const categoryColor = CATEGORY_COLORS[tool.category];
  const hasOutput = outputValue.trim().length > 0;

  useEffect(() => {
    recordRecent(tool.slug, tool.hub);
  }, [tool.slug, tool.hub, recordRecent]);

  useEffect(() => {
    if (!relatedOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (relatedRef.current && !relatedRef.current.contains(e.target as Node)) {
        setRelatedOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRelatedOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [relatedOpen]);

  const relatedTools = useMemo(() => {
    const hubTools = getToolsByHub(tool.hub).filter((item) => item.slug !== tool.slug);
    const sameCategory = hubTools.filter((item) => item.category === tool.category);
    const tagSet = new Set(tool.tags.map((tag) => tag.toLowerCase()));
    const byTag = hubTools.filter(
      (item) =>
        item.category !== tool.category &&
        item.tags.some((tag) => tagSet.has(tag.toLowerCase()))
    );
    const rest = hubTools.filter(
      (item) => item.category !== tool.category && !byTag.includes(item)
    );
    return [...sameCategory, ...byTag, ...rest].slice(0, 6);
  }, [tool]);

  const outputStats = useMemo(() => {
    if (!hasOutput) return null;
    const chars = outputValue.length;
    const lines = outputValue.split(/\r?\n/).length;
    return { chars, lines };
  }, [hasOutput, outputValue]);

  const handleCopy = async () => {
    if (!hasOutput) return;
    const ok = await copyToClipboard(outputValue);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    if (!hasOutput) return;
    downloadFile(outputValue, downloadFilename, downloadMimeType);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header Bar */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-3)]">
            <Link
              href={hubMeta.path}
              className="inline-flex items-center gap-1 font-medium text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {lang === 'th' ? hubMeta.nameTh : hubMeta.nameEn}
            </Link>
            <span className="text-[var(--ink-4)]">/</span>
            <span className="font-mono text-[var(--ink-4)]">{tool.slug}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
              {getToolTitle(tool, lang)}
            </h1>
            <span
              style={{
                borderColor: `color-mix(in srgb, ${categoryColor} 40%, transparent)`,
                backgroundColor: `color-mix(in srgb, ${categoryColor} 16%, transparent)`,
                color: categoryColor,
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
            >
              <span
                style={{ backgroundColor: categoryColor }}
                className="h-1.5 w-1.5 rounded-full"
              />
              {getCategoryLabel(tool.category, lang)}
            </span>
            <span className="rounded-full border border-[var(--edge)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-3)]">
              v{tool.version}
            </span>
          </div>

          <p className="max-w-3xl text-sm text-[var(--ink-2)]">
            {getToolDescription(tool, lang)}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--mint)]/35 bg-[var(--mint)]/15 px-3 py-1.5 text-xs font-semibold text-[var(--mint)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t('ประมวลผลในเครื่อง', 'Local Processing')}
          </span>

          {/* Related Tools Dropdown (JellyKit Style) */}
          <div ref={relatedRef} className="relative">
            <button
              type="button"
              onClick={() => setRelatedOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--edge)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-2)] transition-colors hover:border-[var(--edge-strong)] hover:text-[var(--ink)]"
              aria-expanded={relatedOpen}
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--cat)]" />
              <span>{t('ที่เกี่ยวข้อง', 'Related')}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  relatedOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {relatedOpen && (
              <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface)] shadow-2xl">
                <div className="border-b border-[var(--line-soft)] px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-3)]">
                  {t('เครื่องมือที่เกี่ยวข้องที่คุณอาจต้องการ', 'You may also need')}
                </div>
                <ul className="max-h-72 space-y-0.5 overflow-y-auto p-1.5">
                  {relatedTools.map((rel) => (
                    <li key={rel.id}>
                      <Link
                        href={getToolHref(rel)}
                        onClick={() => setRelatedOpen(false)}
                        className="group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition-colors hover:bg-[var(--hover)]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[var(--ink)]">
                            {getToolTitle(rel, lang)}
                          </p>
                          <p className="truncate text-[11px] text-[var(--ink-3)]">
                            {getToolDescription(rel, lang)}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-4)] group-hover:translate-x-0.5 group-hover:text-[var(--cat)]" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-[var(--line-soft)] bg-[var(--paper-2)] px-3.5 py-2">
                  <Link
                    href={hubMeta.path}
                    onClick={() => setRelatedOpen(false)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--cat)] hover:underline"
                  >
                    {t(
                      `ดูเครื่องมือทั้งหมดใน ${hubMeta.shortTh}`,
                      `All ${hubMeta.nameEn} tools`
                    )}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleFavorite(tool.slug)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              favorite
                ? 'border-[#f2c14e]/45 bg-[#f2c14e]/15 text-[#f2c14e]'
                : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)]'
            }`}
            aria-label={favorite ? 'Remove favorite' : 'Add favorite'}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                favorite ? 'fill-[#f2c14e] text-[#f2c14e]' : 'text-[var(--ink-3)]'
              }`}
            />
            {favorite ? t('รายการโปรด', 'Favorited') : t('ติดดาว', 'Favorite')}
          </button>
        </div>
      </div>

      {/* Optional Controls Toolbar */}
      {toolbar && <div className="jk-card mb-4 p-3">{toolbar}</div>}

      {/* Optional Status / Analytics Banner */}
      {banner && <div className="mb-4">{banner}</div>}

      {/* Standard Split-Pane Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left Pane: Input */}
        <section className="jk-card flex min-h-[520px] flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--edge)] bg-[var(--surface-2)]/70 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--ink-3)]" />
              <h2 className="text-xs font-bold tracking-wide text-[var(--ink-2)]">
                {inputTitle ?? t('ข้อมูลนำเข้า (Input)', 'Input')}
              </h2>
            </div>
            {inputActions && (
              <div className="flex flex-wrap items-center gap-1.5">
                {inputActions}
              </div>
            )}
          </div>
          <div className="flex flex-1 flex-col overflow-hidden">{leftPane}</div>
        </section>

        {/* Right Pane: Output */}
        <section className="jk-card flex min-h-[520px] flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--edge)] bg-[var(--surface-2)]/70 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span
                style={{ backgroundColor: 'var(--cat)' }}
                className="h-2 w-2 rounded-full"
              />
              <h2 className="text-xs font-bold tracking-wide text-[var(--ink-2)]">
                {outputTitle ?? t('ผลลัพธ์ (Output)', 'Output')}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {outputActions}
              <button
                type="button"
                onClick={handleCopy}
                disabled={!hasOutput}
                className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                    <span className="text-[var(--success)]">
                      {t('คัดลอกแล้ว', 'Copied')}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t('คัดลอก', 'Copy')}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!hasOutput}
                className="jk-btn-primary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs transition-all disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t('ดาวน์โหลด', 'Download')}</span>
              </button>
            </div>
          </div>
          <div className="flex flex-1 flex-col overflow-hidden">
            {rightPane}
          </div>
        </section>
      </div>

      {/* Bottom Live Status Bar (JellyKit Style) */}
      <div
        role="status"
        className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--edge)] bg-[var(--surface)]/80 px-4 py-2 text-[11px] text-[var(--ink-3)]"
      >
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--mint)]" />
          <span>
            {outputStats
              ? t(
                  `พร้อมคัดลอก / ดาวน์โหลด · ${outputStats.chars.toLocaleString()} ตัวอักษร · ${outputStats.lines.toLocaleString()} บรรทัด`,
                  `Ready · ${outputStats.chars.toLocaleString()} chars · ${outputStats.lines.toLocaleString()} lines`
                )
              : t(
                  'พร้อมทำงาน — วางข้อมูลหรือปรับค่าด้านซ้ายเพื่อประมวลผลทันที',
                  'Ready — paste input or adjust controls on the left'
                )}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openShortcutsModal}
            className="inline-flex items-center gap-1 text-[var(--ink-3)] hover:text-[var(--ink)]"
          >
            <Keyboard className="h-3 w-3" />
            <span>{t('คีย์ลัด (Shift+?)', 'Shortcuts (Shift+?)')}</span>
          </button>
          <span className="text-[var(--ink-4)]">·</span>
          <span>
            {t(
              'ประมวลผลในเบราว์เซอร์นี้ · ไม่อัปโหลด',
              'Runs in this browser · nothing uploaded'
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
