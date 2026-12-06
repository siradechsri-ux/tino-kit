'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Search } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type RefBrowserMode =
  | 'http-status'
  | 'mime-lookup'
  | 'http-headers'
  | 'git-commands'
  | 'ascii-table'
  | 'user-agent'
  | 'browser-info'
  | 'keyboard-tester';

const HTTP_STATUS_CODES: Array<[number, string, string]> = [
  [100, 'Continue', 'Client should continue sending request body'],
  [101, 'Switching Protocols', 'Upgrading connection (e.g. HTTP -> WebSocket)'],
  [200, 'OK', 'Standard successful HTTP response'],
  [201, 'Created', 'New resource created successfully'],
  [202, 'Accepted', 'Request accepted for asynchronous processing'],
  [204, 'No Content', 'Success with empty response body'],
  [206, 'Partial Content', 'Range request satisfied (video streaming/downloads)'],
  [301, 'Moved Permanently', 'Permanent redirect — update bookmarks & SEO'],
  [302, 'Found', 'Temporary redirect to another URI'],
  [304, 'Not Modified', 'Cached resource is still fresh (ETag/If-Modified-Since)'],
  [307, 'Temporary Redirect', 'Temporary redirect preserving HTTP method & body'],
  [308, 'Permanent Redirect', 'Permanent redirect preserving HTTP method & body'],
  [400, 'Bad Request', 'Malformed syntax or invalid parameters'],
  [401, 'Unauthorized', 'Authentication credentials missing or invalid'],
  [403, 'Forbidden', 'Authenticated but lacks permission'],
  [404, 'Not Found', 'Requested resource does not exist'],
  [405, 'Method Not Allowed', 'HTTP verb not supported on this endpoint'],
  [408, 'Request Timeout', 'Server timed out waiting for client request'],
  [409, 'Conflict', 'Request conflicts with current resource state'],
  [410, 'Gone', 'Resource permanently deleted'],
  [413, 'Payload Too Large', 'Request body exceeds server size limit'],
  [415, 'Unsupported Media Type', 'Content-Type header not supported'],
  [418, "I'm a teapot", 'RFC 2324 April Fools HTCPCP easter egg'],
  [422, 'Unprocessable Content', 'Valid syntax but semantic validation failed'],
  [429, 'Too Many Requests', 'Rate limit exceeded — check Retry-After header'],
  [500, 'Internal Server Error', 'Unexpected server-side exception'],
  [502, 'Bad Gateway', 'Upstream server returned an invalid response'],
  [503, 'Service Unavailable', 'Server overloaded or under maintenance'],
  [504, 'Gateway Timeout', 'Upstream server failed to respond in time'],
];

const MIME_TYPES: Array<[string, string, string]> = [
  ['.html', 'text/html', 'HTML Document'],
  ['.css', 'text/css', 'Cascading Style Sheets'],
  ['.js / .mjs', 'text/javascript', 'JavaScript Module'],
  ['.json', 'application/json', 'JSON Data'],
  ['.xml', 'application/xml', 'XML Document'],
  ['.csv', 'text/csv', 'Comma-Separated Values'],
  ['.txt', 'text/plain', 'Plain Text'],
  ['.md', 'text/markdown', 'Markdown Document'],
  ['.yaml / .yml', 'application/yaml', 'YAML Config'],
  ['.pdf', 'application/pdf', 'Adobe PDF'],
  ['.zip', 'application/zip', 'ZIP Archive'],
  ['.gz', 'application/gzip', 'GZIP Compressed'],
  ['.png', 'image/png', 'PNG Image'],
  ['.jpg / .jpeg', 'image/jpeg', 'JPEG Image'],
  ['.webp', 'image/webp', 'WebP Image'],
  ['.avif', 'image/avif', 'AVIF Image'],
  ['.svg', 'image/svg+xml', 'Scalable Vector Graphics'],
  ['.gif', 'image/gif', 'GIF Image'],
  ['.ico', 'image/x-icon', 'Favicon Icon'],
  ['.mp3', 'audio/mpeg', 'MP3 Audio'],
  ['.wav', 'audio/wav', 'WAV Audio'],
  ['.mp4', 'video/mp4', 'MP4 Video'],
  ['.webm', 'video/webm', 'WebM Video'],
  ['.woff2', 'font/woff2', 'WOFF2 Web Font'],
  ['.wasm', 'application/wasm', 'WebAssembly Binary'],
  ['.bin', 'application/octet-stream', 'Arbitrary Binary Data'],
];

