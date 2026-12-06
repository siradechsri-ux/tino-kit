'use client';

import { useEffect, useState } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

export const OPEN_SHORTCUTS_EVENT = 'tino-kit:open-shortcuts';

export function openShortcutsModal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_SHORTCUTS_EVENT));
  }
}

export function ShortcutsModal() {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        setIsOpen(false);
        return;
      }
      if (!isInput && e.key === '?' && e.shiftKey) {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    const onOpen = () => setIsOpen(true);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_SHORTCUTS_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_SHORTCUTS_EVENT, onOpen);
    };
  }, []);

  if (!isOpen) return null;

  const sections = [
    {
      titleTh: 'คีย์ลัดทั่วไป (Global)',
      titleEn: 'Global Shortcuts',
      items: [
        { keys: ['Ctrl', 'K'], th: 'ค้นหาทุกเครื่องมือ หมวดหมู่ และหน้าตั้งค่า', en: 'Search tools, hubs, and pages' },
        { keys: ['Shift', '?'], th: 'เปิด / ปิดหน้าต่างคู่มือคีย์ลัดนี้', en: 'Toggle keyboard shortcuts cheatsheet' },
        { keys: ['Esc'], th: 'ปิดหน้าต่าง Modal หรือเมนูที่เปิดอยู่', en: 'Close active modal or popover' },
      ],
    },
    {
      titleTh: 'หน้าหลัก (Home Dashboard & Universal Drop)',
      titleEn: 'Home Dashboard & Universal Drop',
      items: [
        { keys: ['Ctrl', 'V'], th: 'วางข้อความหรือไฟล์ทันทีเพื่อตรวจจับชนิดและแนะนำเครื่องมือ', en: 'Paste text or file to auto-detect and suggest tools' },
      ],
    },
    {
      titleTh: 'การนำทางภายใน Command Palette',
      titleEn: 'Command Palette Navigation',
      items: [
        { keys: ['↑', '↓'], th: 'เลื่อนขึ้น-ลงเลือกผลลัพธ์', en: 'Move selection up or down' },
        { keys: ['Enter'], th: 'เปิดเครื่องมือหรือหน้าที่เลือกทันที', en: 'Open selected tool or page' },
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-[2px]"
      onClick={() => setIsOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label={t('คีย์ลัดแป้นพิมพ์', 'Keyboard shortcuts')}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--edge)] px-5 py-4">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-[var(--cat)]" />
            <h2 className="text-sm font-extrabold text-[var(--ink)]">
              {t('คีย์ลัดแป้นพิมพ์ (Keyboard Shortcuts)', 'Keyboard Shortcuts')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="rounded-lg p-1 text-[var(--ink-3)] hover:bg-[var(--hover)] hover:text-[var(--ink)]"
            aria-label={t('ปิด', 'Close')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5">
          {sections.map((sec) => (
            <div key={sec.titleEn} className="space-y-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-3)]">
                {t(sec.titleTh, sec.titleEn)}
              </h3>
              <div className="space-y-1.5">
                {sec.items.map((item) => (
                  <div
                    key={item.en}
                    className="flex items-center justify-between gap-4 rounded-xl border border-[var(--edge)] bg-[var(--field)] px-3 py-2 text-xs"
                  >
                    <span className="text-[var(--ink-2)]">
                      {t(item.th, item.en)}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="rounded-md border border-[var(--edge-strong)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--ink)]"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--edge)] bg-[var(--paper-2)] px-5 py-3 text-[11px] text-[var(--ink-3)]">
          <span>{t('รองรับทั้ง Windows (Ctrl) และ macOS (⌘)', 'Works with Windows (Ctrl) and macOS (⌘)')}</span>
          <kbd className="rounded border border-[var(--edge)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px]">
            ESC
          </kbd>
        </div>
      </div>
    </div>
  );
}
