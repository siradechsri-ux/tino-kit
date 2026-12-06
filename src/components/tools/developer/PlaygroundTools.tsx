'use client';

import { useEffect, useMemo, useState } from 'react';
import { Play, Trash2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type PlaygroundMode = 'html' | 'css' | 'js';

const DEFAULT_HTML = `<div class="card">
  <h1>Hello from Tino Kit!</h1>
  <p>Edit HTML, CSS, or JavaScript and preview live in a sandboxed iframe.</p>
  <button id="btn">Clicked 0 times</button>
</div>`;

const DEFAULT_CSS = `body {
  font-family: system-ui, sans-serif;
  background: #161513;
  color: #f3efe6;
  display: grid;
  place-items: center;
  min-height: 90vh;
  margin: 0;
}
.card {
  background: #22201d;
  border: 1px solid #383530;
  border-radius: 16px;
  padding: 24px 28px;
  max-width: 380px;
  text-align: center;
}
button {
  margin-top: 12px;
  background: #b69fe6;
  color: #161513;
  border: none;
  border-radius: 10px;
  padding: 10px 18px;
  font-weight: 700;
  cursor: pointer;
}`;

const DEFAULT_JS_HTML = `let count = 0;
const btn = document.getElementById('btn');
if (btn) {
  btn.addEventListener('click', () => {
    count++;
    btn.textContent = \`Clicked \${count} times\`;
  });
}`;

const DEFAULT_JS_ONLY = `// Runs in a locked-down sandboxed iframe (no network access)
const tools = ['Data', 'Developer', 'Text', 'Utilities', 'Security'];
console.log('Active hubs:', tools.length);
console.log('Uppercase:', tools.map((h) => h.toUpperCase()).join(' | '));

const sum = (n) => (n * (n + 1)) / 2;
console.info('Sum 1..100 =', sum(100));`;

interface LogItem {
  level: 'log' | 'info' | 'warn' | 'error';
  text: string;
}

export function PlaygroundTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: PlaygroundMode;
}) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<'html' | 'css' | 'js'>(mode === 'css' ? 'css' : 'html');
  const [html, setHtml] = useState(DEFAULT_HTML);
  const [css, setCss] = useState(DEFAULT_CSS);
  const [js, setJs] = useState(mode === 'js' ? DEFAULT_JS_ONLY : DEFAULT_JS_HTML);
  const [runCounter, setRunCounter] = useState(1);
  const [logs, setLogs] = useState<LogItem[]>([]);

  useEffect(() => {
    if (mode !== 'js') return;
    const handler = (e: MessageEvent) => {
      if (e.data && e.data.type === 'tino-js-console') {
        setLogs((prev) => [
          ...prev,
          { level: e.data.level, text: String(e.data.text) },
        ]);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [mode]);

  const previewDoc = useMemo(() => {
    if (mode === 'js') {
      const safeCode = js.replace(/<\/script>/gi, '<\\/script>');
      return `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline';"></head><body><script>
const send = (level, args) => {
  const text = args.map(a => {
    if (typeof a === 'object' && a !== null) {
      try { return JSON.stringify(a, null, 2); } catch { return String(a); }
    }
    return String(a);
  }).join(' ');
  parent.postMessage({ type: 'tino-js-console', level, text }, '*');
};
['log','info','warn','error'].forEach(lv => {
  console[lv] = (...args) => send(lv, args);
});
window.onerror = (msg, _s, line) => send('error', [msg + ' (line ' + line + ')']);
try {
${safeCode}
} catch (err) {
  send('error', [err && err.message ? err.message : String(err)]);
}
</script></body></html>`;
    }

    const safeJs = mode === 'html' ? js.replace(/<\/script>/gi, '<\\/script>') : '';
    return `<!doctype html><html><head><style>${css}</style></head><body>${html}${
      safeJs ? `<script>${safeJs}</script>` : ''
    }</body></html>`;
  }, [css, html, js, mode]);

  const handleRunJs = () => {
    setLogs([]);
    setRunCounter((c) => c + 1);
  };

  const fullCodeToCopy =
    mode === 'js'
      ? js
      : mode === 'css'
        ? css
        : previewDoc;

  return (
    <ToolWorkspace
      tool={tool}
      outputValue={fullCodeToCopy}
      downloadFilename={mode === 'js' ? 'script.js' : mode === 'css' ? 'styles.css' : 'index.html'}
      inputTitle={t('ตัวแก้ไขโค้ด', 'Code Editor')}
      outputTitle={mode === 'js' ? t('Console ผลลัพธ์', 'Sandbox Console') : t('พรีวิวสด (Sandbox)', 'Live Sandbox Preview')}
      leftPane={
        <div className="space-y-3">
          {mode !== 'js' ? (
            <>
              <div className="flex gap-1.5">
                {(['html', 'css', ...(mode === 'html' ? (['js'] as const) : [])] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTab(k)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase ${
                      tab === k
                        ? 'bg-[var(--cat)] text-[var(--cat-ink)]'
                        : 'border border-[var(--border)] bg-[var(--field)] text-[var(--muted)]'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <textarea
                value={tab === 'html' ? html : tab === 'css' ? css : js}
                onChange={(e) => {
                  if (tab === 'html') setHtml(e.target.value);
                  else if (tab === 'css') setCss(e.target.value);
                  else setJs(e.target.value);
                }}
                rows={15}
                spellCheck={false}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--cat)]"
              />
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--muted)]">
                  JavaScript (CSP Sandboxed)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setLogs([])}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--field)] px-2.5 py-1 text-xs text-[var(--muted)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> {t('ล้าง', 'Clear')}
                  </button>
                  <button
                    type="button"
                    onClick={handleRunJs}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--cat)] px-3 py-1 text-xs font-bold text-[var(--cat-ink)]"
                  >
                    <Play className="h-3.5 w-3.5" /> {t('รันโค้ด', 'Run')}
                  </button>
                </div>
              </div>
              <textarea
                value={js}
                onChange={(e) => setJs(e.target.value)}
                rows={14}
                spellCheck={false}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--cat)]"
              />
            </>
          )}
        </div>
      }
      rightPane={
        mode === 'js' ? (
          <div className="space-y-2">
            <iframe
              key={runCounter}
              title="JS Sandbox"
              sandbox="allow-scripts"
              srcDoc={previewDoc}
              className="hidden"
            />
            <div className="min-h-[320px] space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-xs">
              {logs.length === 0 ? (
                <p className="text-[var(--muted)]">
                  {t('กด "รันโค้ด" เพื่อดูผลลัพธ์ console.log ที่นี่', 'Click Run to view console output here.')}
                </p>
              ) : (
                logs.map((entry, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg px-2.5 py-1.5 whitespace-pre-wrap ${
                      entry.level === 'error'
                        ? 'bg-rose-500/15 text-rose-400'
                        : entry.level === 'warn'
                          ? 'bg-amber-500/15 text-amber-300'
                          : entry.level === 'info'
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-[var(--surface)] text-[var(--ink)]'
                    }`}
                  >
                    <span className="mr-2 opacity-60">[{entry.level}]</span>
                    {entry.text}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <iframe
            title="Live Preview"
            sandbox="allow-scripts"
            srcDoc={previewDoc}
            className="h-[380px] w-full rounded-xl border border-[var(--border)] bg-white"
          />
        )
      }
    />
  );
}
