'use client';

import { useMemo, useState } from 'react';
import { Play, Plus, Trash2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type NetworkUrlMode =
  | 'url-parser'
  | 'query-builder'
  | 'query-parser'
  | 'utm-builder'
  | 'http-client'
  | 'curl-converter'
  | 'curl-gen'
  | 'fetch-gen'
  | 'axios-gen'
  | 'httpie-gen'
  | 'subnet'
  | 'cidr-split'
  | 'ip-range'
  | 'ipv6'
  | 'ip-converter'
  | 'chmod';

/* ---------- IPv4 helpers ---------- */
function ipv4ToInt(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let val = 0;
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    val = ((val << 8) | n) >>> 0;
  }
  return val >>> 0;
}

function intToIpv4(num: number): string {
  const n = num >>> 0;
  return [
    (n >>> 24) & 255,
    (n >>> 16) & 255,
    (n >>> 8) & 255,
    n & 255,
  ].join('.');
}

function prefixToMask(prefix: number): number {
  if (prefix <= 0) return 0;
  if (prefix >= 32) return 0xffffffff >>> 0;
  return (0xffffffff << (32 - prefix)) >>> 0;
}

function ipv4RangeToCidrs(startIp: string, endIp: string): string[] | null {
  const start = ipv4ToInt(startIp);
  const end = ipv4ToInt(endIp);
  if (start === null || end === null || start > end) return null;
  const result: string[] = [];
  let cur = start;
  while (cur <= end) {
    let maxSize = 32;
    while (maxSize > 0) {
      const mask = prefixToMask(maxSize - 1);
      if ((cur & mask) >>> 0 !== cur) break;
      const blockSize = Math.pow(2, 32 - (maxSize - 1));
      if (cur + blockSize - 1 > end) break;
      maxSize--;
    }
    result.push(`${intToIpv4(cur)}/${maxSize}`);
    const step = Math.pow(2, 32 - maxSize);
    if (cur + step > 0xffffffff) break;
    cur = (cur + step) >>> 0;
  }
  return result;
}

/* ---------- IPv6 helpers ---------- */
function expandIpv6(raw: string): string | null {
  const input = raw.trim().split('/')[0];
  if (!input) return null;
  const halves = input.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = halves.length === 2 ? 8 - (left.length + right.length) : 0;
  if (missing < 0 || (halves.length === 1 && left.length !== 8)) return null;
  const groups = [...left, ...Array(missing).fill('0'), ...right];
  if (groups.length !== 8) return null;
  const padded: string[] = [];
  for (const g of groups) {
    if (!/^[0-9a-fA-F]{1,4}$/.test(g)) return null;
    padded.push(g.toLowerCase().padStart(4, '0'));
  }
  return padded.join(':');
}

function compressIpv6(expanded: string): string {
  const groups = expanded.split(':').map((g) => g.replace(/^0+/, '') || '0');
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;
  for (let i = 0; i < groups.length; i++) {
    if (groups[i] === '0') {
      if (curStart === -1) curStart = i;
      curLen++;
      if (curLen > bestLen) {
        bestStart = curStart;
        bestLen = curLen;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }
  if (bestLen < 2) return groups.join(':');
  const left = groups.slice(0, bestStart).join(':');
  const right = groups.slice(bestStart + bestLen).join(':');
  return `${left}::${right}`;
}

/* ---------- cURL parser & request code generators ---------- */
interface ParsedReq {
  method: string;
  url: string;
  headers: Array<{ key: string; value: string }>;
  body: string;
}

function parseCurl(cmd: string): ParsedReq {
  const cleaned = cmd.replace(/\\\r?\n/g, ' ').trim();
  const tokens: string[] = [];
  const regex = /'([^']*)'|"((?:\\.|[^"\\])*)"|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(cleaned)) !== null) {
    if (m[1] !== undefined) tokens.push(m[1]);
    else if (m[2] !== undefined) tokens.push(m[2].replace(/\\"/g, '"'));
    else if (m[3] !== undefined) tokens.push(m[3]);
  }
  let method = '';
  let url = '';
  const headers: Array<{ key: string; value: string }> = [];
  let body = '';
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk === 'curl') continue;
    if ((tk === '-X' || tk === '--request') && tokens[i + 1]) {
      method = tokens[++i].toUpperCase();
    } else if ((tk === '-H' || tk === '--header') && tokens[i + 1]) {
      const h = tokens[++i];
      const idx = h.indexOf(':');
      if (idx > 0) {
        headers.push({ key: h.slice(0, idx).trim(), value: h.slice(idx + 1).trim() });
      }
    } else if (
      (tk === '-d' || tk === '--data' || tk === '--data-raw' || tk === '--data-binary') &&
      tokens[i + 1]
    ) {
      body = tokens[++i];
    } else if (tk.startsWith('http://') || tk.startsWith('https://')) {
      url = tk;
    }
  }
  if (!method) method = body ? 'POST' : 'GET';
  return { method, url: url || 'https://api.example.com/v1/items', headers, body };
}

