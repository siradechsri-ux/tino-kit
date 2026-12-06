'use client';

import { useMemo, useState } from 'react';
import Papa from 'papaparse';
import { ArrowRight, FileSpreadsheet, Trash2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

type DelimChar = ',' | ';' | '\t' | '|';

const DELIM_OPTIONS: { value: DelimChar; labelTh: string; labelEn: string }[] = [
  { value: ',', labelTh: 'จุลภาค (,)', labelEn: 'Comma (,)' },
  { value: ';', labelTh: 'อัฒภาค (;)', labelEn: 'Semicolon (;)' },
  { value: '\t', labelTh: 'แท็บ (\\t)', labelEn: 'Tab (\\t)' },
  { value: '|', labelTh: 'ไปป์ (|)', labelEn: 'Pipe (|)' },
];

const SAMPLE_TSV = `id\tname\tdepartment\tsalary\n1\tNarin Chaiyawat\tData\t65000\n2\tMaya Lin\tEngineering\t78000\n3\tKenji Sato\tProduct\t72000`;
const SAMPLE_CSV = `id,name,department,salary\n1,"Chaiyawat, Narin",Data,65000\n2,Maya Lin,Engineering,78000\n3,Kenji Sato,Product,72000`;

export function CsvDelimiterTool({
  tool,
  initialFrom = ',',
  initialTo = ';',
}: {
  tool: ToolItem;
  initialFrom?: DelimChar;
  initialTo?: DelimChar;
}) {
  const { lang, t } = useLanguage();
  const [fromDelim, setFromDelim] = useState<DelimChar>(initialFrom);
  const [toDelim, setToDelim] = useState<DelimChar>(initialTo);
  const [input, setInput] = useState(
    initialFrom === '\t' ? SAMPLE_TSV : SAMPLE_CSV
  );

  const output = useMemo(() => {
    if (!input.trim()) return '';
    const parsed = Papa.parse<string[]>(input, {
      delimiter: fromDelim,
      skipEmptyLines: true,
    });
    return Papa.unparse(parsed.data, {
      delimiter: toDelim,
      newline: '\n',
    });
  }, [input, fromDelim, toDelim]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ข้อมูลต้นทาง', 'Source Delimited Data')}
      outputTitle={t('ผลลัพธ์หลังเปลี่ยนตัวคั่น', 'Converted Output')}
      outputValue={output}
      downloadFilename={toDelim === '\t' ? 'converted.tsv' : 'converted.csv'}
      downloadMimeType="text/csv;charset=utf-8"
      toolbar={
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2 text-[var(--ink-2)]">
            <span>{t('ตัวคั่นต้นทาง:', 'From:')}</span>
            <select
              value={fromDelim}
              onChange={(e) => setFromDelim(e.target.value as DelimChar)}
              className="jk-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              {DELIM_OPTIONS.map((o) => (
                <option key={o.labelEn} value={o.value}>
                  {lang === 'th' ? o.labelTh : o.labelEn}
                </option>
              ))}
            </select>
          </label>
          <ArrowRight className="h-4 w-4 text-[var(--cat)]" />
          <label className="flex items-center gap-2 text-[var(--ink-2)]">
            <span>{t('ตัวคั่นปลายทาง:', 'To:')}</span>
            <select
              value={toDelim}
              onChange={(e) => setToDelim(e.target.value as DelimChar)}
              className="jk-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              {DELIM_OPTIONS.map((o) => (
                <option key={o.labelEn} value={o.value}>
                  {lang === 'th' ? o.labelTh : o.labelEn}
                </option>
              ))}
            </select>
          </label>
        </div>
      }
      inputActions={
        <>
          <button
            type="button"
            onClick={() => setInput(fromDelim === '\t' ? SAMPLE_TSV : SAMPLE_CSV)}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            {t('ตัวอย่าง', 'Sample')}
          </button>
          <button
            type="button"
            onClick={() => setInput('')}
            disabled={!input}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs hover:text-[var(--danger)] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('ล้าง', 'Clear')}
          </button>
        </>
      }
      leftPane={
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)] focus:outline-none"
        />
      }
      rightPane={
        <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
          <code>{output}</code>
        </pre>
      }
    />
  );
}
