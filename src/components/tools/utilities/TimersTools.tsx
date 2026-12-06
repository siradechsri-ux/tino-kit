'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Flag, Pause, Play, RotateCcw } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type TimerMode = 'stopwatch' | 'timer' | 'pomodoro';

function playChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.18, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.16 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.36);
    });
  } catch {
    // Ignore if audio context is blocked
  }
}

function formatMs(ms: number): string {
  const safe = Math.max(0, ms);
  const mins = Math.floor(safe / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const cs = Math.floor((safe % 1000) / 10);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(mins)}:${pad(secs)}.${pad(cs)}`;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.ceil(sec));
  const mins = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TimersTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: TimerMode;
}) {
  const { t } = useLanguage();

  // Stopwatch state
  const [elapsedMs, setElapsedMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const startRef = useRef<number>(0);

  // Countdown & Pomodoro state
  const [pomodoroPhase, setPomodoroPhase] = useState<'focus' | 'short' | 'long'>('focus');
  const [timerMinutes, setTimerMinutes] = useState(mode === 'pomodoro' ? 25 : 5);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [remainingSec, setRemainingSec] = useState(
    mode === 'pomodoro' ? 25 * 60 : 5 * 60
  );
  const [sessionsCompleted, setSessionsCompleted] = useState(0);

  useEffect(() => {
    if (!running) return;
    if (mode === 'stopwatch') {
      startRef.current = performance.now() - elapsedMs;
      let rafId = 0;
      const tick = () => {
        setElapsedMs(performance.now() - startRef.current);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }

    const id = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playChime();
          if (mode === 'pomodoro' && pomodoroPhase === 'focus') {
            setSessionsCompleted((s) => s + 1);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, mode, elapsedMs, pomodoroPhase]);

  const handleReset = () => {
    setRunning(false);
    if (mode === 'stopwatch') {
      setElapsedMs(0);
      setLaps([]);
    } else {
      setRemainingSec(timerMinutes * 60 + timerSeconds);
    }
  };

  const selectPomodoro = (phase: 'focus' | 'short' | 'long') => {
    const mins = phase === 'focus' ? 25 : phase === 'short' ? 5 : 15;
    setRunning(false);
    setPomodoroPhase(phase);
    setTimerMinutes(mins);
    setTimerSeconds(0);
    setRemainingSec(mins * 60);
  };

  const exportLog = useMemo(() => {
    if (mode === 'stopwatch') {
      return [
        `Total Elapsed: ${formatMs(elapsedMs)}`,
        ...laps.map((l, i) => `Lap ${laps.length - i}: ${formatMs(l)}`),
      ].join('\n');
    }
    return `Timer: ${formatSec(remainingSec)} (Completed Focus Sessions: ${sessionsCompleted})`;
  }, [mode, elapsedMs, laps, remainingSec, sessionsCompleted]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        mode === 'stopwatch'
          ? t('นาฬิกาจับเวลา', 'Stopwatch')
          : mode === 'pomodoro'
            ? t('รอบโฟกัส Pomodoro', 'Pomodoro Timer')
            : t('ตั้งเวลานับถอยหลัง', 'Countdown Timer')
      }
      outputTitle={
        mode === 'stopwatch'
          ? `${t('บันทึกรอบ (Laps)', 'Lap Times')} (${laps.length})`
          : t('สถานะและรอบการทำงาน', 'Session Status')
      }
      outputValue={exportLog}
      downloadFilename={`${tool.slug}-log.txt`}
      toolbar={
        mode === 'pomodoro' ? (
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'focus', th: 'โฟกัส 25 นาที', en: 'Focus (25m)' },
                { id: 'short', th: 'พักสั้น 5 นาที', en: 'Short Break (5m)' },
                { id: 'long', th: 'พักยาว 15 นาที', en: 'Long Break (15m)' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPomodoro(p.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  pomodoroPhase === p.id ? 'jk-btn-primary' : 'jk-btn-secondary'
                }`}
              >
                {t(p.th, p.en)}
              </button>
            ))}
          </div>
        ) : undefined
      }
      leftPane={
        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
          <div className="hub-hero w-full rounded-2xl py-10 text-center">
            <div className="font-mono text-5xl font-extrabold tracking-tight text-[var(--ink)] sm:text-6xl">
              {mode === 'stopwatch' ? formatMs(elapsedMs) : formatSec(remainingSec)}
            </div>
          </div>

          {mode === 'timer' && !running && (
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs text-[var(--ink-2)]">
                <span>{t('นาที:', 'Min:')}</span>
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={timerMinutes}
                  onChange={(e) => {
                    const m = Math.max(0, Number(e.target.value) || 0);
                    setTimerMinutes(m);
                    setRemainingSec(m * 60 + timerSeconds);
                  }}
                  className="jk-input w-20 rounded-lg px-2 py-1.5 text-center font-mono text-sm"
                />
              </label>
              <label className="flex items-center gap-1.5 text-xs text-[var(--ink-2)]">
                <span>{t('วินาที:', 'Sec:')}</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={timerSeconds}
                  onChange={(e) => {
                    const s = Math.max(0, Math.min(59, Number(e.target.value) || 0));
                    setTimerSeconds(s);
                    setRemainingSec(timerMinutes * 60 + s);
                  }}
                  className="jk-input w-20 rounded-lg px-2 py-1.5 text-center font-mono text-sm"
                />
              </label>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="jk-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" />
                  {t('หยุดชั่วคราว', 'Pause')}
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {t('เริ่มจับเวลา', 'Start')}
                </>
              )}
            </button>

            {mode === 'stopwatch' && (
              <button
                type="button"
                onClick={() => setLaps((prev) => [elapsedMs, ...prev])}
                disabled={!running && elapsedMs === 0}
                className="jk-btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm disabled:opacity-40"
              >
                <Flag className="h-4 w-4" />
                {t('บันทึกรอบ (Lap)', 'Lap')}
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="jk-btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              {t('รีเซ็ต', 'Reset')}
            </button>
          </div>
        </div>
      }
      rightPane={
        mode === 'stopwatch' ? (
          <div className="flex-1 overflow-y-auto p-4">
            {laps.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[var(--ink-4)]">
                {t('กดปุ่ม "บันทึกรอบ (Lap)" ระหว่างจับเวลา', 'Press "Lap" while running to record split times')}
              </div>
            ) : (
              <ul className="space-y-2">
                {laps.map((lapMs, idx) => (
                  <li
                    key={`${lapMs}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-[var(--edge)] bg-[var(--field)] px-4 py-2.5 font-mono text-sm"
                  >
                    <span className="text-[var(--ink-3)]">
                      Lap #{laps.length - idx}
                    </span>
                    <span className="font-bold text-[var(--cat)]">
                      {formatMs(lapMs)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="rounded-2xl border border-[var(--edge)] bg-[var(--field)] px-8 py-6">
              <div className="text-xs text-[var(--ink-3)]">
                {mode === 'pomodoro'
                  ? t('จำนวนรอบโฟกัสที่ทำสำเร็จ', 'Completed Focus Rounds')
                  : t('เสียงแจ้งเตือน Web Audio', 'Web Audio Alarm')}
              </div>
              <div className="mt-2 font-mono text-3xl font-extrabold text-[var(--cat)]">
                {mode === 'pomodoro' ? sessionsCompleted : remainingSec === 0 ? '🔔 Done!' : t('พร้อมทำงาน', 'Ready')}
              </div>
            </div>
            <button
              type="button"
              onClick={playChime}
              className="jk-btn-secondary rounded-lg px-3 py-1.5 text-xs"
            >
              {t('ทดสอบเสียงแจ้งเตือน', 'Test Alarm Chime')}
            </button>
          </div>
        )
      }
    />
  );
}