function generateRequestCode(
  req: ParsedReq,
  target: 'curl' | 'fetch' | 'axios' | 'python' | 'go' | 'php' | 'httpie'
): string {
  const hdrObj = Object.fromEntries(
    req.headers.filter((h) => h.key.trim()).map((h) => [h.key.trim(), h.value])
  );
  const hasHeaders = Object.keys(hdrObj).length > 0;
  const hasBody = Boolean(req.body.trim()) && req.method !== 'GET' && req.method !== 'HEAD';

  if (target === 'curl') {
    const lines = [`curl -X ${req.method} '${req.url}'`];
    for (const [k, v] of Object.entries(hdrObj)) {
      lines.push(`  -H '${k}: ${v}'`);
    }
    if (hasBody) {
      lines.push(`  -d '${req.body.replace(/'/g, `'\\''`)}'`);
    }
    return lines.join(' \\\n');
  }

  if (target === 'httpie') {
    const parts = [`http ${req.method} '${req.url}'`];
    for (const [k, v] of Object.entries(hdrObj)) {
      parts.push(`  '${k}:${v}'`);
    }
    if (hasBody) {
      return `echo '${req.body.replace(/'/g, `'\\''`)}' | ${parts.join(' \\\n')}`;
    }
    return parts.join(' \\\n');
  }

  if (target === 'fetch') {
    const opts: string[] = [`  method: '${req.method}',`];
    if (hasHeaders) {
      opts.push(`  headers: ${JSON.stringify(hdrObj, null, 2).replace(/\n/g, '\n  ')},`);
    }
    if (hasBody) {
      opts.push(`  body: ${JSON.stringify(req.body)},`);
    }
    return `const response = await fetch('${req.url}', {\n${opts.join('\n')}\n});\nconst data = await response.json();\nconsole.log(data);`;
  }

  if (target === 'axios') {
    const opts: string[] = [
      `  method: '${req.method.toLowerCase()}',`,
      `  url: '${req.url}',`,
    ];
    if (hasHeaders) {
      opts.push(`  headers: ${JSON.stringify(hdrObj, null, 2).replace(/\n/g, '\n  ')},`);
    }
    if (hasBody) {
      opts.push(`  data: ${req.body.trim().startsWith('{') ? req.body.trim() : JSON.stringify(req.body)},`);
    }
    return `import axios from 'axios';\n\nconst { data } = await axios({\n${opts.join('\n')}\n});\nconsole.log(data);`;
  }

  if (target === 'python') {
    const lines = [`import requests\n`];
    if (hasHeaders) lines.push(`headers = ${JSON.stringify(hdrObj, null, 2)}`);
    if (hasBody) lines.push(`payload = ${JSON.stringify(req.body)}`);
    const args = [`"${req.url}"`];
    if (hasHeaders) args.push('headers=headers');
    if (hasBody) args.push('data=payload');
    lines.push(
      `response = requests.${req.method.toLowerCase()}(${args.join(', ')})`,
      `print(response.status_code, response.text)`
    );
    return lines.join('\n');
  }

  if (target === 'go') {
    const hdrLines = Object.entries(hdrObj)
      .map(([k, v]) => `\treq.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`)
      .join('\n');
    return `package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"net/http"\n\t"strings"\n)\n\nfunc main() {\n\tpayload := strings.NewReader(${JSON.stringify(hasBody ? req.body : '')})\n\treq, _ := http.NewRequest("${req.method}", "${req.url}", payload)\n${hdrLines}\n\tres, _ := http.DefaultClient.Do(req)\n\tdefer res.Body.Close()\n\tbody, _ := io.ReadAll(res.Body)\n\tfmt.Println(string(body))\n}`;
  }

  // php
  const phpHeaders = Object.entries(hdrObj)
    .map(([k, v]) => `    '${k}: ${v}'`)
    .join(',\n');
  return `<?php\n$ch = curl_init('${req.url}');\ncurl_setopt_array($ch, [\n  CURLOPT_RETURNTRANSFER => true,\n  CURLOPT_CUSTOMREQUEST => '${req.method}',${
    hasHeaders ? `\n  CURLOPT_HTTPHEADER => [\n${phpHeaders}\n  ],` : ''
  }${hasBody ? `\n  CURLOPT_POSTFIELDS => ${JSON.stringify(req.body)},` : ''}\n]);\n$response = curl_exec($ch);\ncurl_close($ch);\necho $response;`;
}

