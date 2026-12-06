'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, Clock, Copy, Pause, Play, RefreshCw } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { copyToClipboard } from '@/lib/downloadFile';
import { useLanguage } from '@/hooks/useLanguage';

const TIMEZONES = [
  { id: 'Asia/Bangkok', label: 'กรุงเทพฯ / ไทย (UTC+7)' },
  { id: 'UTC', label: 'UTC (เวลามาตรฐานสากล)' },
  { id: 'Asia/Tokyo', label: 'โตเกียว (UTC+9)' },
  { id: 'Asia/Singapore', label: 'สิงคโปร์ (UTC+8)' },
  { id: 'Europe/London', label: 'ลอนดอน (GMT/BST)' },
  { id: 'America/New_York', label: 'นิวยอร์ก (EST/EDT)' },
] as const;

function formatRelativeThai(targetMs: number, nowMs: number): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const abs = Math.abs(diffSec);
  const isFuture = diffSec > 0;

  if (abs < 5) return 'เมื่อสักครู่';

  const wrap = (text: string) => (isFuture ? `อีก ${text}` : `${text}ที่แล้ว`);

  if (abs < 60) return wrap(`${abs} วินาที`);
  const mins = Math.round(abs / 60);
  if (mins < 60) return wrap(`${mins} นาที`);
  const hours = Math.round(abs / 3600);
  if (hours < 24) return wrap(`${hours} ชั่วโมง`);
  const days = Math.round(abs / 86400);
  if (days < 30) return wrap(`${days} วัน`);
  const months = Math.round(days / 30);
  if (months < 12) return wrap(`${months} เดือน`);
  const years = (days / 365.25).toFixed(1);
  return wrap(`${years} ปี`);
}

