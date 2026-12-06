import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Zero-Dependency Upstream Update Checker (Node 18+)
 * ไม่ต้องพึ่งไลบรารีภายนอกอย่าง cheerio ใช้ fetch + Regex ของ Node.js โดยตรง
 * รองรับการตรวจสอบครบทั้ง 13 หมวดของ https://jellykit.site/ หรือระบุเฉพาะหมวดด้วย --hub=data
 */

const UPSTREAM_HUBS = [
  { id: 'images', labelTh: 'รูปภาพ (Images)', label: 'Images Hub', url: 'https://jellykit.site/images/' },
  { id: 'pdf', labelTh: 'เอกสาร PDF', label: 'PDF Hub', url: 'https://jellykit.site/pdf/' },
  { id: 'data', labelTh: 'ข้อมูล (Data)', label: 'Data Hub', url: 'https://jellykit.site/data/' },
  { id: 'developer', labelTh: 'นักพัฒนา (Developer)', label: 'Developer Hub', url: 'https://jellykit.site/developer/' },
  { id: 'text', labelTh: 'ข้อความ (Text)', label: 'Text Hub', url: 'https://jellykit.site/text/' },
  { id: 'design', labelTh: 'ดีไซน์ (Design)', label: 'Design Hub', url: 'https://jellykit.site/design/' },
  { id: 'career', labelTh: 'อาชีพ (Career)', label: 'Career Hub', url: 'https://jellykit.site/career/' },
  { id: 'files', labelTh: 'ไฟล์ (Files)', label: 'Files Hub', url: 'https://jellykit.site/files/' },
  { id: 'utilities', labelTh: 'ยูทิลิตี้ (Utilities)', label: 'Utilities Hub', url: 'https://jellykit.site/utilities/' },
  { id: 'business', labelTh: 'ธุรกิจ (Business)', label: 'Business Hub', url: 'https://jellykit.site/business/' },
  { id: 'social', labelTh: 'โซเชียล (Social)', label: 'Social Hub', url: 'https://jellykit.site/social/' },
  { id: 'security', labelTh: 'ความปลอดภัย (Security)', label: 'Security Hub', url: 'https://jellykit.site/security/' },
  { id: 'media', labelTh: 'สื่อและเสียง (Media)', label: 'Media Hub', url: 'https://jellykit.site/media/' },
];

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');
const DIFF_OUTPUT_PATH = path.join(ROOT_DIR, 'upstream-diff.json');

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  rarr: '→',
  harr: '↔',
  times: '×',
};