const HTTP_HEADERS: Array<[string, 'Request' | 'Response' | 'Both', string]> = [
  ['Authorization', 'Request', 'Credentials such as Bearer <token> or Basic <base64>'],
  ['Content-Type', 'Both', 'Media type of the body (e.g. application/json; charset=utf-8)'],
  ['Accept', 'Request', 'MIME types the client understands'],
  ['Cache-Control', 'Both', 'Caching directives: max-age, no-store, stale-while-revalidate'],
  ['ETag', 'Response', 'Version identifier for conditional GET / 304 Not Modified'],
  ['Access-Control-Allow-Origin', 'Response', 'CORS origin permitted to read the response'],
  ['Content-Security-Policy', 'Response', 'Restricts script/style/frame sources to prevent XSS'],
  ['Strict-Transport-Security', 'Response', 'Forces HTTPS connections (HSTS)'],
  ['Set-Cookie', 'Response', 'Sends HTTP cookies with HttpOnly, Secure, SameSite flags'],
  ['X-Frame-Options', 'Response', 'Prevents clickjacking via iframe embedding (DENY / SAMEORIGIN)'],
  ['X-Content-Type-Options', 'Response', 'nosniff disables MIME type sniffing'],
  ['Referrer-Policy', 'Response', 'Controls how much Referer info is sent with requests'],
  ['User-Agent', 'Request', 'Identifies client browser, OS, or SDK'],
  ['Retry-After', 'Response', 'Seconds or HTTP date before retrying after 429 / 503'],
];

const GIT_RECIPES: Array<[string, string, string]> = [
  ['Undo last commit (keep changes staged)', 'git reset --soft HEAD~1', 'Undo'],
  ['Undo last commit (keep changes unstaged)', 'git reset HEAD~1', 'Undo'],
  ['Revert a pushed commit safely', 'git revert <commit-hash>', 'Undo'],
  ['Amend last commit message or files', 'git commit --amend', 'Commit'],
  ['Discard unstaged changes in a file', 'git restore <file>', 'Undo'],
  ['Unstage a staged file', 'git restore --staged <file>', 'Undo'],
  ['Create and switch to new branch', 'git switch -c feat/my-feature', 'Branch'],
  ['Stash untracked + tracked changes', 'git stash push -u -m "wip"', 'Stash'],
  ['Pop latest stash', 'git stash pop', 'Stash'],
  ['Rebase feature branch onto main', 'git fetch origin && git rebase origin/main', 'Sync'],
  ['Squash last 3 commits interactively', 'git rebase -i HEAD~3', 'History'],
  ['Compact one-line graph log', 'git log --oneline --graph --decorate -n 20', 'Inspect'],
  ['Find commit that introduced a bug', 'git bisect start && git bisect bad && git bisect good <tag>', 'Debug'],
  ['Recover deleted branch or reset commit', 'git reflog', 'Undo'],
];

const ASCII_CTRL: Record<number, string> = {
  0: 'NUL', 1: 'SOH', 2: 'STX', 3: 'ETX', 4: 'EOT', 5: 'ENQ', 6: 'ACK', 7: 'BEL',
  8: 'BS', 9: 'TAB', 10: 'LF', 11: 'VT', 12: 'FF', 13: 'CR', 14: 'SO', 15: 'SI',
  16: 'DLE', 17: 'DC1', 18: 'DC2', 19: 'DC3', 20: 'DC4', 21: 'NAK', 22: 'SYN', 23: 'ETB',
  24: 'CAN', 25: 'EM', 26: 'SUB', 27: 'ESC', 28: 'FS', 29: 'GS', 30: 'RS', 31: 'US',
  32: 'SPACE', 127: 'DEL',
};

