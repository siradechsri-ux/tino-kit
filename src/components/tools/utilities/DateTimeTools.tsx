'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type DateTimeMode =
  | 'timezone'
  | 'world-clock'
  | 'date-diff'
  | 'working-days'
  | 'add-days'
  | 'time-calc'
  | 'duration'
  | 'week-number'
  | 'iso-8601'
  | 'relative-time'
  | 'countdown'
  | 'age';

const CITIES = [
  { tz: 'Asia/Bangkok', th: 'กรุงเทพฯ', en: 'Bangkok' },
  { tz: 'Asia/Tokyo', th: 'โตเกียว', en: 'Tokyo' },
  { tz: 'Asia/Singapore', th: 'สิงคโปร์', en: 'Singapore' },
  { tz: 'UTC', th: 'UTC สากล', en: 'UTC' },
  { tz: 'Europe/London', th: 'ลอนดอน', en: 'London' },
  { tz: 'Europe/Berlin', th: 'เบอร์ลิน', en: 'Berlin' },
  { tz: 'America/New_York', th: 'นิวยอร์ก', en: 'New York' },
  { tz: 'America/Los_Angeles', th: 'ลอสแอนเจลิส', en: 'Los Angeles' },
  { tz: 'Australia/Sydney', th: 'ซิดนีย์', en: 'Sydney' },
];

function getIsoWeekInfo(date: Date) {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
  );
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / 86400000) + 1;
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    weekNo,
    isoYear: d.getUTCFullYear(),
    dayOfYear,
    range: `${monday.toISOString().slice(0, 10)} → ${sunday.toISOString().slice(0, 10)}`,
  };
}

function parseDurationSeconds(text: string): number {
  let total = 0;
  const lines = text
    .split(/[\n+]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of lines) {
    const sign = part.startsWith('-') ? -1 : 1;
    const clean = part.replace(/^[+-]\s*/, '');
    if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(clean)) {
      const segs = clean.split(':').map(Number);
      const sec =
        segs.length === 3
          ? segs[0] * 3600 + segs[1] * 60 + segs[2]
          : segs[0] * 60 + segs[1];
      total += sign * sec;
    } else {
      let sub = 0;
      const matches = clean.matchAll(/(\d+(?:\.\d+)?)\s*(d|h|m|s)/gi);
      for (const m of matches) {
        const val = Number(m[1]);
        const u = m[2].toLowerCase();
        if (u === 'd') sub += val * 86400;
        if (u === 'h') sub += val * 3600;
        if (u === 'm') sub += val * 60;
        if (u === 's') sub += val;
      }
      total += sign * sub;
    }
  }
  return Math.round(total);
}

