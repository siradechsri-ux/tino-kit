'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ClipboardPaste,
  FileUp,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  HUB_META,
  getToolDescription,
  getToolHref,
  getToolTitle,
} from '@/data/toolsRegistry';
import { useLanguage } from '@/hooks/useLanguage';
import { useToolPreferences } from '@/hooks/useLocalStorage';
import {
  detectDroppedFile,
  detectTextPayload,
  formatBytes,
  type DetectedDropResult,
} from '@/lib/universalDrop';

const SUPPORTED_BADGES = [
  'JSON',
  'CSV',
  'JWT',
  'URL',
  'SQL',
  'YAML',
  'Markdown',
  'Image',
  'PDF',
  'Binary',
];

export function UniversalDropZone() {
  const { lang, t } = useLanguage();
  const { recordRecentFile } = useToolPreferences();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pasteBoxOpen, setPasteBoxOpen] = useState(false);
  const [pasteDraft, setPasteDraft] = useState('');
  const [result, setResult] = useState<DetectedDropResult | null>(null);
  const [clipboardError, setClipboardError] = useState('');

  const handleFile = useCallback(
    async (file: File) => {
      setClipboardError('');
      const detected = await detectDroppedFile(file);
      setResult(detected);
      recordRecentFile({
        name: file.name,
        size: file.size,
        mime: file.type || 'application/octet-stream',
        kindTh: detected.kindTh,
        kindEn: detected.kindEn,
        suggestedHref: detected.recommendedTools[0]
          ? getToolHref(detected.recommendedTools[0])
          : undefined,
      });
    },
    [recordRecentFile]
  );

  const handleText = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setClipboardError('');
    const detected = detectTextPayload(trimmed);
    setResult(detected);
    setPasteBoxOpen(false);
  }, []);

  // Global Ctrl+V paste support on Home Dashboard when user isn't typing in an input
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const files = e.clipboardData?.files;
      if (files && files.length > 0) {
        e.preventDefault();
        void handleFile(files[0]);
        return;
      }
      const text = e.clipboardData?.getData('text');
      if (text && text.trim()) {
        e.preventDefault();
        handleText(text);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFile, handleText]);

  const handleClipboardButton = async () => {
    setClipboardError('');
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        handleText(text);
      } else {
        setPasteBoxOpen(true);
      }
    } catch {
      setPasteBoxOpen(true);
      setClipboardError(
        t(
          'เบราว์เซอร์ไม่อนุญาตให้อ่านคลิปบอร์ดอัตโนมัติ กรุณาวางข้อความในช่องด้านล่างแทน',
          'Clipboard access was blocked — paste your text in the box below instead.'
        )
      );
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
          void handleFile(file);
          return;
        }
        const text = e.dataTransfer.getData('text');
        if (text) handleText(text);
      }}
      className={`relative flex flex-col justify-between rounded-2xl border-2 border-dashed p-5 transition-all sm:p-6 ${
        isDragging
          ? 'border-[var(--cat)] bg-[var(--cat)]/15 shadow-lg'
          : 'border-[var(--edge-strong)] bg-[var(--surface)]/95 hover:border-[var(--cat)]/70'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
          e.target.value = '';
        }}
      />

      {/* Top Tag Row */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink-2)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--cat)]" />
          {t('Universal Drop · ตรวจจับอัตโนมัติ', 'Universal Drop')}
        </span>
        {result && (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setPasteDraft('');
              setPasteBoxOpen(false);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--edge)] bg-[var(--field)] px-2 py-1 text-[11px] font-medium text-[var(--ink-3)] hover:text-[var(--ink)]"
          >
            <X className="h-3 w-3" />
            {t('ล้างผลลัพธ์', 'Clear')}
          </button>
        )}
      </div>

      {/* Main Drop Content or Detected Results */}
      {!result ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface-2)] text-[var(--ink)] transition-transform hover:scale-105"
              aria-label={t('เลือกไฟล์', 'Choose file')}
            >
              <Plus className="h-6 w-6" />
            </button>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[var(--ink)]">
                {t('ลากวางอะไรก็ได้ที่นี่', 'Drop anything')}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-3)]">
                {t(
                  'วางไฟล์หรือกด Ctrl+V วางข้อความ ระบบจะวิเคราะห์ชนิดให้และแนะนำเครื่องมือที่เหมาะที่สุดทันที',
                  'Drop any file or press Ctrl+V — we will detect what it is and recommend the best local tools.'
                )}
              </p>
            </div>
          </div>

          {/* Supported Kinds Pills */}
          <div className="flex flex-wrap gap-1.5">
            {SUPPORTED_BADGES.map((badge) => (
              <span
                key={badge}
                className="rounded-md border border-[var(--edge)] bg-[var(--field)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-3)]"
              >
                {badge}
              </span>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="jk-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
            >
              <FileUp className="h-3.5 w-3.5" />
              {t('เลือกไฟล์จากเครื่อง', 'Choose file')}
            </button>
            <button
              type="button"
              onClick={handleClipboardButton}
              className="jk-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              {t('วางข้อความ', 'Paste')}
              <kbd className="rounded bg-[var(--surface-2)] px-1 py-0.5 font-mono text-[10px] text-[var(--ink-3)]">
                Ctrl V
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setPasteBoxOpen((v) => !v)}
              className="rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--ink-3)] hover:bg-[var(--hover)] hover:text-[var(--ink)]"
            >
              {t('พิมพ์ / วางเอง', 'Type / Paste')}
            </button>
          </div>

          {pasteBoxOpen && (
            <div className="space-y-2 rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3">
              {clipboardError && (
                <p className="text-[11px] text-[#f2c14e]">{clipboardError}</p>
              )}
              <textarea
                value={pasteDraft}
                onChange={(e) => setPasteDraft(e.target.value)}
                rows={3}
                placeholder={t(
                  'วาง JSON, CSV, ลิงก์ URL, โทเค็น JWT, คำสั่ง cURL, SQL หรือข้อความใดก็ได้...',
                  'Paste JSON, CSV, URL, JWT token, cURL, SQL, or any text...'
                )}
                className="w-full resize-none rounded-lg border border-[var(--edge)] bg-[var(--surface)] p-2.5 font-mono text-xs text-[var(--ink)] focus:border-[var(--cat)] focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {[
                    { label: 'JSON', val: '{"app":"Tino Kit","tools":368,"local":true}' },
                    { label: 'URL+UTM', val: 'https://tinokit.dev/data?utm_source=line&fbclid=abc123' },
                    { label: 'CIDR', val: '192.168.10.0/24' },
                  ].map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => handleText(sample.val)}
                      className="rounded-md border border-[var(--edge)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-3)] hover:text-[var(--ink)]"
                    >
                      {t(`ลอง ${sample.label}`, `Try ${sample.label}`)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleText(pasteDraft)}
                  disabled={!pasteDraft.trim()}
                  className="jk-btn-primary rounded-lg px-3 py-1 text-xs disabled:opacity-40"
                >
                  {t('วิเคราะห์ทันที', 'Analyze')}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="rounded-xl border border-[var(--cat)]/40 bg-[var(--cat)]/10 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[var(--cat)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--on-cat)]">
                  {lang === 'th' ? result.kindTh : result.kindEn}
                </span>
                <span className="truncate font-mono text-xs font-semibold text-[var(--ink)]">
                  {result.title}
                </span>
              </div>
              <span className="font-mono text-[11px] text-[var(--ink-3)]">
                {formatBytes(result.sizeBytes)}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[var(--ink-2)]">
              {lang === 'th' ? result.summaryTh : result.summaryEn}
            </p>
            <pre className="mt-2 max-h-16 overflow-hidden rounded-lg bg-[var(--field)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink-3)]">
              {result.previewText}
            </pre>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-3)]">
              {t(
                `เครื่องมือที่แนะนำ (${result.recommendedTools.length})`,
                `Recommended Tools (${result.recommendedTools.length})`
              )}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {result.recommendedTools.map((tool) => {
                const meta = HUB_META[tool.hub];
                return (
                  <Link
                    key={tool.id}
                    href={getToolHref(tool)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--edge)] bg-[var(--field)] px-3 py-2 transition-all hover:border-[var(--cat)]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.accentHex }}
                        />
                        <span className="truncate text-xs font-bold text-[var(--ink)]">
                          {getToolTitle(tool, lang)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--ink-3)]">
                        {getToolDescription(tool, lang)}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-4)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--cat)]" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Privacy Footer inside Drop Card */}
      <div className="mt-4 flex items-center justify-between border-t border-[var(--line-soft)] pt-3 text-[11px] text-[var(--ink-3)]">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--mint)]" />
          {t('ไม่มีข้อมูลใดออกจากเครื่องของคุณ', 'Nothing leaves this device')}
        </span>
        <Link href="/privacy" className="font-semibold text-[var(--ink-2)] hover:text-[var(--ink)]">
          {t('ดูรายละเอียด →', 'How it works →')}
        </Link>
      </div>
    </div>
  );
}