function parseUserAgent(ua: string) {
  const browser =
    /Edg\/([\d.]+)/.exec(ua)
      ? `Microsoft Edge ${/Edg\/([\d.]+)/.exec(ua)?.[1]}`
      : /OPR\/([\d.]+)/.exec(ua)
        ? `Opera ${/OPR\/([\d.]+)/.exec(ua)?.[1]}`
        : /Chrome\/([\d.]+)/.exec(ua)
          ? `Google Chrome ${/Chrome\/([\d.]+)/.exec(ua)?.[1]}`
          : /Firefox\/([\d.]+)/.exec(ua)
            ? `Mozilla Firefox ${/Firefox\/([\d.]+)/.exec(ua)?.[1]}`
            : /Version\/([\d.]+).*Safari/.exec(ua)
              ? `Safari ${/Version\/([\d.]+)/.exec(ua)?.[1]}`
              : 'Unknown Browser';

  const engine = /Gecko\/\d+/.test(ua)
    ? 'Gecko'
    : /AppleWebKit\/([\d.]+)/.test(ua)
      ? /Chrome|Edg/.test(ua)
        ? 'Blink'
        : 'WebKit'
      : 'Unknown';

  const os = /Windows NT 10\.0/.test(ua)
    ? 'Windows 10 / 11'
    : /Mac OS X ([\d_]+)/.exec(ua)
      ? `macOS ${/Mac OS X ([\d_]+)/.exec(ua)?.[1].replace(/_/g, '.')}`
      : /Android ([\d.]+)/.exec(ua)
        ? `Android ${/Android ([\d.]+)/.exec(ua)?.[1]}`
        : /iPhone OS ([\d_]+)/.exec(ua)
          ? `iOS ${/iPhone OS ([\d_]+)/.exec(ua)?.[1].replace(/_/g, '.')}`
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Unknown OS';

  const device = /Mobile|iPhone|Android.*Mobile/.test(ua)
    ? 'Mobile'
    : /iPad|Tablet/.test(ua)
      ? 'Tablet'
      : /bot|crawl|spider/i.test(ua)
        ? 'Bot / Crawler'
        : 'Desktop';

  return { browser, engine, os, device };
}

const emptySubscribe = () => () => {};

function useClientSnapshot<T>(getSnapshot: () => T, fallback: T): T {
  return useSyncExternalStore(emptySubscribe, getSnapshot, () => fallback);
}

interface KeyEventInfo {
  key: string;
  code: string;
  keyCode: number;
  location: number;
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  meta: boolean;
}