function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds()
  )}`;
}

export function TimestampConverter({ tool }: { tool: ToolItem }) {
  const { t } = useLanguage();
  const [liveNow, setLiveNow] = useState<number>(1796558400000);
  const [isTicking, setIsTicking] = useState(true);
  const [unixInput, setUnixInput] = useState('1796558400');
  const [dateInput, setDateInput] = useState('2026-12-06T19:00:00');
  const [timezone, setTimezone] = useState<string>('Asia/Bangkok');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const syncNow = () => setLiveNow(Date.now());
    const initTimer = setTimeout(syncNow, 0);
    if (!isTicking) return () => clearTimeout(initTimer);

    const interval = setInterval(syncNow, 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [isTicking]);

  const parsedDate = useMemo<Date | null>(() => {
    const raw = unixInput.trim();
    if (!raw) return null;
    const num = Number(raw);
    if (!Number.isFinite(num)) return null;
    // Automatically treat >= 1e12 as milliseconds, otherwise seconds
    const ms = Math.abs(num) >= 1e12 ? num : num * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }, [unixInput]);

  const handleUseNow = () => {
    const now = Date.now();
    setLiveNow(now);
    setUnixInput(String(Math.floor(now / 1000)));
    setDateInput(toDatetimeLocalValue(new Date(now)));
  };

  const handleDatePickerChange = (val: string) => {
    setDateInput(val);
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) {
      setUnixInput(String(Math.floor(d.getTime() / 1000)));
    }
  };

  const formattedItems = useMemo(() => {
    if (!parsedDate) return [];
    const ms = parsedDate.getTime();
    const sec = Math.floor(ms / 1000);

    const thaiFormatted = new Intl.DateTimeFormat('th-TH', {
      timeZone: timezone,
      dateStyle: 'full',
      timeStyle: 'medium',
    }).format(parsedDate);

    const tzIsoLike = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(parsedDate);

    return [
      { key: 'sec', label: 'Unix Timestamp (วินาที)', value: String(sec) },
      { key: 'ms', label: 'Unix Timestamp (มิลลิวินาที)', value: String(ms) },
      { key: 'thai', label: `วันที่ภาษาไทย (${timezone})`, value: thaiFormatted },
      { key: 'tz', label: `เวลาตามเขตเวลา (${timezone})`, value: tzIsoLike },
      { key: 'iso', label: 'ISO 8601 (UTC)', value: parsedDate.toISOString() },
      { key: 'rfc', label: 'RFC 2822 / GMT', value: parsedDate.toUTCString() },
      {
        key: 'rel',
        label: 'เวลาสัมพัทธ์',
        value: formatRelativeThai(ms, liveNow),
      },
    ];
  }, [parsedDate, timezone, liveNow]);

  const jsonExport = useMemo(() => {
    if (formattedItems.length === 0) return '';
    const obj: Record<string, string> = {};
    for (const item of formattedItems) {
      obj[item.key] = item.value;
    }
    return JSON.stringify(obj, null, 2);
  }, [formattedItems]);

  const handleCopyItem = async (key: string, val: string) => {
    const ok = await copyToClipboard(val);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1400);
    }
  };

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ป้อน Unix Timestamp หรือเลือกวันเวลา', 'Unix Timestamp / Date Input')}
      outputTitle={t('ผลการแปลงเวลาทุกรูปแบบ', 'Converted Formats')}
      outputValue={jsonExport}
      downloadFilename="timestamp-converted.json"
      downloadMimeType="application/json;charset=utf-8"
      banner={
        <div className="hub-hero flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 text-[var(--cat)]" />
            <span className="text-xs font-semibold text-[var(--ink-2)]">
              {t('Unix ปัจจุบัน:', 'Current Unix:')}
            </span>
            <span className="font-mono text-base font-extrabold text-[var(--ink)]">
              {Math.floor(liveNow / 1000)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsTicking((prev) => !prev)}
              className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
            >
              {isTicking ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  {t('หยุดชั่วคราว', 'Pause')}
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {t('เดินต่อ', 'Resume')}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleUseNow}
              className="jk-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t('ใช้เวลาปัจจุบัน', 'Use Now')}
            </button>
          </div>
        </div>
      }
      leftPane={
        <div className="flex flex-1 flex-col justify-between gap-5 p-5">
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                Unix Timestamp (วินาที หรือ มิลลิวินาที — ตรวจจับอัตโนมัติ)
              </span>
              <input
                type="text"
                value={unixInput}
                onChange={(e) => setUnixInput(e.target.value)}
                placeholder="เช่น 1796558400 หรือ 1796558400000"
                className="jk-input w-full rounded-xl px-4 py-3 font-mono text-lg font-bold"
              />
            </label>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--edge)]" />
              <span className="text-[11px] font-medium text-[var(--ink-4)]">
                หรือเลือกจากปฏิทิน
              </span>
              <div className="h-px flex-1 bg-[var(--edge)]" />
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                วันที่และเวลา (Local Time)
              </span>
              <input
                type="datetime-local"
                step="1"
                value={dateInput}
                onChange={(e) => handleDatePickerChange(e.target.value)}
                className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                เขตเวลาที่แสดงผล (Timezone)
              </span>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="jk-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.id} value={tz.id}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface-2)]/50 px-3.5 py-3 text-xs text-[var(--ink-3)]">
            ระบบแยกให้อัตโนมัติระหว่าง{' '}
            <span className="font-mono text-[var(--ink-2)]">10 หลัก (วินาที)</span>{' '}
            และ{' '}
            <span className="font-mono text-[var(--ink-2)]">13 หลัก (มิลลิวินาที)</span>
          </div>
        </div>
      }
      rightPane={
        <div className="flex flex-1 flex-col overflow-y-auto p-4">
          {formattedItems.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-xs text-[var(--danger)]">
              รูปแบบ Timestamp ไม่ถูกต้อง กรุณาป้อนเป็นตัวเลข
            </div>
          ) : (
            <ul className="space-y-2.5">
              {formattedItems.map((item) => (
                <li
                  key={item.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--edge)] bg-[var(--field)] px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-[var(--ink-3)]">
                      {item.label}
                    </div>
                    <div className="mt-0.5 break-all font-mono text-sm font-semibold text-[var(--ink)]">
                      {item.value}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyItem(item.key, item.value)}
                    className="shrink-0 rounded-lg p-1.5 text-[var(--ink-3)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                    title="คัดลอกค่านี้"
                  >
                    {copiedKey === item.key ? (
                      <Check className="h-4 w-4 text-[var(--success)]" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      }
    />
  );
}
