'use client';

import { useMemo, useState } from 'react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type TextStatsMode = 'analyze' | 'duplicates' | 'phrases';

const SAMPLE_TEXT = `The quick brown fox jumps over the lazy dog. The quick brown fox loves clean text tools.
This is a second paragraph with an accidental the the double word for testing.
All analysis happens locally in your browser with zero uploads!`;

export function TextStatsTools({
  tool,
  mode = 'analyze',
}: {
  tool: ToolItem;
  mode?: TextStatsMode;
}) {
  const { t } = useLanguage();
  const [input, setInput] = useState(SAMPLE_TEXT);
  const [wpm, setWpm] = useState(200);
  const [phraseSize, setPhraseSize] = useState(3);

  const stats = useMemo(() => {
    const trimmed = input.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const charsWithSpaces = input.length;
    const charsNoSpaces = input.replace(/\s/g, '').length;
    const utf8Bytes = new TextEncoder().encode(input).length;
    const lines = input ? input.split('\n') : [];
    const blankLines = lines.filter((l) => l.trim() === '').length;
    const longestLine = lines.reduce((m, l) => Math.max(m, l.length), 0);
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()) : [];
    const sentences = trimmed
      ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0)
      : [];

    const readMin = words.length / Math.max(50, wpm);
    const speakMin = words.length / 130;

    // Word frequency & consecutive duplicate words ("the the")
    const freq = new Map<string, number>();
    const normalizedWords = words
      .map((w) => w.toLowerCase().replace(/^[^a-z0-9ก-๙]+|[^a-z0-9ก-๙]+$/g, ''))
      .filter(Boolean);
    const consecutiveDoubles: string[] = [];
    normalizedWords.forEach((w, idx) => {
      freq.set(w, (freq.get(w) ?? 0) + 1);
      if (idx > 0 && normalizedWords[idx - 1] === w) {
        consecutiveDoubles.push(`"${w} ${w}"`);
      }
    });

    const topWords = Array.from(freq.entries())
      .filter(([, c]) => c > 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20);

    // Repeated N-gram phrases
    const phraseMap = new Map<string, number>();
    const n = Math.max(2, Math.min(6, phraseSize));
    for (let i = 0; i <= normalizedWords.length - n; i++) {
      const phrase = normalizedWords.slice(i, i + n).join(' ');
      phraseMap.set(phrase, (phraseMap.get(phrase) ?? 0) + 1);
    }
    const repeatedPhrases = Array.from(phraseMap.entries())
      .filter(([, c]) => c > 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20);

    return {
      words: words.length,
      charsWithSpaces,
      charsNoSpaces,
      utf8Bytes,
      lines: lines.length,
      blankLines,
      longestLine,
      paragraphs: paragraphs.length,
      sentences: sentences.length,
      avgWordsPerSentence:
        sentences.length > 0 ? (words.length / sentences.length).toFixed(1) : '0',
      readTime: `${Math.floor(readMin)}m ${Math.round((readMin % 1) * 60)}s`,
      speakTime: `${Math.floor(speakMin)}m ${Math.round((speakMin % 1) * 60)}s`,
      consecutiveDoubles,
      topWords,
      repeatedPhrases,
    };
  }, [input, wpm, phraseSize]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('วางข้อความเพื่อวิเคราะห์', 'Text Input')}
      outputTitle={t('รายงานสถิติข้อความ', 'Text Analysis Report')}
      outputValue={JSON.stringify(stats, null, 2)}
      downloadFilename={`${tool.slug}-report.json`}
      downloadMimeType="application/json;charset=utf-8"
      toolbar={
        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-2)]">
          <label className="flex items-center gap-2">
            <span>{t('ความเร็วในการอ่าน (WPM):', 'Reading Speed (WPM):')}</span>
            <input
              type="number"
              min={50}
              max={600}
              value={wpm}
              onChange={(e) => setWpm(Number(e.target.value) || 200)}
              className="jk-input w-20 rounded-lg px-2 py-1 font-mono text-xs"
            />
          </label>
          {mode === 'phrases' && (
            <label className="flex items-center gap-2">
              <span>{t('ความยาววลี (คำ):', 'Phrase Length (words):')}</span>
              <input
                type="number"
                min={2}
                max={6}
                value={phraseSize}
                onChange={(e) => setPhraseSize(Number(e.target.value) || 3)}
                className="jk-input w-16 rounded-lg px-2 py-1 font-mono text-xs"
              />
            </label>
          )}
        </div>
      }
      leftPane={
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="h-full min-h-[460px] w-full flex-1 resize-none bg-[var(--field)] p-4 text-sm leading-relaxed text-[var(--ink)] focus:outline-none"
        />
      }
      rightPane={
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {[
              { label: t('จำนวนคำ', 'Words'), value: stats.words.toLocaleString() },
              { label: t('ตัวอักษร (รวมช่องว่าง)', 'Characters'), value: stats.charsWithSpaces.toLocaleString() },
              { label: t('ตัวอักษร (ไม่รวมช่องว่าง)', 'No Spaces'), value: stats.charsNoSpaces.toLocaleString() },
              { label: t('ขนาด UTF-8', 'UTF-8 Bytes'), value: `${stats.utf8Bytes.toLocaleString()} B` },
              { label: t('บรรทัด (ว่าง)', 'Lines (Blank)'), value: `${stats.lines} (${stats.blankLines})` },
              { label: t('ย่อหน้า / ประโยค', 'Paras / Sentences'), value: `${stats.paragraphs} / ${stats.sentences}` },
              { label: t('เวลาอ่านโดยประมาณ', 'Reading Time'), value: stats.readTime },
              { label: t('เวลาพูดโดยประมาณ', 'Speaking Time'), value: stats.speakTime },
              { label: t('คำเฉลี่ย/ประโยค', 'Avg Words/Sent'), value: stats.avgWordsPerSentence },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3">
                <div className="text-[10px] text-[var(--ink-3)]">{item.label}</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[var(--ink)]">{item.value}</div>
              </div>
            ))}
          </div>

          {stats.consecutiveDoubles.length > 0 && (
            <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning)]/10 p-3 text-xs text-[var(--warning)]">
              <strong>{t('พบคำซ้ำติดกัน:', 'Accidental Doubles Found:')}</strong>{' '}
              <span className="font-mono">{stats.consecutiveDoubles.join(', ')}</span>
            </div>
          )}

          {mode === 'phrases' ? (
            <div className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3.5">
              <div className="mb-2 text-xs font-bold text-[var(--ink)]">
                {t(`วลี ${phraseSize} คำที่ซ้ำกัน`, `Repeated ${phraseSize}-Word Phrases`)}
              </div>
              {stats.repeatedPhrases.length === 0 ? (
                <div className="text-xs text-[var(--ink-4)]">{t('ไม่พบวลีที่ซ้ำ', 'No repeated phrases found')}</div>
              ) : (
                <ul className="space-y-1 font-mono text-xs">
                  {stats.repeatedPhrases.map(([p, c]) => (
                    <li key={p} className="flex justify-between">
                      <span>{p}</span>
                      <span className="text-[var(--cat)]">{c}×</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3.5">
              <div className="mb-2 text-xs font-bold text-[var(--ink)]">
                {t('คำที่ใช้ซ้ำบ่อยที่สุด', 'Most Repeated Words')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {stats.topWords.map(([word, count]) => (
                  <span key={word} className="rounded-lg bg-[var(--surface-2)] px-2.5 py-1 font-mono text-xs text-[var(--ink-2)]">
                    {word} <strong className="text-[var(--cat)]">×{count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
