'use client';

import { useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type AudioMode = 'tone' | 'noise' | 'metronome';

export function AudioTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: AudioMode;
}) {
  const { t } = useLanguage();
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.25);

  // Tone state
  const [freq, setFreq] = useState(440);
  const [waveform, setWaveform] = useState<OscillatorType>('sine');

  // Noise state
  const [noiseColor, setNoiseColor] = useState<'white' | 'pink' | 'brown'>('pink');

  // Metronome state
  const [bpm, setBpm] = useState(120);
  const [beatsPerBar, setBeatsPerBar] = useState(4);
  const [currentBeat, setCurrentBeat] = useState(0);
  const tapTimesRef = useRef<number[]>([]);

  const ctxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);

  const stopAudio = () => {
    try {
      oscRef.current?.stop();
      srcRef.current?.stop();
    } catch {
      // already stopped
    }
    oscRef.current = null;
    srcRef.current = null;
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    setPlaying(false);
    setCurrentBeat(0);
  };

  useEffect(() => {
    return () => {
      try {
        oscRef.current?.stop();
        srcRef.current?.stop();
        ctxRef.current?.close();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  useEffect(() => {
    if (oscRef.current) {
      oscRef.current.frequency.value = freq;
      oscRef.current.type = waveform;
    }
    if (gainRef.current) {
      gainRef.current.gain.value = volume;
    }
  }, [freq, waveform, volume]);

  // Metronome interval loop
  useEffect(() => {
    if (mode !== 'metronome' || !playing) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    ctxRef.current = ctx;

    let beat = 0;
    const triggerClick = () => {
      const isAccent = beat % beatsPerBar === 0;
      setCurrentBeat((beat % beatsPerBar) + 1);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = isAccent ? 1050 : 750;
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.055);
      beat++;
    };

    triggerClick();
    const intervalMs = Math.max(200, Math.round(60000 / Math.max(30, Math.min(260, bpm))));
    const id = setInterval(triggerClick, intervalMs);
    return () => {
      clearInterval(id);
      ctx.close().catch(() => {});
      ctxRef.current = null;
    };
  }, [mode, playing, bpm, beatsPerBar, volume]);

  const startToneOrNoise = () => {
    stopAudio();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(ctx.destination);
    ctxRef.current = ctx;
    gainRef.current = gain;

    if (mode === 'tone') {
      const osc = ctx.createOscillator();
      osc.type = waveform;
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start();
      oscRef.current = osc;
    } else if (mode === 'noise') {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (noiseColor === 'white') {
          data[i] = white * 0.5;
        } else if (noiseColor === 'pink') {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
          b6 = white * 0.115926;
        } else {
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.5;
        }
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(gain);
      src.start();
      srcRef.current = src;
    }
    setPlaying(true);
  };

  const handleToggle = () => {
    if (playing) {
      stopAudio();
    } else if (mode === 'metronome') {
      setPlaying(true);
    } else {
      startToneOrNoise();
    }
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const list = tapTimesRef.current.filter((ts) => now - ts < 3000);
    list.push(now);
    tapTimesRef.current = list.slice(-5);
    if (list.length >= 2) {
      const diffs = list.slice(1).map((ts, i) => ts - list[i]);
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      setBpm(Math.max(30, Math.min(260, Math.round(60000 / avg))));
    }
  };

  const summary =
    mode === 'tone'
      ? `Tone: ${freq} Hz (${waveform}) | Volume ${Math.round(volume * 100)}%`
      : mode === 'noise'
        ? `Noise: ${noiseColor} | Volume ${Math.round(volume * 100)}%`
        : `Metronome: ${bpm} BPM (${beatsPerBar}/4)`;

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('แผงควบคุมเสียง Web Audio', 'Web Audio Controls')}
      outputTitle={t('สถานะเครื่องสร้างเสียง', 'Live Audio Status')}
      outputValue={summary}
      downloadFilename={`${tool.slug}-settings.txt`}
      leftPane={
        <div className="flex-1 space-y-5 p-5">
          {mode === 'tone' && (
            <>
              <label className="block space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-[var(--ink-2)]">{t('ความถี่ (Hz)', 'Frequency (Hz)')}</span>
                  <span className="font-mono font-bold text-[var(--cat)]">{freq} Hz</span>
                </div>
                <input type="range" min={20} max={2000} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full accent-[var(--cat)]" />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[261.63, 329.63, 392, 440, 523.25, 1000].map((hz) => (
                    <button key={hz} type="button" onClick={() => setFreq(hz)} className="jk-btn-secondary rounded-md px-2 py-1 font-mono text-[10px]">
                      {hz} Hz
                    </button>
                  ))}
                </div>
              </label>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--ink-2)]">{t('รูปแบบคลื่น (Waveform)', 'Waveform')}</span>
                <div className="flex flex-wrap gap-1.5">
                  {(['sine', 'square', 'sawtooth', 'triangle'] as const).map((w) => (
                    <button key={w} type="button" onClick={() => setWaveform(w)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${waveform === w ? 'jk-btn-primary' : 'jk-btn-secondary'}`}>
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {mode === 'noise' && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[var(--ink-2)]">{t('ประเภทเสียง Noise', 'Noise Color')}</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'white', th: 'White Noise', en: 'White Noise' },
                    { id: 'pink', th: 'Pink Noise', en: 'Pink Noise' },
                    { id: 'brown', th: 'Brown Noise', en: 'Brown Noise' },
                  ] as const
                ).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setNoiseColor(n.id);
                      if (playing) stopAudio();
                    }}
                    className={`rounded-xl py-3 text-xs font-bold ${
                      noiseColor === n.id ? 'jk-btn-primary' : 'jk-btn-secondary'
                    }`}
                  >
                    {t(n.th, n.en)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'metronome' && (
            <>
              <label className="block space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-[var(--ink-2)]">Tempo (BPM)</span>
                  <span className="font-mono font-bold text-[var(--cat)]">{bpm} BPM</span>
                </div>
                <input type="range" min={30} max={260} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-full accent-[var(--cat)]" />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-[var(--ink-2)]">{t('จังหวะ/ห้อง:', 'Beats/Bar:')}</span>
                  {[2, 3, 4, 6].map((b) => (
                    <button key={b} type="button" onClick={() => setBeatsPerBar(b)} className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold ${beatsPerBar === b ? 'jk-btn-primary' : 'jk-btn-secondary'}`}>
                      {b}/4
                    </button>
                  ))}
                </div>
                <button type="button" onClick={handleTapTempo} className="jk-btn-secondary rounded-lg px-3 py-1.5 text-xs font-semibold">
                  Tap Tempo
                </button>
              </div>
            </>
          )}

          <label className="block space-y-1 text-xs">
            <div className="flex justify-between text-[var(--ink-2)]">
              <span>{t('ระดับเสียง (Volume)', 'Volume')}</span>
              <span className="font-mono">{Math.round(volume * 100)}%</span>
            </div>
            <input type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full accent-[var(--cat)]" />
          </label>

          <button
            type="button"
            onClick={handleToggle}
            className="jk-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm"
          >
            {playing ? (
              <>
                <Square className="h-4 w-4" />
                {t('หยุดเสียง', 'Stop Audio')}
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                {t('เล่นเสียง', 'Play Audio')}
              </>
            )}
          </button>
        </div>
      }
      rightPane={
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <div className="hub-hero w-full max-w-sm rounded-2xl p-8">
            <div className="font-mono text-4xl font-extrabold text-[var(--ink)]">
              {mode === 'tone'
                ? `${freq} Hz`
                : mode === 'noise'
                  ? `${noiseColor.toUpperCase()}`
                  : `${bpm} BPM`}
            </div>
            <div className="mt-2 text-xs text-[var(--ink-2)]">
              {playing ? t('กำลังเล่นเสียงสดผ่าน Web Audio API', 'Synthesizing live via Web Audio API') : t('กดปุ่มเล่นเสียงด้านซ้าย', 'Press Play on the left to start')}
            </div>
          </div>

          {mode === 'metronome' && (
            <div className="flex items-center gap-3">
              {Array.from({ length: beatsPerBar }, (_, i) => {
                const active = playing && currentBeat === i + 1;
                return (
                  <span
                    key={i}
                    className={`h-5 w-5 rounded-full transition-transform ${
                      active
                        ? 'scale-125 bg-[var(--cat)] shadow-md'
                        : 'bg-[var(--surface-2)] border border-[var(--edge)]'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      }
    />
  );
}
