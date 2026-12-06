'use client';

import { useMemo, useState } from 'react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type GitSemverMode =
  | 'gitignore'
  | 'commit'
  | 'branch'
  | 'semver'
  | 'github-url'
  | 'cron';

const GITIGNORE_TEMPLATES: Record<string, string> = {
  Node: `node_modules/\nnpm-debug.log*\nyarn-error.log*\n.pnpm-debug.log*\n.env\n.env.local`,
  'Next.js': `.next/\nout/\nbuild/\nnext-env.d.ts\n*.tsbuildinfo`,
  Python: `__pycache__/\n*.py[cod]\n.venv/\nvenv/\n.pytest_cache/\ndist/\n*.egg-info/`,
  Go: `bin/\n*.exe\n*.test\n*.out\nvendor/`,
  Rust: `target/\n**/*.rs.bk\nCargo.lock`,
  macOS: `.DS_Store\n.AppleDouble\n.LSOverride`,
  Windows: `Thumbs.db\nDesktop.ini\n*.lnk`,
  VSCode: `.vscode/*\n!.vscode/extensions.json\n!.vscode/settings.json`,
};

function parseSemver(raw: string) {
  const m = raw
    .trim()
    .match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] ?? '',
    build: m[5] ?? '',
  };
}

function compareSemver(a: ReturnType<typeof parseSemver>, b: ReturnType<typeof parseSemver>): number {
  if (!a || !b) return 0;
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (a.prerelease && !b.prerelease) return -1;
  if (!a.prerelease && b.prerelease) return 1;
  return a.prerelease.localeCompare(b.prerelease);
}

function matchCronPart(val: number, expr: string): boolean {
  if (expr === '*') return true;
  return expr.split(',').some((seg) => {
    if (seg.startsWith('*/')) {
      const step = Number(seg.slice(2));
      return step > 0 && val % step === 0;
    }
    if (seg.includes('-')) {
      const [lo, hi] = seg.split('-').map(Number);
      return val >= lo && val <= hi;
    }
    return Number(seg) === val;
  });
}

function getNextCronRuns(expr: string, count = 8): string[] {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return [];
  const [minE, hrE, domE, monE, dowE] = parts;
  const runs: string[] = [];
  const cur = new Date(Date.UTC(2026, 11, 6, 12, 0, 0));
  let guard = 0;
  while (runs.length < count && guard++ < 60000) {
    cur.setUTCMinutes(cur.getUTCMinutes() + 1);
    if (
      matchCronPart(cur.getUTCMinutes(), minE) &&
      matchCronPart(cur.getUTCHours(), hrE) &&
      matchCronPart(cur.getUTCDate(), domE) &&
      matchCronPart(cur.getUTCMonth() + 1, monE) &&
      matchCronPart(cur.getUTCDay(), dowE)
    ) {
      runs.push(cur.toISOString().replace('T', ' ').slice(0, 16) + ' UTC');
    }
  }
  return runs;
}

