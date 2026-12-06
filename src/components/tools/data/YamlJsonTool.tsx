'use client';

import { useMemo, useState } from 'react';
import * as yaml from 'js-yaml';
import {
  AlertCircle,
  CheckCircle2,
  FileCode2,
  Repeat,
  Trash2,
} from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

type Direction = 'yaml-to-json' | 'json-to-yaml';

const SAMPLE_YAML = `app:
  name: Tino Kit
  version: 2.0.0
  localOnly: true
hubs:
  - id: data
    tools: 38
    accent: "#a9c27f"
  - id: utilities
    tools: 91
    accent: "#cfa074"`;

const SAMPLE_JSON = `{
  "app": {
    "name": "Tino Kit",
    "version": "2.0.0",
    "localOnly": true
  },
  "hubs": [
    { "id": "data", "tools": 38, "accent": "#a9c27f" },
    { "id": "utilities", "tools": 91, "accent": "#cfa074" }
  ]
}`;

export function YamlJsonTool({ tool }: { tool: ToolItem }) {
  const { t } = useLanguage();
  const [direction, setDirection] = useState<Direction>('yaml-to-json');
  const [input, setInput] = useState(SAMPLE_YAML);
  const [indent, setIndent] = useState<2 | 4>(2);

  const result = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };
    try {
      if (direction === 'yaml-to-json') {
        const parsed = yaml.load(input);
        return { output: JSON.stringify(parsed, null, indent), error: '' };
      } else {
        const parsed: unknown = JSON.parse(input);
        return {
          output: yaml.dump(parsed, { indent, lineWidth: 100, noRefs: true }),
          error: '',
        };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Conversion failed',
      };
    }
  }, [direction, input, indent]);

  const isYamlToJson = direction === 'yaml-to-json';

  const handleSwap = () => {
    if (!result.output || result.error) return;
    setDirection(isYamlToJson ? 'json-to-yaml' : 'yaml-to-json');
    setInput(result.output);
  };

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={isYamlToJson ? 'YAML Input' : 'JSON Input'}
      outputTitle={isYamlToJson ? 'JSON Output' : 'YAML Output'}
      outputValue={result.output}
      downloadFilename={isYamlToJson ? 'converted.json' : 'converted.yaml'}
      downloadMimeType={
        isYamlToJson
          ? 'application/json;charset=utf-8'
          : 'text/yaml;charset=utf-8'
      }
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
              <button
                type="button"
                onClick={() => setDirection('yaml-to-json')}
                className={`rounded-md px-3 py-1 text-xs font-semibold ${
                  isYamlToJson ? 'jk-btn-primary' : 'text-[var(--ink-3)]'
                }`}
              >
                YAML → JSON
              </button>
              <button
                type="button"
                onClick={() => setDirection('json-to-yaml')}
                className={`rounded-md px-3 py-1 text-xs font-semibold ${
                  !isYamlToJson ? 'jk-btn-primary' : 'text-[var(--ink-3)]'
                }`}
              >
                JSON → YAML
              </button>
            </div>
            <button
              type="button"
              onClick={handleSwap}
              disabled={!result.output}
              className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs disabled:opacity-40"
            >
              <Repeat className="h-3.5 w-3.5" />
              {t('สลับฝั่ง', 'Swap')}
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--ink-2)]">
            <span>{t('เยื้องบรรทัด:', 'Indent:')}</span>
            {([2, 4] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setIndent(n)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold ${
                  indent === n
                    ? 'jk-btn-primary'
                    : 'jk-btn-secondary'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      }
      banner={
        !input.trim() ? null : result.error ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-2.5 text-xs text-[var(--danger)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="font-mono">{result.error}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/35 bg-[var(--success)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>{t('แปลง YAML ⇄ JSON สำเร็จ', 'Converted cleanly')}</span>
          </div>
        )
      }
      inputActions={
        <>
          <button
            type="button"
            onClick={() => setInput(isYamlToJson ? SAMPLE_YAML : SAMPLE_JSON)}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <FileCode2 className="h-3.5 w-3.5" />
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
        result.output ? (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{result.output}</code>
          </pre>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-xs text-[var(--ink-4)]">
            {t('วางข้อมูล YAML หรือ JSON ด้านซ้าย', 'Paste YAML or JSON on the left')}
          </div>
        )
      }
    />
  );
}
