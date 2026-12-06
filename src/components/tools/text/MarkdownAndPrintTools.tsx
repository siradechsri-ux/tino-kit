'use client';

import { useMemo, useRef, useState } from 'react';
import { Printer, Upload } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type MarkdownPrintMode =
  | 'md-editor'
  | 'md-to-html'
  | 'html-to-md'
  | 'md-toc'
  | 'md-links'
  | 'md-format'
  | 'latex'
  | 'to-pdf'
  | 'pdf-to-text';

const SAMPLE_MD = `# Tino Kit Documentation

Welcome to **100% Client-Side** Markdown tools with *zero uploads*.

## Features
- Live sanitized preview
- [Visit Data Hub](/data)
- [Visit Utilities Hub](/utilities)

### Code Example
\`\`\`ts
export const hello = (name: string) => \`Hello, \${name}!\`;
\`\`\`

> Everything runs locally in your browser.`;

const SAMPLE_HTML = `<h1>Hello World</h1>
<p>This is <strong>bold</strong> and <em>italic</em> text with a <a href="https://example.com">link</a>.</p>
<ul><li>First item</li><li>Second item</li></ul>`;

const SAMPLE_LATEX = `\\section{Quadratic Formula}
The solutions of $ax^2 + bx + c = 0$ are given by:
$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

\\section{Euler's Identity}
$$e^{i\\pi} + 1 = 0$$`;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function markdownToSafeHtml(md: string): string {
  let html = escapeHtml(md);
  // Fenced code blocks
  html = html.replace(
    /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g,
    '<pre><code>$2</code></pre>'
  );
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');
  html = html.replace(/^\s*[-*] (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>[\s\S]*?<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`);
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  html = html.replace(/^(?!<[hupbl]|<\/[upbl])(.+)$/gm, '<p>$1</p>');
  return html;
}

function htmlToMarkdown(html: string): string {
  return html
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '# $1\n\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '## $1\n\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '### $1\n\n')
    .replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
    .replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function MarkdownAndPrintTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: MarkdownPrintMode;
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(
    mode === 'html-to-md'
      ? SAMPLE_HTML
      : mode === 'latex'
        ? SAMPLE_LATEX
        : SAMPLE_MD
  );
  const [extractedPdfText, setExtractedPdfText] = useState('');
  const [pdfFileName, setPdfFileName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const computed = useMemo(() => {
    if (mode === 'pdf-to-text') return { html: '', text: extractedPdfText };
    if (mode === 'md-to-html') {
      const h = markdownToSafeHtml(input);
      return { html: h, text: h };
    }
    if (mode === 'html-to-md') {
      return { html: '', text: htmlToMarkdown(input) };
    }
    if (mode === 'md-toc') {
      const toc = input
        .split('\n')
        .map((line) => line.match(/^(#{1,6})\s+(.+)$/))
        .filter((m): m is RegExpMatchArray => Boolean(m))
        .map((m) => {
          const depth = m[1].length - 1;
          const title = m[2].trim();
          const slug = title
            .toLowerCase()
            .replace(/[^a-z0-9ก-๙\s-]/g, '')
            .replace(/\s+/g, '-');
          return `${'  '.repeat(depth)}- [${title}](#${slug})`;
        })
        .join('\n');
      return { html: '', text: toc };
    }
    if (mode === 'md-links') {
      const matches = Array.from(input.matchAll(/(!?)\[([^\]]*)\]\(([^)]+)\)/g));
      const lines = matches.map(
        (m, i) => `${i + 1}. [${m[1] ? 'IMAGE' : 'LINK'}] ${m[2] || '(untitled)'} → ${m[3]}`
      );
      return { html: '', text: lines.join('\n') };
    }
    if (mode === 'md-format') {
      const formatted = input
        .replace(/^(#{1,6})([^\s#])/gm, '$1 $2')
        .replace(/^\s*[*+]\s+/gm, '- ')
        .replace(/[ \t]+$/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      return { html: '', text: formatted };
    }
    if (mode === 'latex') {
      const preview = input
        .replace(/\\section\{([^}]+)\}/g, '# $1')
        .replace(/\\subsection\{([^}]+)\}/g, '## $1')
        .replace(/\\textbf\{([^}]+)\}/g, '**$1**')
        .replace(/\\textit\{([^}]+)\}/g, '*$1*');
      return { html: markdownToSafeHtml(preview), text: input };
    }
    const html = tool.slug === 'html-to-pdf' ? input : markdownToSafeHtml(input);
    return { html, text: input };
  }, [mode, input, extractedPdfText, tool.slug]);

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const bytes = new Uint8Array(reader.result as ArrayBuffer);
      const raw = new TextDecoder('latin1').decode(bytes);
      // Extract literal text runs inside PDF BT ... ET blocks
      const segments: string[] = [];
      const matches = raw.matchAll(/\(([^()\\]{2,200})\)\s*Tj/g);
      for (const m of matches) segments.push(m[1]);
      setExtractedPdfText(
        segments.length > 0
          ? segments.join('\n')
          : t(
              'ไม่พบข้อความแบบ Plain Text ใน PDF นี้ (ไฟล์อาจเป็นภาพสแกนหรือบีบอัดด้วย FlateDecode)',
              'No uncompressed plain text strings found (this PDF may use compressed streams or scanned images).'
            )
      );
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return;
    const bodyHtml =
      tool.slug === 'text-to-pdf'
        ? `<pre style="white-space:pre-wrap;font-family:system-ui,sans-serif;line-height:1.6">${escapeHtml(input)}</pre>`
        : computed.html;
    win.document.write(`<!doctype html><html><head><title>${tool.englishName}</title><style>body{font-family:system-ui,-apple-system,sans-serif;max-width:760px;margin:40px auto;padding:0 24px;line-height:1.65;color:#111}pre{background:#f5f5f5;padding:12px;border-radius:8px;overflow:auto}code{font-family:monospace}blockquote{border-left:3px solid #999;padding-left:12px;color:#555}</style></head><body>${bodyHtml}</body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  const isPreviewMode =
    mode === 'md-editor' || mode === 'latex' || mode === 'to-pdf';

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        mode === 'pdf-to-text'
          ? t('อัปโหลดไฟล์ PDF', 'Upload PDF File')
          : t('ตัวแก้ไขเอกสาร', 'Document Source')
      }
      outputTitle={
        isPreviewMode
          ? t('พรีวิวเอกสารสด', 'Live Document Preview')
          : t('ผลลัพธ์', 'Output')
      }
      outputValue={computed.text}
      downloadFilename={
        mode === 'md-to-html'
          ? 'output.html'
          : mode === 'html-to-md' || mode === 'md-format' || mode === 'md-toc'
            ? 'output.md'
            : `${tool.slug}.txt`
      }
      outputActions={
        isPreviewMode ? (
          <button
            type="button"
            onClick={handlePrintPdf}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            {t('บันทึกเป็น PDF', 'Print / Save PDF')}
          </button>
        ) : undefined
      }
      leftPane={
        mode === 'pdf-to-text' ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6">
            <input ref={fileRef} type="file" accept="application/pdf,.pdf" onChange={handlePdfUpload} className="hidden" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="jk-card flex w-full max-w-md cursor-pointer flex-col items-center justify-center border-dashed p-10 text-center hover:border-[var(--cat)]"
            >
              <Upload className="mb-2 h-8 w-8 text-[var(--cat)]" />
              <div className="text-sm font-bold text-[var(--ink)]">
                {pdfFileName || t('เลือกไฟล์ PDF เพื่อดึงข้อความ', 'Choose a PDF File')}
              </div>
            </button>
          </div>
        ) : (
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 font-mono text-xs leading-relaxed text-[var(--ink)] focus:outline-none"
          />
        )
      }
      rightPane={
        isPreviewMode ? (
          <div
            className="prose prose-sm max-h-[540px] flex-1 overflow-auto p-5 text-sm leading-relaxed text-[var(--ink)] [&_a]:text-[var(--cat)] [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--cat)] [&_blockquote]:pl-3 [&_blockquote]:text-[var(--ink-3)] [&_code]:rounded [&_code]:bg-[var(--surface-2)] [&_code]:px-1 [&_code]:font-mono [&_code]:text-xs [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-extrabold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:font-bold [&_li]:ml-4 [&_li]:list-disc [&_p]:my-2 [&_pre]:my-3 [&_pre]:overflow-auto [&_pre]:rounded-xl [&_pre]:bg-[var(--paper-2)] [&_pre]:p-3"
            dangerouslySetInnerHTML={{ __html: computed.html }}
          />
        ) : (
          <pre className="h-full max-h-[540px] flex-1 overflow-auto whitespace-pre-wrap bg-[var(--paper-2)]/60 p-4 font-mono text-xs leading-relaxed text-[var(--ink)]">
            <code>{computed.text}</code>
          </pre>
        )
      }
    />
  );
}