export function NetworkAndUrlTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: NetworkUrlMode;
}) {
  const { t } = useLanguage();

  // URL / Query / UTM state
  const [urlInput, setUrlInput] = useState(
    'https://api.tinokit.dev:8443/v2/search?q=next+js&tag=tools&page=2#results'
  );
  const [baseUrl, setBaseUrl] = useState('https://tinokit.dev/launch');
  const [params, setParams] = useState<Array<{ key: string; value: string }>>([
    { key: 'q', value: 'data tools' },
    { key: 'lang', value: 'th' },
    { key: 'page', value: '1' },
  ]);
  const [utm, setUtm] = useState({
    source: 'facebook',
    medium: 'social',
    campaign: 'launch_2026',
    term: '',
    content: 'hero_cta',
  });

  // HTTP Client / Request Gen / cURL Converter state
  const [reqMethod, setReqMethod] = useState('GET');
  const [reqUrl, setReqUrl] = useState('https://jsonplaceholder.typicode.com/todos/1');
  const [reqHeaders, setReqHeaders] = useState<Array<{ key: string; value: string }>>([
    { key: 'Accept', value: 'application/json' },
    { key: 'Content-Type', value: 'application/json' },
  ]);
  const [reqBody, setReqBody] = useState('{\n  "title": "Hello Tino Kit",\n  "completed": false\n}');
  const [curlInput, setCurlInput] = useState(
    `curl -X POST 'https://api.example.com/v1/users' \\\n  -H 'Authorization: Bearer sk_live_123' \\\n  -H 'Content-Type: application/json' \\\n  -d '{"name":"Narin","role":"admin"}'`
  );
  const [curlTarget, setCurlTarget] = useState<'fetch' | 'axios' | 'python' | 'go' | 'php' | 'httpie'>('fetch');
  const [httpLoading, setHttpLoading] = useState(false);
  const [httpResp, setHttpResp] = useState<{
    status: number;
    statusText: string;
    durationMs: number;
    headers: string;
    body: string;
    error?: string;
  } | null>(null);

  // Network / Subnet / IPv6 / IP Converter state
  const [cidrInput, setCidrInput] = useState('192.168.10.0/24');
  const [splitPrefix, setSplitPrefix] = useState(26);
  const [rangeStart, setRangeStart] = useState('10.0.0.0');
  const [rangeEnd, setRangeEnd] = useState('10.0.3.255');
  const [ipv6Input, setIpv6Input] = useState('2001:0db8:0000:0000:0000:ff00:0042:8329/64');
  const [ipConvInput, setIpConvInput] = useState('192.168.1.42');

  // chmod state (owner, group, other -> [r, w, x])
  const [perms, setPerms] = useState<[number, number, number]>([7, 5, 5]);
  const [specialBits, setSpecialBits] = useState<number>(0);

  const parsedUrl = useMemo(() => {
    try {
      const u = new URL(urlInput.trim());
      const entries = Array.from(u.searchParams.entries());
      return {
        ok: true as const,
        protocol: u.protocol,
        username: u.username,
        hostname: u.hostname,
        port: u.port || (u.protocol === 'https:' ? '443 (default)' : u.protocol === 'http:' ? '80 (default)' : ''),
        origin: u.origin,
        pathname: u.pathname,
        search: u.search,
        hash: u.hash,
        entries,
      };
    } catch {
      return { ok: false as const };
    }
  }, [urlInput]);

  const builtQueryUrl = useMemo(() => {
    const sp = new URLSearchParams();
    if (mode === 'utm-builder') {
      if (utm.source.trim()) sp.set('utm_source', utm.source.trim());
      if (utm.medium.trim()) sp.set('utm_medium', utm.medium.trim());
      if (utm.campaign.trim()) sp.set('utm_campaign', utm.campaign.trim());
      if (utm.term.trim()) sp.set('utm_term', utm.term.trim());
      if (utm.content.trim()) sp.set('utm_content', utm.content.trim());
    } else {
      for (const p of params) {
        if (p.key.trim()) sp.append(p.key.trim(), p.value);
      }
    }
    const qs = sp.toString();
    if (!baseUrl.trim()) return qs ? `?${qs}` : '';
    const sep = baseUrl.includes('?') ? '&' : '?';
    return qs ? `${baseUrl.trim()}${sep}${qs}` : baseUrl.trim();
  }, [baseUrl, mode, params, utm]);

  const generatedReqSnippet = useMemo(() => {
    if (mode === 'curl-converter') {
      const parsed = parseCurl(curlInput);
      return generateRequestCode(parsed, curlTarget);
    }
    const req: ParsedReq = {
      method: reqMethod,
      url: reqUrl.trim() || 'https://api.example.com',
      headers: reqHeaders,
      body: reqBody,
    };
    const target =
      mode === 'curl-gen'
        ? 'curl'
        : mode === 'fetch-gen'
          ? 'fetch'
          : mode === 'axios-gen'
            ? 'axios'
            : 'httpie';
    return generateRequestCode(req, target);
  }, [curlInput, curlTarget, mode, reqBody, reqHeaders, reqMethod, reqUrl]);

  const subnetInfo = useMemo(() => {
    const [ipStr, prefStr] = cidrInput.trim().split('/');
    const ipInt = ipv4ToInt(ipStr ?? '');
    const prefix = Number(prefStr ?? '24');
    if (ipInt === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
      return null;
    }
    const mask = prefixToMask(prefix);
    const wildcard = (~mask) >>> 0;
    const network = (ipInt & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const totalIps = Math.pow(2, 32 - prefix);
    const usableHosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.max(0, totalIps - 2);
    const firstHost = prefix >= 31 ? network : (network + 1) >>> 0;
    const lastHost = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;

    // Splits if cidr-split
    const splits: Array<{ cidr: string; range: string; hosts: number }> = [];
    if (splitPrefix > prefix && splitPrefix <= 32) {
      const count = Math.min(64, Math.pow(2, splitPrefix - prefix));
      const step = Math.pow(2, 32 - splitPrefix);
      for (let i = 0; i < count; i++) {
        const net = (network + i * step) >>> 0;
        const bc = (net + step - 1) >>> 0;
        splits.push({
          cidr: `${intToIpv4(net)}/${splitPrefix}`,
          range: `${intToIpv4(net)} — ${intToIpv4(bc)}`,
          hosts: splitPrefix >= 31 ? step : Math.max(0, step - 2),
        });
      }
    }

    return {
      prefix,
      network: intToIpv4(network),
      broadcast: intToIpv4(broadcast),
      mask: intToIpv4(mask),
      wildcard: intToIpv4(wildcard),
      firstHost: intToIpv4(firstHost),
      lastHost: intToIpv4(lastHost),
      totalIps,
      usableHosts,
      binaryMask: mask.toString(2).padStart(32, '0').match(/.{8}/g)?.join('.') ?? '',
      splits,
    };
  }, [cidrInput, splitPrefix]);

  const ipRangeCidrs = useMemo(
    () => ipv4RangeToCidrs(rangeStart, rangeEnd),
    [rangeEnd, rangeStart]
  );

  const ipv6Info = useMemo(() => {
    const [addrPart, prefPart] = ipv6Input.trim().split('/');
    const expanded = expandIpv6(addrPart ?? '');
    if (!expanded) return null;
    const compressed = compressIpv6(expanded);
    const prefix = prefPart !== undefined && prefPart !== '' ? Number(prefPart) : 64;
    const scope = expanded.startsWith('fe80:')
      ? 'Link-Local (fe80::/10)'
      : expanded.startsWith('fc') || expanded.startsWith('fd')
        ? 'Unique Local (fc00::/7)'
        : expanded === '0000:0000:0000:0000:0000:0000:0000:0001'
          ? 'Loopback (::1)'
          : expanded.startsWith('ff')
            ? 'Multicast (ff00::/8)'
            : expanded.startsWith('2001:0db8:')
              ? 'Documentation (2001:db8::/32)'
              : 'Global Unicast';
    return { expanded, compressed, prefix, scope };
  }, [ipv6Input]);

  const ipConvInfo = useMemo(() => {
    const n = ipv4ToInt(ipConvInput);
    if (n === null) return null;
    const hex = n.toString(16).padStart(8, '0').toUpperCase();
    const bin = n.toString(2).padStart(32, '0');
    return {
      dotted: intToIpv4(n),
      decimal: String(n),
      hex: `0x${hex}`,
      binaryDotted: bin.match(/.{8}/g)?.join('.') ?? bin,
      binaryRaw: bin,
      ipv6Mapped: `::ffff:${intToIpv4(n)}`,
      ipv6Hex: `::ffff:${hex.slice(0, 4).toLowerCase()}:${hex.slice(4).toLowerCase()}`,
    };
  }, [ipConvInput]);

  const chmodInfo = useMemo(() => {
    const toSym = (n: number, specialChar?: string, hasSpecial?: boolean) => {
      const r = n & 4 ? 'r' : '-';
      const w = n & 2 ? 'w' : '-';
      let x = n & 1 ? 'x' : '-';
      if (hasSpecial && specialChar) {
        x = n & 1 ? specialChar : specialChar.toUpperCase();
      }
      return `${r}${w}${x}`;
    };
    const octal3 = `${perms[0]}${perms[1]}${perms[2]}`;
    const octal4 = `${specialBits}${octal3}`;
    const sym =
      toSym(perms[0], 's', Boolean(specialBits & 4)) +
      toSym(perms[1], 's', Boolean(specialBits & 2)) +
      toSym(perms[2], 't', Boolean(specialBits & 1));
    const umaskFile = `${6 - (perms[0] & 6)}${6 - (perms[1] & 6)}${6 - (perms[2] & 6)}`;
    const umaskDir = `${7 - perms[0]}${7 - perms[1]}${7 - perms[2]}`;
    return {
      octal: specialBits > 0 ? octal4 : octal3,
      octal4,
      symbolic: sym,
      command: `chmod ${specialBits > 0 ? octal4 : octal3} filename`,
      umaskDir: `0${umaskDir}`,
      umaskFile: `0${umaskFile}`,
    };
  }, [perms, specialBits]);

  const sendHttpRequest = async () => {
    setHttpLoading(true);
    setHttpResp(null);
    const start = performance.now();
    try {
      const hdrs: Record<string, string> = {};
      for (const h of reqHeaders) {
        if (h.key.trim()) hdrs[h.key.trim()] = h.value;
      }
      const init: RequestInit = { method: reqMethod, headers: hdrs };
      if (reqMethod !== 'GET' && reqMethod !== 'HEAD' && reqBody.trim()) {
        init.body = reqBody;
      }
      const res = await fetch(reqUrl.trim(), init);
      const text = await res.text();
      const respHeaders = Array.from(res.headers.entries())
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');
      let formatted = text;
      try {
        formatted = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // non-JSON body
      }
      setHttpResp({
        status: res.status,
        statusText: res.statusText,
        durationMs: Math.round(performance.now() - start),
        headers: respHeaders,
        body: formatted,
      });
    } catch (err) {
      setHttpResp({
        status: 0,
        statusText: 'Network / CORS Error',
        durationMs: Math.round(performance.now() - start),
        headers: '',
        body: '',
        error: err instanceof Error ? err.message : 'Request failed (check CORS or URL)',
      });
    } finally {
      setHttpLoading(false);
    }
  };

  const togglePermBit = (groupIdx: 0 | 1 | 2, bit: number) => {
    setPerms((prev) => {
      const next: [number, number, number] = [...prev];
      next[groupIdx] = next[groupIdx] ^ bit;
      return next;
    });
  };

  const copyPayload = useMemo(() => {
    if (mode === 'url-parser' || mode === 'query-parser') {
      return parsedUrl.ok
        ? JSON.stringify(Object.fromEntries(parsedUrl.entries), null, 2)
        : '';
    }
    if (mode === 'query-builder' || mode === 'utm-builder') return builtQueryUrl;
    if (mode === 'http-client') return httpResp?.body ?? '';
    if (
      mode === 'curl-converter' ||
      mode === 'curl-gen' ||
      mode === 'fetch-gen' ||
      mode === 'axios-gen' ||
      mode === 'httpie-gen'
    ) {
      return generatedReqSnippet;
    }
    if (mode === 'subnet' && subnetInfo) {
      return JSON.stringify(subnetInfo, null, 2);
    }
    if (mode === 'cidr-split' && subnetInfo) {
      return subnetInfo.splits.map((s) => `${s.cidr} (${s.range})`).join('\n');
    }
    if (mode === 'ip-range' && ipRangeCidrs) return ipRangeCidrs.join('\n');
    if (mode === 'ipv6' && ipv6Info) {
      return `Compressed: ${ipv6Info.compressed}\nExpanded: ${ipv6Info.expanded}`;
    }
    if (mode === 'ip-converter' && ipConvInfo) {
      return JSON.stringify(ipConvInfo, null, 2);
    }
    if (mode === 'chmod') return chmodInfo.command;
    return '';
  }, [
    builtQueryUrl,
    chmodInfo.command,
    generatedReqSnippet,
    httpResp?.body,
    ipConvInfo,
    ipRangeCidrs,
    ipv6Info,
    mode,
    parsedUrl,
    subnetInfo,
  ]);

  /* ---------- Render by mode ---------- */
  const isReqBuilder =
    mode === 'http-client' ||
    mode === 'curl-gen' ||
    mode === 'fetch-gen' ||
    mode === 'axios-gen' ||
    mode === 'httpie-gen';

  return (
    <ToolWorkspace
      tool={tool}
      outputValue={copyPayload}
      downloadFilename={`${tool.slug}.txt`}
      inputTitle={t('ตั้งค่า / ข้อมูลนำเข้า', 'Configuration / Input')}
      outputTitle={t('ผลลัพธ์', 'Output')}
      leftPane={
        <div className="space-y-4">
          {(mode === 'url-parser' || mode === 'query-parser') && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                {t('วาง URL ที่ต้องการแยกวิเคราะห์', 'Paste URL to parse')}
              </label>
              <textarea
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--cat)]"
              />
            </div>
          )}

          {mode === 'query-builder' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                  {t('URL หลัก (Base URL)', 'Base URL')}
                </label>
                <input
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--cat)]"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--muted)]">
                    {t('พารามิเตอร์ (Query Parameters)', 'Query Parameters')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setParams((p) => [...p, { key: '', value: '' }])}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--cat)] px-2.5 py-1 text-xs font-semibold text-[var(--cat-ink)]"
                  >
                    <Plus className="h-3.5 w-3.5" /> {t('เพิ่ม', 'Add')}
                  </button>
                </div>
                {params.map((p, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      value={p.key}
                      placeholder="key"
                      onChange={(e) =>
                        setParams((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, key: e.target.value } : item))
                        )
                      }
                      className="w-2/5 rounded-lg border border-[var(--border)] bg-[var(--field)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                    />
                    <input
                      value={p.value}
                      placeholder="value"
                      onChange={(e) =>
                        setParams((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                        )
                      }
                      className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--field)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                    />
                    <button
                      type="button"
                      onClick={() => setParams((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-lg border border-[var(--border)] px-2 text-[var(--muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode === 'utm-builder' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                  Website URL
                </label>
                <input
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
                />
              </div>
              {(
                [
                  ['source', 'utm_source *', 'google, facebook, newsletter'],
                  ['medium', 'utm_medium *', 'cpc, social, email'],
                  ['campaign', 'utm_campaign *', 'spring_sale, launch'],
                  ['term', 'utm_term', 'optional keyword'],
                  ['content', 'utm_content', 'banner_a, hero_cta'],
                ] as const
              ).map(([field, label, ph]) => (
                <div key={field}>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                    {label}
                  </label>
                  <input
                    value={utm[field]}
                    placeholder={ph}
                    onChange={(e) => setUtm((prev) => ({ ...prev, [field]: e.target.value }))}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--field)] px-3 py-1.5 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
              ))}
            </div>
          )}

          {mode === 'curl-converter' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(['fetch', 'axios', 'python', 'go', 'php', 'httpie'] as const).map((tgt) => (
                  <button
                    key={tgt}
                    type="button"
                    onClick={() => setCurlTarget(tgt)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase ${
                      curlTarget === tgt
                        ? 'bg-[var(--cat)] text-[var(--cat-ink)]'
                        : 'border border-[var(--border)] bg-[var(--field)] text-[var(--ink)]'
                    }`}
                  >
                    {tgt}
                  </button>
                ))}
              </div>
              <textarea
                value={curlInput}
                onChange={(e) => setCurlInput(e.target.value)}
                rows={8}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--cat)]"
              />
            </div>
          )}

          {isReqBuilder && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <select
                  value={reqMethod}
                  onChange={(e) => setReqMethod(e.target.value)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-xs font-bold text-[var(--ink)]"
                >
                  {['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <input
                  value={reqUrl}
                  onChange={(e) => setReqUrl(e.target.value)}
                  placeholder="https://api.example.com/v1/..."
                  className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-xs text-[var(--ink)]"
                />
                {mode === 'http-client' && (
                  <button
                    type="button"
                    onClick={sendHttpRequest}
                    disabled={httpLoading}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cat)] px-4 py-2 text-xs font-bold text-[var(--cat-ink)] disabled:opacity-60"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {httpLoading ? t('กำลังส่ง...', 'Sending...') : t('ส่งคำขอ', 'Send')}
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--muted)]">Headers</span>
                  <button
                    type="button"
                    onClick={() => setReqHeaders((h) => [...h, { key: '', value: '' }])}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--field)] px-2 py-1 text-xs text-[var(--ink)]"
                  >
                    <Plus className="h-3 w-3" /> Header
                  </button>
                </div>
                {reqHeaders.map((h, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      value={h.key}
                      placeholder="Header-Name"
                      onChange={(e) =>
                        setReqHeaders((prev) =>
                          prev.map((x, idx) => (idx === i ? { ...x, key: e.target.value } : x))
                        )
                      }
                      className="w-2/5 rounded-lg border border-[var(--border)] bg-[var(--field)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                    />
                    <input
                      value={h.value}
                      placeholder="Value"
                      onChange={(e) =>
                        setReqHeaders((prev) =>
                          prev.map((x, idx) => (idx === i ? { ...x, value: e.target.value } : x))
                        )
                      }
                      className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--field)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                    />
                    <button
                      type="button"
                      onClick={() => setReqHeaders((prev) => prev.filter((_, idx) => idx !== i))}
                      className="rounded-lg border border-[var(--border)] px-2 text-[var(--muted)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {reqMethod !== 'GET' && reqMethod !== 'HEAD' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                    Request Body
                  </label>
                  <textarea
                    value={reqBody}
                    onChange={(e) => setReqBody(e.target.value)}
                    rows={5}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
              )}
            </div>
          )}

          {(mode === 'subnet' || mode === 'cidr-split') && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                  IPv4 CIDR (e.g. 192.168.10.0/24)
                </label>
                <input
                  value={cidrInput}
                  onChange={(e) => setCidrInput(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
              {mode === 'cidr-split' && subnetInfo && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                    {t('แบ่งเป็น Subnet ย่อยระดับ Prefix:', 'Split into child prefix:')} /{splitPrefix}
                  </label>
                  <input
                    type="range"
                    min={Math.min(32, subnetInfo.prefix + 1)}
                    max={32}
                    value={Math.max(splitPrefix, Math.min(32, subnetInfo.prefix + 1))}
                    onChange={(e) => setSplitPrefix(Number(e.target.value))}
                    className="w-full accent-[var(--cat)]"
                  />
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {['10.0.0.0/8', '172.16.0.0/16', '192.168.1.0/24', '192.168.1.128/26'].map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setCidrInput(ex)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--field)] px-2.5 py-1 font-mono text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'ip-range' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                  {t('IP เริ่มต้น', 'Start IPv4')}
                </label>
                <input
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                  {t('IP สิ้นสุด', 'End IPv4')}
                </label>
                <input
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
                />
              </div>
            </div>
          )}

          {mode === 'ipv6' && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                IPv6 Address / Prefix
              </label>
              <input
                value={ipv6Input}
                onChange={(e) => setIpv6Input(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
              />
            </div>
          )}

          {mode === 'ip-converter' && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                IPv4 Address
              </label>
              <input
                value={ipConvInput}
                onChange={(e) => setIpConvInput(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-sm text-[var(--ink)]"
              />
            </div>
          )}

          {mode === 'chmod' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {([
                  [0, t('เจ้าของ (Owner)', 'Owner')],
                  [1, t('กลุ่ม (Group)', 'Group')],
                  [2, t('ผู้อื่น (Public)', 'Other')],
                ] as const).map(([gIdx, label]) => (
                  <div
                    key={gIdx}
                    className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-3"
                  >
                    <p className="mb-2 text-xs font-bold text-[var(--ink)]">{label}</p>
                    {([
                      [4, t('อ่าน · Read (4)', 'Read (4)')],
                      [2, t('เขียน · Write (2)', 'Write (2)')],
                      [1, t('รัน · Execute (1)', 'Execute (1)')],
                    ] as const).map(([bit, bLabel]) => (
                      <label key={bit} className="mb-1.5 flex items-center gap-2 text-xs text-[var(--ink)]">
                        <input
                          type="checkbox"
                          checked={Boolean(perms[gIdx] & bit)}
                          onChange={() => togglePermBit(gIdx, bit)}
                          className="accent-[var(--cat)]"
                        />
                        {bLabel}
                      </label>
                    ))}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: t('755 (รันได้ / โฟลเดอร์)', '755 (Executable / Dir)'), p: [7, 5, 5] as [number, number, number] },
                  { label: t('644 (ไฟล์ทั่วไป)', '644 (Standard File)'), p: [6, 4, 4] as [number, number, number] },
                  { label: t('600 (คีย์ส่วนตัว)', '600 (Private Key)'), p: [6, 0, 0] as [number, number, number] },
                  { label: t('777 (สิทธิ์เต็ม)', '777 (Full)'), p: [7, 7, 7] as [number, number, number] },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setPerms(preset.p);
                      setSpecialBits(0);
                    }}
                    className="rounded-lg border border-[var(--border)] bg-[var(--field)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:border-[var(--cat)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-[var(--muted)]">
                {([
                  [4, 'setuid (4)'],
                  [2, 'setgid (2)'],
                  [1, 'sticky bit (1)'],
                ] as const).map(([bit, lbl]) => (
                  <label key={bit} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(specialBits & bit)}
                      onChange={() => setSpecialBits((prev) => prev ^ bit)}
                      className="accent-[var(--cat)]"
                    />
                    {lbl}
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      }
      rightPane={
        <div className="space-y-3">
          {(mode === 'url-parser' || mode === 'query-parser') &&
            (parsedUrl.ok ? (
              <div className="space-y-3">
                {mode === 'url-parser' && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {[
                      ['Protocol', parsedUrl.protocol],
                      ['Origin', parsedUrl.origin],
                      ['Hostname', parsedUrl.hostname],
                      ['Port', parsedUrl.port],
                      ['Pathname', parsedUrl.pathname],
                      ['Hash / Fragment', parsedUrl.hash || '(none)'],
                    ].map(([k, v]) => (
                      <div
                        key={k}
                        className="rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2"
                      >
                        <p className="text-[11px] font-semibold text-[var(--muted)]">{k}</p>
                        <p className="truncate font-mono text-xs text-[var(--ink)]">{v}</p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-3">
                  <p className="mb-2 text-xs font-semibold text-[var(--muted)]">
                    Query Parameters ({parsedUrl.entries.length})
                  </p>
                  {parsedUrl.entries.length === 0 ? (
                    <p className="text-xs text-[var(--muted)]">No query parameters</p>
                  ) : (
                    <div className="space-y-1.5">
                      {parsedUrl.entries.map(([k, v], i) => (
                        <div
                          key={`${k}-${i}`}
                          className="flex items-center justify-between rounded-lg bg-[var(--surface)] px-2.5 py-1.5 font-mono text-xs"
                        >
                          <span className="font-semibold text-[var(--cat)]">{k}</span>
                          <span className="text-[var(--ink)]">{v}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-rose-400">
                {t('URL ไม่ถูกต้อง กรุณาใส่ http:// หรือ https://', 'Invalid URL — include http:// or https://')}
              </p>
            ))}

          {(mode === 'query-builder' || mode === 'utm-builder') && (
            <pre className="whitespace-pre-wrap break-all rounded-xl border border-[var(--border)] bg-[var(--field)] p-4 font-mono text-xs text-[var(--ink)]">
              {builtQueryUrl}
            </pre>
          )}

          {(mode === 'curl-converter' ||
            mode === 'curl-gen' ||
            mode === 'fetch-gen' ||
            mode === 'axios-gen' ||
            mode === 'httpie-gen') && (
            <pre className="max-h-[420px] overflow-auto rounded-xl border border-[var(--border)] bg-[var(--field)] p-4 font-mono text-xs text-[var(--ink)]">
              {generatedReqSnippet}
            </pre>
          )}

          {mode === 'http-client' && (
            <div className="space-y-3">
              {!httpResp ? (
                <p className="rounded-xl border border-dashed border-[var(--border)] p-6 text-center text-xs text-[var(--muted)]">
                  {t(
                    'กด "ส่งคำขอ" เพื่อทดสอบเรียก API จากเบราว์เซอร์ (ปลายทางต้องอนุญาต CORS)',
                    'Click Send to execute a live browser fetch() request (target must allow CORS).'
                  )}
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-lg px-2.5 py-1 font-mono font-bold ${
                        httpResp.status >= 200 && httpResp.status < 300
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-rose-500/20 text-rose-400'
                      }`}
                    >
                      {httpResp.status || 'ERR'} {httpResp.statusText}
                    </span>
                    <span className="rounded-lg bg-[var(--field)] px-2.5 py-1 font-mono text-[var(--muted)]">
                      {httpResp.durationMs} ms
                    </span>
                  </div>
                  {httpResp.error && (
                    <p className="text-xs text-rose-400">{httpResp.error}</p>
                  )}
                  {httpResp.headers && (
                    <details className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-2.5 text-xs">
                      <summary className="cursor-pointer font-semibold text-[var(--muted)]">
                        Response Headers
                      </summary>
                      <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] text-[var(--ink)]">
                        {httpResp.headers}
                      </pre>
                    </details>
                  )}
                  <pre className="max-h-[340px] overflow-auto rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)]">
                    {httpResp.body || '(empty response body)'}
                  </pre>
                </>
              )}
            </div>
          )}

          {mode === 'subnet' &&
            (subnetInfo ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  [t('ที่อยู่เครือข่าย (Network)', 'Network Address'), `${subnetInfo.network}/${subnetInfo.prefix}`],
                  [t('ที่อยู่ Broadcast', 'Broadcast Address'), subnetInfo.broadcast],
                  [t('ซับเน็ตมาสก์ (Subnet Mask)', 'Subnet Mask'), subnetInfo.mask],
                  [t('ไวลด์การ์ดมาสก์ (Wildcard)', 'Wildcard Mask'), subnetInfo.wildcard],
                  [t('โฮสต์แรกที่ใช้ได้', 'First Usable Host'), subnetInfo.firstHost],
                  [t('โฮสต์สุดท้ายที่ใช้ได้', 'Last Usable Host'), subnetInfo.lastHost],
                  [t('จำนวน IP ทั้งหมด', 'Total Addresses'), subnetInfo.totalIps.toLocaleString()],
                  [t('จำนวนโฮสต์ที่ใช้ได้', 'Usable Hosts'), subnetInfo.usableHosts.toLocaleString()],
                  [t('มาสก์ฐานสอง (Binary)', 'Binary Mask'), subnetInfo.binaryMask],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2"
                  >
                    <p className="text-[11px] font-semibold text-[var(--muted)]">{k}</p>
                    <p className="font-mono text-xs font-semibold text-[var(--ink)]">{v}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-rose-400">{t('รูปแบบ IPv4 CIDR ไม่ถูกต้อง', 'Invalid IPv4 CIDR notation.')}</p>
            ))}

          {mode === 'cidr-split' &&
            (subnetInfo ? (
              <div className="max-h-[380px] space-y-1.5 overflow-auto">
                {subnetInfo.splits.map((s) => (
                  <div
                    key={s.cidr}
                    className="flex flex-wrap items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-xs"
                  >
                    <span className="font-bold text-[var(--cat)]">{s.cidr}</span>
                    <span className="text-[var(--ink)]">{s.range}</span>
                    <span className="text-[var(--muted)]">{s.hosts} {t('โฮสต์', 'hosts')}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-rose-400">{t('ค่า CIDR ไม่ถูกต้อง', 'Invalid CIDR input.')}</p>
            ))}

          {mode === 'ip-range' &&
            (ipRangeCidrs ? (
              <div className="space-y-1.5">
                <p className="text-xs text-[var(--muted)]">
                  {t(`ได้ทั้งหมด ${ipRangeCidrs.length} บล็อก CIDR`, `${ipRangeCidrs.length} CIDR blocks`)}
                </p>
                {ipRangeCidrs.map((c) => (
                  <div
                    key={c}
                    className="rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2 font-mono text-sm font-semibold text-[var(--ink)]"
                  >
                    {c}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-rose-400">{t('ช่วง IPv4 ไม่ถูกต้อง (IP เริ่มต้นต้องน้อยกว่าหรือเท่ากับ IP สิ้นสุด)', 'Invalid IPv4 range (start must be <= end).')}</p>
            ))}

          {mode === 'ipv6' &&
            (ipv6Info ? (
              <div className="space-y-2">
                {[
                  [t('รูปแบบย่อ (Compressed)', 'Compressed'), `${ipv6Info.compressed}/${ipv6Info.prefix}`],
                  [t('รูปแบบเต็ม 128-bit (Expanded)', 'Expanded (Full 128-bit)'), ipv6Info.expanded],
                  [t('ขอบเขตแอดเดรส (Scope)', 'Address Scope'), ipv6Info.scope],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-3"
                  >
                    <p className="text-[11px] font-semibold text-[var(--muted)]">{k}</p>
                    <p className="break-all font-mono text-xs font-semibold text-[var(--ink)]">{v}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-rose-400">{t('รูปแบบ IPv6 ไม่ถูกต้อง', 'Invalid IPv6 address.')}</p>
            ))}

          {mode === 'ip-converter' &&
            (ipConvInfo ? (
              <div className="space-y-2">
                {[
                  [t('IPv4 ปกติ', 'Dotted IPv4'), ipConvInfo.dotted],
                  [t('จำนวนเต็ม 32-bit', '32-bit Integer'), ipConvInfo.decimal],
                  [t('เลขฐานสิบหก (Hex)', 'Hexadecimal'), ipConvInfo.hex],
                  [t('เลขฐานสอง (Binary)', 'Binary (Octets)'), ipConvInfo.binaryDotted],
                  [t('IPv4-Mapped IPv6', 'IPv4-Mapped IPv6'), ipConvInfo.ipv6Mapped],
                  [t('IPv6 รูปแบบ Hex', 'IPv6 Hex Form'), ipConvInfo.ipv6Hex],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2"
                  >
                    <p className="text-[11px] font-semibold text-[var(--muted)]">{k}</p>
                    <p className="font-mono text-xs font-semibold text-[var(--ink)]">{v}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-rose-400">{t('รูปแบบ IPv4 ไม่ถูกต้อง', 'Invalid IPv4 address.')}</p>
            ))}

          {mode === 'chmod' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--field)] p-4 text-center">
                  <p className="text-xs text-[var(--muted)]">{t('เลขฐานแปด (Octal)', 'Octal')}</p>
                  <p className="mt-1 font-mono text-3xl font-bold text-[var(--cat)]">
                    {chmodInfo.octal}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--field)] p-4 text-center">
                  <p className="text-xs text-[var(--muted)]">{t('สัญลักษณ์ (Symbolic)', 'Symbolic')}</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[var(--ink)]">
                    -{chmodInfo.symbolic}
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--field)] p-3 font-mono text-xs text-[var(--ink)]">
                $ {chmodInfo.command}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2">
                  <p className="text-[var(--muted)]">{t('umask โฟลเดอร์', 'Directory umask')}</p>
                  <p className="font-mono font-semibold text-[var(--ink)]">{chmodInfo.umaskDir}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2">
                  <p className="text-[var(--muted)]">{t('umask ไฟล์', 'File umask')}</p>
                  <p className="font-mono font-semibold text-[var(--ink)]">{chmodInfo.umaskFile}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
