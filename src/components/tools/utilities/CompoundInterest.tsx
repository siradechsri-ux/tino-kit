'use client';

import { useMemo, useState } from 'react';
import { Code2, Table as TableIcon, TrendingUp } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { serializeCsv } from '@/lib/csvUtils';
import { useLanguage } from '@/hooks/useLanguage';

interface YearRow {
  year: number;
  contributed: number;
  interestEarned: number;
  balance: number;
}

const COMPOUND_OPTIONS = [
  { value: 12, label: 'ทบต้นทุกเดือน (12 ครั้ง/ปี)' },
  { value: 4, label: 'ทบต้นรายไตรมาส (4 ครั้ง/ปี)' },
  { value: 2, label: 'ทบต้นทุก 6 เดือน (2 ครั้ง/ปี)' },
  { value: 1, label: 'ทบต้นรายปี (1 ครั้ง/ปี)' },
] as const;

function formatThb(val: number): string {
  return val.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function CompoundInterest({ tool }: { tool: ToolItem }) {
  const { t } = useLanguage();
  const [principal, setPrincipal] = useState(100000);
  const [monthlyContribution, setMonthlyContribution] = useState(5000);
  const [annualRate, setAnnualRate] = useState(7);
  const [years, setYears] = useState(15);
  const [compoundsPerYear, setCompoundsPerYear] = useState(12);
  const [outputView, setOutputView] = useState<'table' | 'csv'>('table');

  const schedule = useMemo<YearRow[]>(() => {
    const safePrincipal = Math.max(0, Number(principal) || 0);
    const safeMonthly = Math.max(0, Number(monthlyContribution) || 0);
    const safeRate = Math.max(0, Math.min(100, Number(annualRate) || 0)) / 100;
    const safeYears = Math.max(1, Math.min(60, Math.floor(Number(years) || 1)));
    const n = compoundsPerYear;

    const rows: YearRow[] = [];
    let balance = safePrincipal;
    let totalContributed = safePrincipal;

    // Simulate month-by-month with exact compounding periods
    const monthsPerCompound = 12 / n;
    const ratePerPeriod = safeRate / n;

    for (let y = 1; y <= safeYears; y++) {
      for (let m = 1; m <= 12; m++) {
        balance += safeMonthly;
        totalContributed += safeMonthly;
        if (m % monthsPerCompound === 0) {
          balance *= 1 + ratePerPeriod;
        }
      }

      rows.push({
        year: y,
        contributed: Number(totalContributed.toFixed(2)),
        interestEarned: Number((balance - totalContributed).toFixed(2)),
        balance: Number(balance.toFixed(2)),
      });
    }

    return rows;
  }, [principal, monthlyContribution, annualRate, years, compoundsPerYear]);

  const finalRow = schedule[schedule.length - 1] ?? {
    year: 0,
    contributed: 0,
    interestEarned: 0,
    balance: 0,
  };

  const growthPercent =
    finalRow.contributed > 0
      ? ((finalRow.interestEarned / finalRow.contributed) * 100).toFixed(1)
      : '0.0';

  const principalShare =
    finalRow.balance > 0
      ? Math.min(100, Math.max(0, (finalRow.contributed / finalRow.balance) * 100))
      : 100;

  const csvOutput = useMemo(() => {
    return serializeCsv(
      ['ปีที่', 'เงินต้นสะสม', 'ดอกเบี้ยสะสม', 'มูลค่ารวม'],
      schedule.map((r) => ({
        ปีที่: r.year,
        เงินต้นสะสม: r.contributed,
        ดอกเบี้ยสะสม: r.interestEarned,
        มูลค่ารวม: r.balance,
      })),
      ','
    );
  }, [schedule]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('พารามิเตอร์การลงทุน', 'Investment Parameters')}
      outputTitle={t(`ตารางการเติบโต (${schedule.length} ปี)`, `Year-by-Year Growth (${schedule.length} yrs)`)}
      outputValue={csvOutput}
      downloadFilename="compound-interest-schedule.csv"
      downloadMimeType="text/csv;charset=utf-8"
      banner={
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="hub-hero rounded-[14px] px-4 py-3">
              <div className="text-[11px] font-semibold text-[var(--ink-2)]">
                {t('มูลค่ารวมปลายงวด', 'Final Balance')}
              </div>
              <div className="mt-1 font-mono text-lg font-extrabold text-[var(--ink)]">
                ฿{formatThb(finalRow.balance)}
              </div>
            </div>

            <div className="jk-card px-4 py-3">
              <div className="text-[11px] font-medium text-[var(--ink-3)]">
                {t('เงินต้นสะสมรวม', 'Total Contributed')}
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--ink)]">
                ฿{formatThb(finalRow.contributed)}
              </div>
            </div>

            <div className="rounded-[14px] border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-3">
              <div className="text-[11px] font-semibold text-[var(--success)]">
                {t('ดอกเบี้ยทบต้นรวม', 'Total Interest')}
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--ink)]">
                +฿{formatThb(finalRow.interestEarned)}
              </div>
            </div>

            <div className="jk-card px-4 py-3">
              <div className="flex items-center justify-between text-[11px] font-medium text-[var(--ink-3)]">
                <span>{t('ผลตอบแทนสะสม', 'Total Return')}</span>
                <TrendingUp className="h-3.5 w-3.5 text-[var(--cat)]" />
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--cat)]">
                +{growthPercent}%
              </div>
            </div>
          </div>

          {/* Visual Principal vs Interest Bar */}
          <div className="jk-card px-4 py-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--ink-3)]">
              <span>
                สัดส่วนเงินต้น ({principalShare.toFixed(1)}%)
              </span>
              <span>
                สัดส่วนดอกเบี้ยทบต้น ({(100 - principalShare).toFixed(1)}%)
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                style={{ width: `${principalShare}%` }}
                className="bg-[var(--ink-3)] transition-all duration-300"
              />
              <div
                style={{ width: `${100 - principalShare}%` }}
                className="bg-[var(--cat)] transition-all duration-300"
              />
            </div>
          </div>
        </div>
      }
      outputActions={
        <div className="mr-1 inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
          <button
            type="button"
            onClick={() => setOutputView('table')}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
              outputView === 'table'
                ? 'jk-btn-primary'
                : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
            }`}
          >
            <TableIcon className="h-3 w-3" />
            ตาราง
          </button>
          <button
            type="button"
            onClick={() => setOutputView('csv')}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
              outputView === 'csv'
                ? 'jk-btn-primary'
                : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
            }`}
          >
            <Code2 className="h-3 w-3" />
            CSV
          </button>
        </div>
      }
      leftPane={
        <div className="flex flex-1 flex-col justify-between gap-4 p-5">
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                เงินต้นเริ่มต้น (บาท)
              </span>
              <input
                type="number"
                min={0}
                step={1000}
                value={principal}
                onChange={(e) => setPrincipal(Number(e.target.value))}
                className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                ออมเพิ่มต่อเดือน (บาท)
              </span>
              <input
                type="number"
                min={0}
                step={500}
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(Number(e.target.value))}
                className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  อัตราดอกเบี้ยต่อปี (%)
                </span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={annualRate}
                  onChange={(e) => setAnnualRate(Number(e.target.value))}
                  className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  ระยะเวลา (ปี)
                </span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={years}
                  onChange={(e) => setYears(Number(e.target.value))}
                  className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                ความถี่ในการทบต้น
              </span>
              <select
                value={compoundsPerYear}
                onChange={(e) => setCompoundsPerYear(Number(e.target.value))}
                className="jk-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {COMPOUND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-[var(--edge)] bg-[var(--surface-2)]/50 px-3.5 py-3 text-xs text-[var(--ink-3)]">
            คลิกปุ่ม <strong className="text-[var(--ink)]">ดาวน์โหลด</strong>{' '}
            ด้านขวาบนเพื่อส่งออกตารางดอกเบี้ยทบต้นรายปีเป็นไฟล์ CSV สำหรับเปิดใน Excel ได้ทันที
          </div>
        </div>
      }
      rightPane={
        outputView === 'csv' ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{csvOutput}</code>
          </pre>
        ) : (
          <div className="max-h-[540px] flex-1 overflow-auto">
            <table className="w-full border-collapse text-right text-xs">
              <thead className="sticky top-0 z-10 border-b border-[var(--edge)] bg-[var(--surface-2)]">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold text-[var(--ink-2)]">
                    ปีที่
                  </th>
                  <th className="px-3 py-2.5 font-semibold text-[var(--ink-2)]">
                    เงินต้นสะสม
                  </th>
                  <th className="px-3 py-2.5 font-semibold text-[var(--ink-2)]">
                    ดอกเบี้ยสะสม
                  </th>
                  <th className="px-3 py-2.5 font-semibold text-[var(--cat)]">
                    มูลค่ารวม
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)] font-mono">
                {schedule.map((row) => (
                  <tr key={row.year} className="hover:bg-[var(--hover)]">
                    <td className="px-3 py-2 text-left text-[var(--ink-3)]">
                      ปีที่ {row.year}
                    </td>
                    <td className="px-3 py-2 text-[var(--ink-2)]">
                      ฿{formatThb(row.contributed)}
                    </td>
                    <td className="px-3 py-2 text-[var(--success)]">
                      +฿{formatThb(row.interestEarned)}
                    </td>
                    <td className="px-3 py-2 font-bold text-[var(--ink)]">
                      ฿{formatThb(row.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    />
  );
}