export function ReferenceAndBrowserTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: RefBrowserMode;
}) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [uaInput, setUaInput] = useState(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36'
  );
  const [lastKey, setLastKey] = useState<KeyEventInfo | null>(null);
  const [keyHistory, setKeyHistory] = useState<string[]>([]);

  const isClient = useClientSnapshot(() => true, false);

  const browserSnapshot = useMemo(() => {
    if (!isClient) return null;
    return {
      userAgent: navigator.userAgent,
      language: navigator.language,
      languages: navigator.languages?.join(', ') ?? navigator.language,
      platform: navigator.platform || 'N/A',
      cores: navigator.hardwareConcurrency ?? 'N/A',
      viewport: `${window.innerWidth} × ${window.innerHeight} px`,
      screen: `${window.screen.width} × ${window.screen.height} px`,
      dpr: `${window.devicePixelRatio}x`,
      colorDepth: `${window.screen.colorDepth}-bit`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      cookiesEnabled: navigator.cookieEnabled ? 'Yes' : 'No',
      webCrypto: Boolean(window.crypto?.subtle) ? 'Supported' : 'No',
      clipboard: Boolean(navigator.clipboard) ? 'Supported' : 'No',
      serviceWorker: 'serviceWorker' in navigator ? 'Supported' : 'No',
    };
  }, [isClient]);

  useEffect(() => {
    if (mode !== 'keyboard-tester') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      e.preventDefault();
      const info: KeyEventInfo = {
        key: e.key,
        code: e.code,
        keyCode: e.keyCode,
        location: e.location,
        ctrl: e.ctrlKey,
        shift: e.shiftKey,
        alt: e.altKey,
        meta: e.metaKey,
      };
      setLastKey(info);
      setKeyHistory((prev) => [`${e.code} ("${e.key}")`, ...prev].slice(0, 12));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode]);

  const q = query.trim().toLowerCase();

  const filteredStatuses = useMemo(
    () =>
      HTTP_STATUS_CODES.filter(
        ([code, title, desc]) =>
          !q ||
          String(code).includes(q) ||
          title.toLowerCase().includes(q) ||
          desc.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredMimes = useMemo(
    () =>
      MIME_TYPES.filter(
        ([ext, mime, desc]) =>
          !q ||
          ext.toLowerCase().includes(q) ||
          mime.toLowerCase().includes(q) ||
          desc.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredHeaders = useMemo(
    () =>
      HTTP_HEADERS.filter(
        ([name, dir, desc]) =>
          !q ||
          name.toLowerCase().includes(q) ||
          dir.toLowerCase().includes(q) ||
          desc.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredGit = useMemo(
    () =>
      GIT_RECIPES.filter(
        ([title, cmd, cat]) =>
          !q ||
          title.toLowerCase().includes(q) ||
          cmd.toLowerCase().includes(q) ||
          cat.toLowerCase().includes(q)
      ),
    [q]
  );

  const asciiRows = useMemo(() => {
    const rows = Array.from({ length: 128 }, (_, i) => ({
      dec: i,
      hex: i.toString(16).toUpperCase().padStart(2, '0'),
      oct: i.toString(8).padStart(3, '0'),
      bin: i.toString(2).padStart(7, '0'),
      ch: ASCII_CTRL[i] ?? String.fromCharCode(i),
    }));
    if (!q) return rows;
    return rows.filter(
      (r) =>
        String(r.dec) === q ||
        r.hex.toLowerCase().includes(q) ||
        r.ch.toLowerCase().includes(q)
    );
  }, [q]);

  const parsedUa = useMemo(() => parseUserAgent(uaInput), [uaInput]);

  const copyPayload = useMemo(() => {
    if (mode === 'browser-info' && browserSnapshot) {
      return JSON.stringify(browserSnapshot, null, 2);
    }
    if (mode === 'user-agent') {
      return JSON.stringify(parsedUa, null, 2);
    }
    if (mode === 'keyboard-tester' && lastKey) {
      return JSON.stringify(lastKey, null, 2);
    }
    if (mode === 'git-commands') {
      return filteredGit.map(([title, cmd]) => `# ${title}\n${cmd}`).join('\n\n');
    }
    return '';
  }, [browserSnapshot, filteredGit, lastKey, mode, parsedUa]);

  const isTableMode =
    mode === 'http-status' ||
    mode === 'mime-lookup' ||
    mode === 'http-headers' ||
    mode === 'git-commands' ||
    mode === 'ascii-table';

  return (
    <ToolWorkspace
      tool={tool}
      outputValue={copyPayload}
      inputTitle={
        isTableMode
          ? t('ค้นหาและตัวกรอง', 'Search & Filter')
          : t('ข้อมูลนำเข้า / การโต้ตอบ', 'Input / Live Capture')
      }
      outputTitle={t('ผลลัพธ์ / ตารางอ้างอิง', 'Results / Reference')}
      leftPane={
        <div className="space-y-4">
          {isTableMode && (
            <div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('พิมพ์คำค้นหา เช่น 404, json, cors, undo...', 'Filter e.g. 404, json, cors, undo...')}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] py-2.5 pl-9 pr-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--cat)]"
                />
              </div>
              <p className="mt-2 text-xs text-[var(--muted)]">
                {mode === 'http-status' && t(`พบ ${filteredStatuses.length} รหัสสถานะ HTTP`, `${filteredStatuses.length} status codes`)}
                {mode === 'mime-lookup' && t(`พบ ${filteredMimes.length} ชนิด MIME`, `${filteredMimes.length} MIME types`)}
                {mode === 'http-headers' && t(`พบ ${filteredHeaders.length} HTTP Headers`, `${filteredHeaders.length} HTTP headers`)}
                {mode === 'git-commands' && t(`พบ ${filteredGit.length} คำสั่ง Git`, `${filteredGit.length} Git recipes`)}
                {mode === 'ascii-table' && t(`แสดง ${asciiRows.length} / 128 อักขระ ASCII`, `${asciiRows.length} / 128 ASCII characters`)}
              </p>
            </div>
          )}

          {mode === 'user-agent' && (
            <div className="space-y-3">
              <textarea
                value={uaInput}
                onChange={(e) => setUaInput(e.target.value)}
                rows={5}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)]"
              />
              {browserSnapshot && (
                <button
                  type="button"
                  onClick={() => setUaInput(browserSnapshot.userAgent)}
                  className="rounded-xl bg-[var(--cat)] px-3 py-1.5 text-xs font-bold text-[var(--cat-ink)]"
                >
                  {t('ใช้ User-Agent ของเบราว์เซอร์นี้', 'Use My Current Browser UA')}
                </button>
              )}
            </div>
          )}

          {mode === 'browser-info' && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-4 text-xs leading-relaxed text-[var(--muted)]">
              {t(
                'ข้อมูลทั้งหมดด้านขวาอ่านจาก Window / Navigator API ในเบราว์เซอร์ของคุณโดยตรง ไม่มีการส่งข้อมูลออกนอกเครื่อง',
                'All diagnostics on the right are read directly from your local Window & Navigator APIs — zero network requests.'
              )}
            </div>
          )}

          {mode === 'keyboard-tester' && (
            <div className="space-y-3">
              <div className="flex min-h-[160px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--cat)] bg-[var(--cat-soft)] p-6 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {t('กดปุ่มใดก็ได้บนคีย์บอร์ดตอนนี้', 'Press any key on your keyboard now')}
                </p>
                <p className="mt-3 font-mono text-4xl font-bold text-[var(--ink)]">
                  {lastKey ? (lastKey.key === ' ' ? 'Space' : lastKey.key) : '⌘ / Key'}
                </p>
                {lastKey && (
                  <p className="mt-1 font-mono text-xs text-[var(--cat)]">
                    {lastKey.code} (keyCode: {lastKey.keyCode})
                  </p>
                )}
              </div>
              {keyHistory.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {keyHistory.map((k, idx) => (
                    <span
                      key={`${k}-${idx}`}
                      className="rounded-md border border-[var(--border)] bg-[var(--field)] px-2 py-0.5 font-mono text-[11px] text-[var(--muted)]"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      }
      rightPane={
        <div className="max-h-[460px] space-y-2 overflow-auto pr-1">
          {mode === 'http-status' &&
            filteredStatuses.map(([code, title, desc]) => (
              <div
                key={code}
                className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2.5"
              >
                <span
                  className={`rounded-lg px-2 py-0.5 font-mono text-xs font-bold ${
                    code < 300
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : code < 400
                        ? 'bg-sky-500/20 text-sky-400'
                        : code < 500
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {code}
                </span>
                <div>
                  <p className="text-xs font-bold text-[var(--ink)]">{title}</p>
                  <p className="text-[11px] text-[var(--muted)]">{desc}</p>
                </div>
              </div>
            ))}

          {mode === 'mime-lookup' &&
            filteredMimes.map(([ext, mime, desc]) => (
              <div
                key={ext}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 text-xs"
              >
                <span className="font-mono font-bold text-[var(--cat)]">{ext}</span>
                <span className="font-mono text-[var(--ink)]">{mime}</span>
                <span className="text-[11px] text-[var(--muted)]">{desc}</span>
              </div>
            ))}

          {mode === 'http-headers' &&
            filteredHeaders.map(([name, dir, desc]) => (
              <div
                key={name}
                className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--ink)]">{name}</span>
                  <span className="rounded bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cat)]">
                    {dir}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">{desc}</p>
              </div>
            ))}

          {mode === 'git-commands' &&
            filteredGit.map(([title, cmd, cat]) => (
              <div
                key={cmd}
                className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--ink)]">{title}</p>
                  <span className="rounded bg-[var(--surface)] px-2 py-0.5 text-[10px] text-[var(--cat)]">
                    {cat}
                  </span>
                </div>
                <pre className="mt-1.5 overflow-x-auto font-mono text-xs text-[var(--cat)]">
                  $ {cmd}
                </pre>
              </div>
            ))}

          {mode === 'ascii-table' && (
            <table className="w-full text-left font-mono text-xs">
              <thead className="sticky top-0 bg-[var(--surface)] text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-1.5">Dec</th>
                  <th className="px-2 py-1.5">Hex</th>
                  <th className="px-2 py-1.5">Oct</th>
                  <th className="px-2 py-1.5">Bin</th>
                  <th className="px-2 py-1.5">Char</th>
                </tr>
              </thead>
              <tbody>
                {asciiRows.map((r) => (
                  <tr key={r.dec} className="border-t border-[var(--border)]">
                    <td className="px-2 py-1 text-[var(--muted)]">{r.dec}</td>
                    <td className="px-2 py-1 text-[var(--ink)]">0x{r.hex}</td>
                    <td className="px-2 py-1 text-[var(--muted)]">{r.oct}</td>
                    <td className="px-2 py-1 text-[var(--muted)]">{r.bin}</td>
                    <td className="px-2 py-1 font-bold text-[var(--cat)]">{r.ch}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {mode === 'user-agent' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                [t('เบราว์เซอร์ (Browser)', 'Browser'), parsedUa.browser],
                [t('เอนจิน (Engine)', 'Engine'), parsedUa.engine],
                [t('ระบบปฏิบัติการ (OS)', 'Operating System'), parsedUa.os],
                [t('ประเภทอุปกรณ์ (Device)', 'Device Type'), parsedUa.device],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-3"
                >
                  <p className="text-[11px] font-semibold text-[var(--muted)]">{k}</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--ink)]">{v}</p>
                </div>
              ))}
            </div>
          )}

          {mode === 'browser-info' && browserSnapshot && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Object.entries(browserSnapshot).map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2"
                >
                  <p className="text-[11px] font-semibold text-[var(--muted)]">{k}</p>
                  <p className="break-all font-mono text-xs text-[var(--ink)]">{String(v)}</p>
                </div>
              ))}
            </div>
          )}

          {mode === 'keyboard-tester' && (
            <div className="grid grid-cols-2 gap-2">
              {[
                ['event.key', lastKey?.key ?? '—'],
                ['event.code', lastKey?.code ?? '—'],
                ['event.keyCode', lastKey ? String(lastKey.keyCode) : '—'],
                ['event.location', lastKey ? String(lastKey.location) : '—'],
                ['Ctrl', lastKey?.ctrl ? 'Yes' : 'No'],
                ['Shift', lastKey?.shift ? 'Yes' : 'No'],
                ['Alt', lastKey?.alt ? 'Yes' : 'No'],
                ['Meta / Cmd', lastKey?.meta ? 'Yes' : 'No'],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2"
                >
                  <p className="text-[11px] font-semibold text-[var(--muted)]">{k}</p>
                  <p className="font-mono text-sm font-bold text-[var(--ink)]">{v}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      }
    />
  );
}