export function GitAndSemverTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: GitSemverMode;
}) {
  const { t } = useLanguage();
  const [selectedTemplates, setSelectedTemplates] = useState<string[]>([
    'Node',
    'Next.js',
    'macOS',
    'Windows',
    'VSCode',
  ]);
  const [commitType, setCommitType] = useState('feat');
  const [commitScope, setCommitScope] = useState('auth');
  const [commitDesc, setCommitDesc] = useState('add OAuth2 PKCE login flow');
  const [commitBreaking, setCommitBreaking] = useState(false);

  const [ticketId, setTicketId] = useState('JIRA-142');
  const [branchTitle, setBranchTitle] = useState('Add dark mode toggle & Thai i18n');

  const [verA, setVerA] = useState('2.4.1-beta.1');
  const [verB, setVerB] = useState('2.5.0');

  const [ghUrl, setGhUrl] = useState(
    'https://github.com/vercel/next.js/blob/canary/packages/next/package.json'
  );

  const [cronExpr, setCronExpr] = useState('0 9 * * 1-5');

  const output = useMemo(() => {
    if (mode === 'gitignore') {
      return selectedTemplates
        .map((k) => `# === ${k} ===\n${GITIGNORE_TEMPLATES[k]}`)
        .join('\n\n');
    }
    if (mode === 'commit') {
      const bang = commitBreaking ? '!' : '';
      const scope = commitScope.trim() ? `(${commitScope.trim()})` : '';
      const header = `${commitType}${scope}${bang}: ${commitDesc.trim()}`;
      return commitBreaking
        ? `${header}\n\nBREAKING CHANGE: describe breaking migration steps here.`
        : header;
    }
    if (mode === 'branch') {
      const slug = branchTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      const ticket = ticketId.trim() ? `${ticketId.trim()}-` : '';
      const branch = `${commitType}/${ticket}${slug}`;
      return `${branch}\n\ngit checkout -b ${branch}`;
    }
    if (mode === 'semver') {
      const a = parseSemver(verA);
      const b = parseSemver(verB);
      if (!a) return 'Invalid SemVer A';
      const cmp = b ? compareSemver(a, b) : 0;
      return JSON.stringify(
        {
          parsed: a,
          nextPatch: `${a.major}.${a.minor}.${a.patch + 1}`,
          nextMinor: `${a.major}.${a.minor + 1}.0`,
          nextMajor: `${a.major + 1}.0.0`,
          comparisonWithB: b
            ? cmp < 0
              ? `${verA} < ${verB}`
              : cmp > 0
                ? `${verA} > ${verB}`
                : `${verA} == ${verB}`
            : undefined,
        },
        null,
        2
      );
    }
    if (mode === 'github-url') {
      try {
        const u = new URL(ghUrl.trim());
        const segs = u.pathname.split('/').filter(Boolean);
        const owner = segs[0] ?? '';
        const repo = (segs[1] ?? '').replace(/\.git$/, '');
        const isBlob = segs[2] === 'blob' || segs[2] === 'tree';
        const branch = isBlob ? segs[3] ?? 'main' : 'main';
        const filePath = isBlob ? segs.slice(4).join('/') : '';
        return JSON.stringify(
          {
            owner,
            repo,
            branch,
            path: filePath || '/',
            httpsClone: `https://github.com/${owner}/${repo}.git`,
            sshClone: `git@github.com:${owner}/${repo}.git`,
            zipDownload: `https://github.com/${owner}/${repo}/archive/refs/heads/${branch}.zip`,
            rawUrl: filePath
              ? `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}`
              : null,
          },
          null,
          2
        );
      } catch {
        return 'Invalid GitHub URL';
      }
    }
    // cron
    const parts = cronExpr.trim().split(/\s+/);
    if (parts.length !== 5) {
      return 'Invalid cron expression (expected 5 fields: minute hour day-of-month month day-of-week)';
    }
    const runs = getNextCronRuns(cronExpr, 10);
    return [
      `Expression : ${cronExpr}`,
      `Fields     : min=${parts[0]} | hour=${parts[1]} | dom=${parts[2]} | month=${parts[3]} | dow=${parts[4]}`,
      '',
      'Next 10 Scheduled Runs (UTC):',
      ...runs.map((r, i) => `${String(i + 1).padStart(2, ' ')}. ${r}`),
    ].join('\n');
  }, [
    mode,
    selectedTemplates,
    commitType,
    commitScope,
    commitDesc,
    commitBreaking,
    ticketId,
    branchTitle,
    verA,
    verB,
    ghUrl,
    cronExpr,
  ]);

  const toggleTpl = (name: string) => {
    setSelectedTemplates((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ตั้งค่า', 'Configuration')}
      outputTitle={t('ผลลัพธ์', 'Generated Output')}
      outputValue={output}
      downloadFilename={mode === 'gitignore' ? '.gitignore' : `${tool.slug}.txt`}
      leftPane={
        <div className="flex-1 space-y-4 p-5">
          {mode === 'gitignore' && (
            <div className="flex flex-wrap gap-2">
              {Object.keys(GITIGNORE_TEMPLATES).map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => toggleTpl(tpl)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    selectedTemplates.includes(tpl)
                      ? 'jk-btn-primary'
                      : 'jk-btn-secondary'
                  }`}
                >
                  {tpl}
                </button>
              ))}
            </div>
          )}

          {(mode === 'commit' || mode === 'branch') && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {['feat', 'fix', 'docs', 'refactor', 'perf', 'test', 'chore'].map((tp) => (
                  <button key={tp} type="button" onClick={() => setCommitType(tp)} className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${commitType === tp ? 'jk-btn-primary' : 'jk-btn-secondary'}`}>
                    {tp}
                  </button>
                ))}
              </div>
              {mode === 'commit' ? (
                <>
                  <input type="text" value={commitScope} onChange={(e) => setCommitScope(e.target.value)} placeholder="scope (e.g. auth)" className="jk-input w-full rounded-xl px-3 py-2 font-mono text-xs" />
                  <input type="text" value={commitDesc} onChange={(e) => setCommitDesc(e.target.value)} placeholder="short description" className="jk-input w-full rounded-xl px-3 py-2 text-sm" />
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-2)]">
                    <input type="checkbox" checked={commitBreaking} onChange={(e) => setCommitBreaking(e.target.checked)} className="accent-[var(--cat)]" />
                    BREAKING CHANGE (!)
                  </label>
                </>
              ) : (
                <>
                  <input type="text" value={ticketId} onChange={(e) => setTicketId(e.target.value)} placeholder="Ticket ID (e.g. JIRA-142)" className="jk-input w-full rounded-xl px-3 py-2 font-mono text-xs" />
                  <input type="text" value={branchTitle} onChange={(e) => setBranchTitle(e.target.value)} placeholder="Feature or task title" className="jk-input w-full rounded-xl px-3 py-2 text-sm" />
                </>
              )}
            </>
          )}

          {mode === 'semver' && (
            <div className="space-y-3">
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">Version A</span>
                <input type="text" value={verA} onChange={(e) => setVerA(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">Compare with Version B</span>
                <input type="text" value={verB} onChange={(e) => setVerB(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
            </div>
          )}

          {mode === 'github-url' && (
            <label className="block space-y-1 text-xs">
              <span className="text-[var(--ink-2)]">GitHub Repository / File URL</span>
              <input type="url" value={ghUrl} onChange={(e) => setGhUrl(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2.5 font-mono text-xs" />
            </label>
          )}

          {mode === 'cron' && (
            <div className="space-y-3">
              <input type="text" value={cronExpr} onChange={(e) => setCronExpr(e.target.value)} className="jk-input w-full rounded-xl px-4 py-3 font-mono text-lg font-bold" />
              <div className="flex flex-wrap gap-1.5">
                {[
                  { expr: '*/15 * * * *', label: 'Every 15m' },
                  { expr: '0 9 * * 1-5', label: 'Weekdays 9:00' },
                  { expr: '0 0 * * 0', label: 'Weekly Sun' },
                  { expr: '0 0 1 * *', label: 'Monthly 1st' },
                ].map((p) => (
                  <button key={p.expr} type="button" onClick={() => setCronExpr(p.expr)} className="jk-btn-secondary rounded-lg px-2.5 py-1 text-xs">
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      }
      rightPane={
        <pre className="h-full max-h-[540px] flex-1 overflow-auto bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
          <code>{output}</code>
        </pre>
      }
    />
  );
}