export function DateTimeTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: DateTimeMode;
}) {
  const { lang, t } = useLanguage();
  const [nowMs, setNowMs] = useState(1796558400000);
  const [dateA, setDateA] = useState(
    mode === 'age' ? '1998-05-15' : '2026-12-06'
  );
  const [dateB, setDateB] = useState(
    mode === 'countdown' ? '2027-01-01T00:00:00' : '2026-12-31'
  );
  const [momentInput, setMomentInput] = useState('2026-12-06T19:30:00');
  const [daysOffset, setDaysOffset] = useState(30);
  const [holidaysText, setHolidaysText] = useState('2026-12-10\n2026-12-31');
  const [durationText, setDurationText] = useState(
    mode === 'time-calc' ? '02:45:30\n01:20:45' : '1h 30m + 2:20:00 + 45m'
  );

  useEffect(() => {
    const sync = () => setNowMs(Date.now());
    const init = setTimeout(sync, 0);
    if (mode !== 'world-clock' && mode !== 'countdown' && mode !== 'relative-time') {
      return () => clearTimeout(init);
    }
    const id = setInterval(sync, 1000);
    return () => {
      clearTimeout(init);
      clearInterval(id);
    };
  }, [mode]);

  const output = useMemo(() => {
    const rows: { label: string; value: string; accent?: boolean }[] = [];

    if (mode === 'world-clock' || mode === 'timezone') {
      const target =
        mode === 'world-clock' ? new Date(nowMs) : new Date(momentInput);
      const valid = !Number.isNaN(target.getTime());
      if (valid) {
        CITIES.forEach((city, idx) => {
          const formatted = new Intl.DateTimeFormat(
            lang === 'th' ? 'th-TH' : 'en-GB',
            {
              timeZone: city.tz,
              dateStyle: 'medium',
              timeStyle: 'medium',
            }
          ).format(target);
          rows.push({
            label: `${lang === 'th' ? city.th : city.en} (${city.tz})`,
            value: formatted,
            accent: idx === 0,
          });
        });
      }
    } else if (mode === 'date-diff' || mode === 'working-days') {
      const d1 = new Date(`${dateA}T00:00:00`);
      const d2 = new Date(`${dateB}T00:00:00`);
      if (!Number.isNaN(d1.getTime()) && !Number.isNaN(d2.getTime())) {
        const start = d1 <= d2 ? d1 : d2;
        const end = d1 <= d2 ? d2 : d1;
        const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000);
        const holidaySet = new Set(
          holidaysText
            .split(/[\n,\s]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        );
        let businessDays = 0;
        let weekendDays = 0;
        const cur = new Date(start);
        while (cur <= end) {
          const dow = cur.getDay();
          const iso = cur.toISOString().slice(0, 10);
          if (dow === 0 || dow === 6) weekendDays++;
          else if (!holidaySet.has(iso)) businessDays++;
          cur.setDate(cur.getDate() + 1);
        }
        rows.push(
          {
            label:
              mode === 'working-days'
                ? t('จำนวนวันทำการ (ไม่รวมเสาร์-อาทิตย์และวันหยุด)', 'Working Days')
                : t('จำนวนวันทั้งหมด', 'Total Days'),
            value: `${mode === 'working-days' ? businessDays : totalDays} ${t('วัน', 'days')}`,
            accent: true,
          },
          { label: t('วันทำการ (จันทร์–ศุกร์)', 'Business Days'), value: `${businessDays} ${t('วัน', 'days')}` },
          { label: t('วันเสาร์-อาทิตย์', 'Weekend Days'), value: `${weekendDays} ${t('วัน', 'days')}` },
          { label: t('สัปดาห์ (ประมาณ)', 'Weeks'), value: `${(totalDays / 7).toFixed(2)} ${t('สัปดาห์', 'weeks')}` }
        );
      }
    } else if (mode === 'add-days') {
      const d1 = new Date(`${dateA}T00:00:00`);
      if (!Number.isNaN(d1.getTime())) {
        const res = new Date(d1);
        res.setDate(res.getDate() + Math.trunc(daysOffset));
        rows.push(
          {
            label: t('วันที่ผลลัพธ์', 'Result Date'),
            value: new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-US', {
              dateStyle: 'full',
            }).format(res),
            accent: true,
          },
          { label: 'ISO Date', value: res.toISOString().slice(0, 10) },
          { label: t('ห่างจากวันตั้งต้น', 'Offset'), value: `${daysOffset >= 0 ? '+' : ''}${daysOffset} ${t('วัน', 'days')}` }
        );
      }
    } else if (mode === 'time-calc' || mode === 'duration') {
      const totalSec = parseDurationSeconds(durationText);
      const sign = totalSec < 0 ? '-' : '';
      const abs = Math.abs(totalSec);
      const days = Math.floor(abs / 86400);
      const hrs = Math.floor((abs % 86400) / 3600);
      const mins = Math.floor((abs % 3600) / 60);
      const secs = abs % 60;
      const totalHrs = Math.floor(abs / 3600);
      const pad = (n: number) => String(n).padStart(2, '0');
      const iso = `${sign}P${days ? `${days}D` : ''}T${hrs}H${mins}M${secs}S`;
      rows.push(
        { label: 'HH:MM:SS', value: `${sign}${pad(totalHrs)}:${pad(mins)}:${pad(secs)}`, accent: true },
        { label: 'ISO 8601 Duration', value: iso },
        { label: t('รวมเป็นนาที', 'Total Minutes'), value: (totalSec / 60).toFixed(2) },
        { label: t('รวมเป็นวินาที', 'Total Seconds'), value: totalSec.toLocaleString() }
      );
    } else if (mode === 'week-number') {
      const d = new Date(`${dateA}T00:00:00`);
      if (!Number.isNaN(d.getTime())) {
        const info = getIsoWeekInfo(d);
        rows.push(
          { label: t('หมายเลขสัปดาห์ ISO', 'ISO Week Number'), value: `W${String(info.weekNo).padStart(2, '0')} (${info.isoYear})`, accent: true },
          { label: t('วันที่ลำดับที่ของปี', 'Day of Year'), value: `${info.dayOfYear} / 365` },
          { label: t('ช่วงวันจันทร์–อาทิตย์', 'Week Range (Mon–Sun)'), value: info.range }
        );
      }
    } else if (mode === 'iso-8601') {
      const d = new Date(momentInput);
      if (!Number.isNaN(d.getTime())) {
        rows.push(
          { label: 'ISO 8601 (UTC)', value: d.toISOString(), accent: true },
          { label: 'RFC 2822', value: d.toUTCString() },
          { label: 'Unix (Seconds)', value: String(Math.floor(d.getTime() / 1000)) },
          { label: 'Unix (Milliseconds)', value: String(d.getTime()) },
          {
            label: t('วันที่ไทย (Asia/Bangkok)', 'Bangkok Time'),
            value: new Intl.DateTimeFormat('th-TH', {
              timeZone: 'Asia/Bangkok',
              dateStyle: 'full',
              timeStyle: 'medium',
            }).format(d),
          }
        );
      }
    } else if (mode === 'relative-time' || mode === 'countdown') {
      const target = new Date(mode === 'countdown' ? dateB : momentInput);
      if (!Number.isNaN(target.getTime())) {
        const diffMs = target.getTime() - nowMs;
        const past = diffMs < 0;
        const absSec = Math.floor(Math.abs(diffMs) / 1000);
        const days = Math.floor(absSec / 86400);
        const hrs = Math.floor((absSec % 86400) / 3600);
        const mins = Math.floor((absSec % 3600) / 60);
        const secs = absSec % 60;
        rows.push(
          {
            label: past ? t('ผ่านไปแล้ว', 'Time Since') : t('เหลือเวลาอีก', 'Time Remaining'),
            value: `${days}d ${hrs}h ${mins}m ${secs}s`,
            accent: true,
          },
          { label: t('รวมเป็นชั่วโมง', 'Total Hours'), value: (absSec / 3600).toFixed(2) },
          { label: t('รวมเป็นวินาที', 'Total Seconds'), value: absSec.toLocaleString() }
        );
      }
    } else if (mode === 'age') {
      const birth = new Date(`${dateA}T00:00:00`);
      const today = new Date(nowMs);
      if (!Number.isNaN(birth.getTime())) {
        let years = today.getFullYear() - birth.getFullYear();
        let months = today.getMonth() - birth.getMonth();
        let days = today.getDate() - birth.getDate();
        if (days < 0) {
          months -= 1;
          const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
          days += prevMonth.getDate();
        }
        if (months < 0) {
          years -= 1;
          months += 12;
        }
        const totalDays = Math.floor((today.getTime() - birth.getTime()) / 86400000);
        const nextBday = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
        if (nextBday < today) nextBday.setFullYear(today.getFullYear() + 1);
        const daysToBday = Math.ceil((nextBday.getTime() - today.getTime()) / 86400000);
        rows.push(
          {
            label: t('อายุปัจจุบัน', 'Exact Age'),
            value: `${years} ${t('ปี', 'yrs')} ${months} ${t('เดือน', 'mos')} ${days} ${t('วัน', 'days')}`,
            accent: true,
          },
          { label: t('จำนวนวันที่มีชีวิตอยู่', 'Total Days Lived'), value: totalDays.toLocaleString() },
          { label: t('อีกกี่วันจะถึงวันเกิดถัดไป', 'Days Until Next Birthday'), value: `${daysToBday} ${t('วัน', 'days')}` }
        );
      }
    }

    return {
      rows,
      exportText: rows.map((r) => `${r.label}: ${r.value}`).join('\n'),
    };
  }, [mode, nowMs, dateA, dateB, momentInput, daysOffset, holidaysText, durationText, lang, t]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ตั้งค่าวันและเวลา', 'Date & Time Settings')}
      outputTitle={t('ผลลัพธ์', 'Output')}
      outputValue={output.exportText}
      downloadFilename={`${tool.slug}.txt`}
      leftPane={
        <div className="flex-1 space-y-4 p-5">
          {mode === 'world-clock' && (
            <div className="hub-hero rounded-2xl p-5">
              <div className="text-xs text-[var(--ink-2)]">
                {t('เวลาปัจจุบันในเครื่อง (อัปเดตทุกวินาที)', 'Live Local System Time')}
              </div>
              <div className="mt-2 font-mono text-2xl font-extrabold text-[var(--ink)]">
                {new Date(nowMs).toLocaleTimeString()}
              </div>
            </div>
          )}

          {(mode === 'timezone' || mode === 'iso-8601' || mode === 'relative-time') && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                {t('เลือกวันและเวลา', 'Select Date & Time')}
              </span>
              <input
                type="datetime-local"
                step="1"
                value={momentInput}
                onChange={(e) => setMomentInput(e.target.value)}
                className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
              />
            </label>
          )}

          {mode === 'countdown' && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                {t('วันและเวลาเป้าหมาย', 'Target Date & Time')}
              </span>
              <input
                type="datetime-local"
                step="1"
                value={dateB}
                onChange={(e) => setDateB(e.target.value)}
                className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
              />
            </label>
          )}

          {(mode === 'date-diff' || mode === 'working-days' || mode === 'add-days' || mode === 'week-number' || mode === 'age') && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                {mode === 'age' ? t('วันเดือนปีเกิด', 'Date of Birth') : t('วันที่เริ่มต้น', 'Start Date')}
              </span>
              <input
                type="date"
                value={dateA}
                onChange={(e) => setDateA(e.target.value)}
                className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
              />
            </label>
          )}

          {(mode === 'date-diff' || mode === 'working-days') && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                {t('วันที่สิ้นสุด', 'End Date')}
              </span>
              <input
                type="date"
                value={dateB.slice(0, 10)}
                onChange={(e) => setDateB(e.target.value)}
                className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
              />
            </label>
          )}

          {mode === 'working-days' && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                {t('วันหยุดนักขัตฤกษ์ที่ต้องการข้าม (YYYY-MM-DD ทีละบรรทัด)', 'Holidays to skip (YYYY-MM-DD per line)')}
              </span>
              <textarea
                value={holidaysText}
                onChange={(e) => setHolidaysText(e.target.value)}
                className="jk-input h-28 w-full rounded-xl p-3 font-mono text-xs"
              />
            </label>
          )}

          {mode === 'add-days' && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                {t('จำนวนวัน (ใส่ค่าลบเพื่อย้อนหลัง)', 'Days to Add (use negative to subtract)')}
              </span>
              <input
                type="number"
                value={daysOffset}
                onChange={(e) => setDaysOffset(Number(e.target.value))}
                className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
              />
            </label>
          )}

          {(mode === 'time-calc' || mode === 'duration') && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                {t('ป้อนระยะเวลา (เช่น 1h 30m + 2:20:00 หรือทีละบรรทัด)', 'Enter durations (e.g. 1h 30m + 2:20:00 or one per line)')}
              </span>
              <textarea
                value={durationText}
                onChange={(e) => setDurationText(e.target.value)}
                className="jk-input h-40 w-full rounded-xl p-3 font-mono text-sm"
              />
            </label>
          )}
        </div>
      }
      rightPane={
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {output.rows.map((row) => (
            <div
              key={row.label}
              className={
                row.accent
                  ? 'hub-hero rounded-xl p-4'
                  : 'rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3.5'
              }
            >
              <div className="text-[11px] font-medium text-[var(--ink-3)]">
                {row.label}
              </div>
              <div className="mt-0.5 font-mono text-sm font-bold text-[var(--ink)]">
                {row.value}
              </div>
            </div>
          ))}
        </div>
      }
    />
  );
}
