'use client';

import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Code2,
  Columns3,
  CopyX,
  Rows3,
  Sparkles,
  Table as TableIcon,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';
import {
  analyzeCsvData,
  cleanCsvRows,
  isCellMissing,
  parseCsvString,
  serializeCsv,
  type CsvDelimiter,
} from '@/lib/csvUtils';

const SAMPLE_MESSY_CSV = `id,name,email,city,plan,monthly_spend
101,นรินทร์ ชัยวัฒน์,narin@example.com,กรุงเทพฯ,Pro,490.00
102,  มายา ลิน  ,,เชียงใหม่,Starter,190.00
103,เคนจิ ซาโตะ,kenji@example.com,ภูเก็ต,Enterprise,1990.00
101,นรินทร์ ชัยวัฒน์,narin@example.com,กรุงเทพฯ,Pro,490.00
104,พิมพ์ชนก ศรีใส,pim@example.com,,Pro,
,,,,,
105,กิตติพงศ์ วัฒนพงศ์,kitti@example.com,ขอนแก่น,Starter,190.00
102,มายา ลิน,,เชียงใหม่,Starter,190.00`;

const PREVIEW_ROW_LIMIT = 200;

export function CsvCleaner({ tool }: { tool: ToolItem }) {
  const { t } = useLanguage();
  const [input, setInput] = useState(SAMPLE_MESSY_CSV);
  const [delimiter, setDelimiter] = useState<CsvDelimiter | ''>('');
  const [deduplicate, setDeduplicate] = useState(true);
  const [trimWhitespace, setTrimWhitespace] = useState(true);
  const [removeEmptyRows, setRemoveEmptyRows] = useState(true);
  const [fillMissingValue, setFillMissingValue] = useState('');
  const [outputView, setOutputView] = useState<'table' | 'raw'>('table');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(
    () => parseCsvString(input, { delimiter, trimHeaders: true }),
    [input, delimiter]
  );

  const analysis = useMemo(
    () => analyzeCsvData(parsed.headers, parsed.rows),
    [parsed.headers, parsed.rows]
  );

  const cleaned = useMemo(
    () =>
      cleanCsvRows(parsed.headers, parsed.rows, {
        deduplicate,
        trimWhitespace,
        removeEmptyRows,
        fillMissingValue,
      }),
    [
      parsed.headers,
      parsed.rows,
      deduplicate,
      trimWhitespace,
      removeEmptyRows,
      fillMissingValue,
    ]
  );

  const cleanedAnalysis = useMemo(
    () => analyzeCsvData(parsed.headers, cleaned.rows),
    [parsed.headers, cleaned.rows]
  );

  const outputDelimiter: CsvDelimiter =
    delimiter ||
    (parsed.delimiter === ';' || parsed.delimiter === '\t'
      ? parsed.delimiter
      : ',');

  const cleanedCsvOutput = useMemo(
    () => serializeCsv(parsed.headers, cleaned.rows, outputDelimiter),
    [parsed.headers, cleaned.rows, outputDelimiter]
  );

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setInput(reader.result);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const columnsWithMissing = useMemo(
    () =>
      Object.entries(analysis.missingByColumn).filter(([, count]) => count > 0),
    [analysis.missingByColumn]
  );

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ข้อมูล CSV ต้นฉบับ', 'Raw CSV Input')}
      outputTitle={
        outputView === 'table'
          ? t(`พรีวิวตารางที่ทำความสะอาดแล้ว (${cleaned.rows.length} แถว)`, `Cleaned Table Preview (${cleaned.rows.length} rows)`)
          : t(`ข้อความ CSV ที่ทำความสะอาดแล้ว (${cleaned.rows.length} แถว)`, `Cleaned CSV Output (${cleaned.rows.length} rows)`)
      }
      outputValue={cleanedCsvOutput}
      downloadFilename="cleaned-data.csv"
      downloadMimeType="text/csv;charset=utf-8"
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink-2)]">
              <input
                type="checkbox"
                checked={deduplicate}
                onChange={(e) => setDeduplicate(e.target.checked)}
                className="h-3.5 w-3.5 accent-[var(--cat)]"
              />
              ลบแถวซ้ำ (Deduplicate)
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink-2)]">
              <input
                type="checkbox"
                checked={trimWhitespace}
                onChange={(e) => setTrimWhitespace(e.target.checked)}
                className="h-3.5 w-3.5 accent-[var(--cat)]"
              />
              ตัดช่องว่างหัว-ท้าย
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink-2)]">
              <input
                type="checkbox"
                checked={removeEmptyRows}
                onChange={(e) => setRemoveEmptyRows(e.target.checked)}
                className="h-3.5 w-3.5 accent-[var(--cat)]"
              />
              ลบแถวที่ว่างทั้งหมด
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-2)]">
              <span>แทนที่ค่าว่างด้วย:</span>
              <input
                type="text"
                value={fillMissingValue}
                onChange={(e) => setFillMissingValue(e.target.value)}
                placeholder="ปล่อยว่าง"
                className="jk-input w-28 rounded-lg px-2 py-1 text-xs"
              />
            </label>

            <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-2)]">
              <span>ตัวคั่น:</span>
              <select
                value={delimiter}
                onChange={(e) =>
                  setDelimiter(e.target.value as CsvDelimiter | '')
                }
                className="jk-input rounded-lg px-2 py-1 text-xs"
              >
                <option value="">ตรวจจับอัตโนมัติ</option>
                <option value=",">จุลภาค (,)</option>
                <option value=";">อัฒภาค (;)</option>
                <option value={'\t'}>แท็บ (\t)</option>
              </select>
            </label>
          </div>
        </div>
      }
      banner={
        parsed.headers.length > 0 ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="jk-card px-4 py-3">
                <div className="flex items-center justify-between text-[11px] font-medium text-[var(--ink-3)]">
                  <span>จำนวนแถว (ดิบ → สะอาด)</span>
                  <Rows3 className="h-3.5 w-3.5 text-[var(--ink-4)]" />
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-lg font-bold text-[var(--ink)]">
                    {cleaned.rows.length}
                  </span>
                  <span className="font-mono text-xs text-[var(--ink-4)]">
                    / {analysis.totalRows}
                  </span>
                </div>
              </div>

              <div className="jk-card px-4 py-3">
                <div className="flex items-center justify-between text-[11px] font-medium text-[var(--ink-3)]">
                  <span>จำนวนคอลัมน์</span>
                  <Columns3 className="h-3.5 w-3.5 text-[var(--ink-4)]" />
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-[var(--ink)]">
                  {analysis.totalColumns}
                </div>
              </div>

              <div className="rounded-[14px] border border-[var(--warning)]/35 bg-[var(--warning)]/10 px-4 py-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--warning)]">
                  <span>ค่าว่าง (Missing)</span>
                  <AlertTriangle className="h-3.5 w-3.5" />
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-lg font-bold text-[var(--ink)]">
                    {cleanedAnalysis.totalMissing}
                  </span>
                  <span className="font-mono text-xs text-[var(--ink-3)]">
                    (เดิม {analysis.totalMissing})
                  </span>
                </div>
              </div>

              <div className="rounded-[14px] border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--success)]">
                  <span>แถวซ้ำ (Duplicates)</span>
                  <CopyX className="h-3.5 w-3.5" />
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-lg font-bold text-[var(--ink)]">
                    {analysis.duplicateRowCount}
                  </span>
                  <span className="text-xs text-[var(--success)]">
                    {deduplicate && cleaned.removedDuplicates > 0
                      ? `(ลบออก ${cleaned.removedDuplicates})`
                      : 'พบในไฟล์'}
                  </span>
                </div>
              </div>
            </div>

            {columnsWithMissing.length > 0 && (
              <div className="jk-card flex flex-wrap items-center gap-1.5 px-3.5 py-2 text-[11px] text-[var(--ink-3)]">
                <span className="font-semibold text-[var(--ink-2)]">
                  ค่าว่างแยกตามคอลัมน์ (ข้อมูลดิบ):
                </span>
                {columnsWithMissing.map(([col, count]) => (
                  <span
                    key={col}
                    className="rounded-md border border-[var(--warning)]/35 bg-[var(--warning)]/15 px-2 py-0.5 font-mono text-[10px] text-[var(--warning)]"
                  >
                    {col}: {count}
                  </span>
                ))}
                {cleaned.trimmedCells > 0 && (
                  <span className="ml-auto rounded-md bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-3)]">
                    ตัดช่องว่าง {cleaned.trimmedCells} ช่อง
                  </span>
                )}
              </div>
            )}
          </div>
        ) : null
      }
      inputActions={
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,text/csv,text/plain"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium"
          >
            <Upload className="h-3.5 w-3.5" />
            อัปโหลด CSV
          </button>
          <button
            type="button"
            onClick={() => setInput(SAMPLE_MESSY_CSV)}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium"
          >
            <Sparkles className="h-3.5 w-3.5" />
            ตัวอย่าง
          </button>
          <button
            type="button"
            onClick={() => setInput('')}
            disabled={!input}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium hover:border-[var(--danger)]/50 hover:text-[var(--danger)] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            ล้าง
          </button>
        </>
      }
      outputActions={
        <div className="mr-1 inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
          <button
            type="button"
            onClick={() => setOutputView('table')}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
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
            onClick={() => setOutputView('raw')}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
              outputView === 'raw'
                ? 'jk-btn-primary'
                : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
            }`}
          >
            <Code2 className="h-3 w-3" />
            CSV ดิบ
          </button>
        </div>
      }
      leftPane={
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          placeholder="วางข้อความ CSV ที่นี่ หรือกดปุ่มอัปโหลดไฟล์ .csv..."
          className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-4)] focus:outline-none"
        />
      }
      rightPane={
        parsed.headers.length === 0 ? (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-xs text-[var(--ink-4)]">
            อัปโหลดหรือวางข้อมูล CSV ด้านซ้ายเพื่อวิเคราะห์และดูตารางพรีวิว
          </div>
        ) : outputView === 'raw' ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{cleanedCsvOutput}</code>
          </pre>
        ) : (
          <div className="flex max-h-[540px] flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 border-b border-[var(--edge)] bg-[var(--surface-2)]">
                  <tr>
                    <th className="w-10 border-r border-[var(--edge)] px-3 py-2 font-mono text-[10px] font-semibold text-[var(--ink-4)]">
                      #
                    </th>
                    {parsed.headers.map((header) => (
                      <th
                        key={header}
                        className="whitespace-nowrap border-r border-[var(--edge)] px-3 py-2 font-semibold text-[var(--ink)] last:border-r-0"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)]">
                  {cleaned.rows.slice(0, PREVIEW_ROW_LIMIT).map((row, idx) => (
                    <tr
                      key={idx}
                      className="transition-colors hover:bg-[var(--hover)]"
                    >
                      <td className="border-r border-[var(--line-soft)] px-3 py-2 font-mono text-[10px] text-[var(--ink-4)]">
                        {idx + 1}
                      </td>
                      {parsed.headers.map((header) => {
                        const val = row[header] ?? '';
                        const missing = isCellMissing(val);
                        return (
                          <td
                            key={header}
                            className={`max-w-[220px] truncate border-r border-[var(--line-soft)] px-3 py-2 font-mono text-[11px] last:border-r-0 ${
                              missing
                                ? 'bg-[var(--warning)]/12'
                                : 'text-[var(--ink)]'
                            }`}
                            title={val || '(ค่าว่าง)'}
                          >
                            {missing ? (
                              <span className="rounded bg-[var(--warning)]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--warning)]">
                                ว่าง
                              </span>
                            ) : (
                              val
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {cleaned.rows.length > PREVIEW_ROW_LIMIT && (
              <div className="border-t border-[var(--edge)] bg-[var(--surface-2)] px-4 py-2 text-[11px] text-[var(--ink-3)]">
                แสดงตัวอย่าง {PREVIEW_ROW_LIMIT} แถวแรกจากทั้งหมด{' '}
                {cleaned.rows.length} แถว (ปุ่มคัดลอก/ดาวน์โหลดจะส่งออกครบทุกแถว)
              </div>
            )}
          </div>
        )
      }
    />
  );
}