function decodeHtmlEntities(input) {
  return String(input || '').replace(
    /&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g,
    (full, entity) => {
      if (entity.startsWith('#x') || entity.startsWith('#X')) {
        const code = parseInt(entity.slice(2), 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : full;
      }
      if (entity.startsWith('#')) {
        const code = parseInt(entity.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : full;
      }
      return NAMED_ENTITIES[entity] ?? full;
    }
  );
}

function stripTags(html) {
  return decodeHtmlEntities(
    String(html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanText(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKey(value) {
  return cleanText(value)
    .toLowerCase()
    .replace(/⇄/g, '-to-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * แยกดึงรายการเครื่องมือจาก HTML ของ JellyKit ด้วย Regex ล้วน (Zero-Dependency)
 */
function parseUpstreamTools(html, hubUrl, hubId) {
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const scope = mainMatch ? mainMatch[1] : html;

  const tools = [];
  const seen = new Set();

  const addTool = ({ name, description = '', href = '', slug = '' }) => {
    const cleanName = cleanText(name);
    const cleanDesc = cleanText(description);
    if (!cleanName || cleanName.length < 2) return;

    const derivedSlug =
      slug ||
      (href
        ? href
            .replace(/^https?:\/\/[^/]+/i, '')
            .replace(
              /^\/?(?:tools|data|utilities|developer|text|security|images|pdf|design|career|files|business|social|media)\/?/i,
              ''
            )
            .replace(/\/+$/g, '')
            .split(/[?#]/)[0]
        : '') ||
      normalizeKey(cleanName);

    const dedupeKey = normalizeKey(derivedSlug || cleanName);
    if (!dedupeKey || seen.has(dedupeKey)) return;

    seen.add(dedupeKey);
    tools.push({
      hub: hubId,
      name: cleanName,
      slug: derivedSlug,
      description: cleanDesc,
      url: href ? new URL(href, hubUrl).toString() : hubUrl,
    });
  };

  // รูปแบบหลักบนหน้า JellyKit: <a ... href="/tools/<slug>/" ...>...</a>
  const anchorRegex =
    /<a\b[^>]*href=["']((?:https?:\/\/jellykit\.site)?\/tools\/([a-z0-9-]+)\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;

  while ((match = anchorRegex.exec(scope)) !== null) {
    const href = match[1].trim();
    const slug = match[2].trim();
    const innerHtml = match[3];

    if (!slug || ['all', 'featured', 'popular'].includes(slug)) continue;

    const headingMatch =
      innerHtml.match(/<(?:h2|h3|h4|strong)\b[^>]*>([\s\S]*?)<\/(?:h2|h3|h4|strong)>/i) ||
      innerHtml.match(
        /<(?:div|span)\b[^>]*class=["'][^"']*(?:title|name)[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|span)>/i
      );
    const descMatch =
      innerHtml.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i) ||
      innerHtml.match(
        /<(?:div|span)\b[^>]*class=["'][^"']*(?:desc|summary)[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|span)>/i
      );

    const heading = headingMatch ? stripTags(headingMatch[1]) : '';
    const description = descMatch ? stripTags(descMatch[1]) : '';

    if (heading) {
      addTool({ name: heading, description, href, slug });
    }
  }

  // Fallback กรณีหน้าเว็บใช้ลิงก์ /<hub>/<slug> หรือ JSON payload
  if (tools.length === 0) {
    const hubLinkRegex = new RegExp(
      `<a\\b[^>]*href=["']((?:https?:\\/\\/jellykit\\.site)?\\/${hubId}\\/([a-z0-9-]+)\\/?)["'][^>]*>([\\s\\S]*?)<\\/a>`,
      'gi'
    );
    while ((match = hubLinkRegex.exec(scope)) !== null) {
      const href = match[1].trim();
      const slug = match[2].trim();
      const text = stripTags(match[3]);
      if (slug && !['all', 'featured', 'popular'].includes(slug)) {
        addTool({ name: text || slug, href, slug });
      }
    }
  }

  return tools;
}

/**
 * อ่านรายการเครื่องมือที่มีอยู่ในโปรเจกต์ (รองรับทั้งไฟล์ tuple src/data/<hub>Tools.ts และ object style)
 */
async function readHubRegistryFile(hubId) {
  const filePath = path.join(DATA_DIR, `${hubId}Tools.ts`);
  let source;
  try {
    source = await fs.readFile(filePath, 'utf8');
  } catch {
    return [];
  }

  const tools = [];
  // จับคู่ tuple 7 สตริงนำหน้าตามด้วย array tags `[`
  const str = "'((?:\\\\.|[^'\\\\])*)'";
  const tupleRegex = new RegExp(
    `\\[\\r?\\n?\\s*${str}\\s*,\\r?\\n?\\s*${str}\\s*,\\r?\\n?\\s*${str}\\s*,\\r?\\n?\\s*${str}\\s*,\\r?\\n?\\s*${str}\\s*,\\r?\\n?\\s*${str}\\s*,\\r?\\n?\\s*${str}\\s*,\\r?\\n?\\s*\\[`,
    'g'
  );
  let match;
  while ((match = tupleRegex.exec(source)) !== null) {
    const [, slug, name, englishName, description, englishDescription] = match;
    tools.push({
      id: `${hubId}:${slug}`,
      slug: cleanText(slug),
      hub: hubId,
      name: cleanText(name),
      englishName: cleanText(englishName),
      description: cleanText(description),
      englishDescription: cleanText(englishDescription),
    });
  }

  // Fallback: รองรับ object literal { slug: '...', name: '...' }
  if (tools.length === 0) {
    const objectRegex = /\{[\s\S]*?slug:\s*['"`]([^'"`]+)['"`][\s\S]*?\}/g;
    while ((match = objectRegex.exec(source)) !== null) {
      const block = match[0];
      const slug = match[1].trim();
      const nameMatch = block.match(/name:\s*['"`]([^'"`]+)['"`]/);
      const engMatch = block.match(/englishName:\s*['"`]([^'"`]+)['"`]/);
      tools.push({
        id: `${hubId}:${slug}`,
        slug,
        hub: hubId,
        name: nameMatch ? cleanText(nameMatch[1]) : slug,
        englishName: engMatch ? cleanText(engMatch[1]) : slug,
        description: '',
        englishDescription: '',
      });
    }
  }

  return tools;
}

async function readLocalRegistry(hubs) {
  const lists = await Promise.all(hubs.map((h) => readHubRegistryFile(h.id)));
  return lists.flat();
}

function isSameTool(upstreamTool, localTool) {
  const uSlug = normalizeKey(upstreamTool.slug);
  const uName = normalizeKey(upstreamTool.name);
  const lSlug = normalizeKey(localTool.slug || localTool.id);
  const lEng = normalizeKey(localTool.englishName);

  if (uSlug && lSlug && uSlug === lSlug) return true;
  if (uName && lEng && uName === lEng) return true;
  return false;
}

async function checkHub(hub, localToolsForHub) {
  const response = await fetch(hub.url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!response.ok) {
    throw new Error(
      `ดึงข้อมูลจาก ${hub.url} ไม่สำเร็จ (HTTP ${response.status} ${response.statusText})`
    );
  }

  const html = await response.text();
  const upstreamTools = parseUpstreamTools(html, hub.url, hub.id);

  const newTools = upstreamTools.filter(
    (up) => !localToolsForHub.some((local) => isSameTool(up, local))
  );
  const removedTools = localToolsForHub.filter(
    (local) => !upstreamTools.some((up) => isSameTool(up, local))
  );
  const matchedTools = localToolsForHub.filter((local) =>
    upstreamTools.some((up) => isSameTool(up, local))
  );

  return {
    hub: hub.id,
    label: hub.label,
    labelTh: hub.labelTh,
    sourceUrl: hub.url,
    summary: {
      upstreamTotal: upstreamTools.length,
      localTotal: localToolsForHub.length,
      matchedTotal: matchedTools.length,
      newTotal: newTools.length,
      removedTotal: removedTools.length,
    },
    newTools,
    removedTools,
    matchedTools: matchedTools.map((t) => ({
      slug: t.slug,
      name: t.name,
      englishName: t.englishName,
    })),
    upstreamTools,
  };
}

async function main() {
  const hubArg = process.argv.find((arg) => arg.startsWith('--hub='));
  const targetHubId = hubArg ? hubArg.slice('--hub='.length).trim().toLowerCase() : null;
  const hubsToCheck = targetHubId
    ? UPSTREAM_HUBS.filter((h) => h.id === targetHubId)
    : UPSTREAM_HUBS;

  if (hubsToCheck.length === 0) {
    console.error(`ไม่พบหมวดหมู่ "${targetHubId}" (หมวดที่รองรับ: ${UPSTREAM_HUBS.map((h) => h.id).join(', ')})`);
    process.exit(1);
  }

  console.log(
    `\nกำลังดึงข้อมูลแบบ Zero-Dependency จาก jellykit.site (${hubsToCheck.length} หมวด)...\n`
  );
  const allLocalTools = await readLocalRegistry(hubsToCheck);

  const results = await Promise.all(
    hubsToCheck.map((hub) => {
      const localForHub = allLocalTools.filter((t) => t.hub === hub.id);
      return checkHub(hub, localForHub);
    })
  );

  const hubReports = {};
  for (const r of results) {
    hubReports[r.hub] = r;
  }

  const allNew = results.flatMap((r) => r.newTools);
  const allRemoved = results.flatMap((r) => r.removedTools);
  const allUpstream = results.flatMap((r) => r.upstreamTools);
  const allMatched = results.flatMap((r) => r.matchedTools);

  console.log('========================================================================');
  console.log('[TOTAL] สรุปผลการตรวจสอบอัปเดตต้นทาง JellyKit (Zero-Dependency)');
  console.log('========================================================================');
  for (const hub of hubsToCheck) {
    const s = hubReports[hub.id].summary;
    const status =
      s.localTotal === 0
        ? 'เฟสถัดไป (NEXT)'
        : s.newTotal === 0
          ? 'ครบ 100% (DONE)'
          : 'ยังไม่ครบ (PARTIAL)';
    console.log(
      `  ${hub.label.padEnd(15)} | ต้นทาง: ${String(s.upstreamTotal).padStart(3)} | ของเรา: ${String(s.localTotal).padStart(3)} | ตรงกัน: ${String(s.matchedTotal).padStart(3)} | ใหม่: ${String(s.newTotal).padStart(3)} | ${status}`
    );
  }
  console.log('------------------------------------------------------------------------');
  console.log(
    `  รวมทั้งหมด       | ต้นทาง: ${String(allUpstream.length).padStart(3)} | ของเรา: ${String(allLocalTools.length).padStart(3)} | ตรงกัน: ${String(allMatched.length).padStart(3)} | ใหม่: ${String(allNew.length).padStart(3)} | ถูกลบ: ${allRemoved.length}`
  );

  // แสดงรายการ [NEW] เฉพาะหมวดที่เปิดใช้งานแล้ว หรือเมื่อตรวจหมวดเดียวด้วย --hub=
  const activeNew = results
    .filter((r) => targetHubId || r.summary.localTotal > 0)
    .flatMap((r) => r.newTools);

  if (activeNew.length > 0) {
    console.log(`\n[NEW] พบเครื่องมือใหม่ ${activeNew.length} รายการ:`);
    activeNew.forEach((tool, idx) => {
      console.log(`  ${idx + 1}. [${tool.hub}] ${tool.slug} -> ${tool.name}`);
    });
  } else {
    console.log('\n[NEW] หมวดที่เปิดใช้งานแล้วตรงกับต้นทางครบ 100% ยังไม่มีเครื่องมือใหม่เพิ่มเติม');
  }

  if (allRemoved.length > 0) {
    console.log(`\n[REMOVED] เครื่องมือที่ต้นทางเอาออกแล้ว ${allRemoved.length} รายการ:`);
    allRemoved.forEach((tool, idx) => {
      console.log(`  ${idx + 1}. [${tool.hub}] ${tool.slug} (${tool.name})`);
    });
  }

  const report = {
    checkedAt: new Date().toISOString(),
    sourceUrl: targetHubId
      ? hubsToCheck[0].url
      : 'https://jellykit.site/ (all 13 hubs)',
    mode: 'zero-dependency',
    summary: {
      upstreamTotal: allUpstream.length,
      localTotal: allLocalTools.length,
      matchedTotal: allMatched.length,
      newTotal: allNew.length,
      removedTotal: allRemoved.length,
    },
    hubs: hubReports,
    newTools: allNew,
    removedTools: allRemoved,
  };

  await fs.writeFile(
    DIFF_OUTPUT_PATH,
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8'
  );

  console.log(`\nบันทึกรายงานผลต่างไว้ที่: ${DIFF_OUTPUT_PATH}\n`);
}

main().catch((error) => {
  console.error('\n[ERROR] เกิดข้อผิดพลาดในการตรวจสอบอัปเดต:', error.message);
  process.exitCode = 1;
});
