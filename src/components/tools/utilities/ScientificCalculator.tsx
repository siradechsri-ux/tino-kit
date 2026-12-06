'use client';

import { useMemo, useState } from 'react';
import { Delete, History, RotateCcw, Trash2 } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

type AngleUnit = 'DEG' | 'RAD';

interface CalcHistoryItem {
  expression: string;
  result: string;
  angleUnit: AngleUnit;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('แฟกทอเรียลต้องเป็นจำนวนเต็มบวกหรือ 0');
  }
  if (n > 170) throw new Error('ค่าเกินขีดจำกัดการคำนวณ (สูงสุด 170!)');
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

/**
 * Safe recursive-descent math expression evaluator (no eval / Function).
 * Supports +, -, *, /, ^, %, !, parentheses, constants (pi, e), and functions
 * (sin, cos, tan, asin, acos, atan, log, ln, sqrt, abs).
 */
function evaluateMathExpression(raw: string, angleUnit: AngleUnit): number {
  const input = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .trim();

  if (!input) throw new Error('กรุณาป้อนนิพจน์คณิตศาสตร์');

  let pos = 0;
  const len = input.length;

  const skipWs = () => {
    while (pos < len && /\s/.test(input[pos])) pos++;
  };

  const toRad = (v: number) => (angleUnit === 'DEG' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) =>
    angleUnit === 'DEG' ? (v * 180) / Math.PI : v;

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      skipWs();
      if (input[pos] === '+') {
        pos++;
        left += parseTerm();
      } else if (input[pos] === '-') {
        pos++;
        left -= parseTerm();
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (true) {
      skipWs();
      if (input[pos] === '*') {
        pos++;
        left *= parsePower();
      } else if (input[pos] === '/') {
        pos++;
        const right = parsePower();
        if (right === 0) throw new Error('ไม่สามารถหารด้วย 0 ได้');
        left /= right;
      } else if (input[pos] === '%') {
        pos++;
        const right = parsePower();
        if (right === 0) throw new Error('ไม่สามารถหาเศษด้วย 0 ได้');
        left %= right;
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    skipWs();
    if (input[pos] === '^') {
      pos++;
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    skipWs();
    if (input[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (input[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (true) {
      skipWs();
      if (input[pos] === '!') {
        pos++;
        val = factorial(val);
      } else {
        break;
      }
    }
    return val;
  }

  function parsePrimary(): number {
    skipWs();
    if (pos >= len) throw new Error('นิพจน์ไม่สมบูรณ์');

    if (input[pos] === '(') {
      pos++;
      const val = parseExpression();
      skipWs();
      if (input[pos] !== ')') throw new Error('วงเล็บปิดไม่ครบ');
      pos++;
      return val;
    }

    // Number literal
    const numMatch = input.slice(pos).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
    if (numMatch) {
      pos += numMatch[0].length;
      return Number(numMatch[0]);
    }

    // Identifier (function or constant)
    const idMatch = input.slice(pos).match(/^[a-zA-Z]+/);
    if (idMatch) {
      const name = idMatch[0].toLowerCase();
      pos += idMatch[0].length;
      skipWs();

      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;

      if (input[pos] !== '(') {
        throw new Error(`ฟังก์ชัน ${name} ต้องตามด้วยวงเล็บ เช่น ${name}(x)`);
      }
      pos++;
      const arg = parseExpression();
      skipWs();
      if (input[pos] !== ')') throw new Error(`วงเล็บปิดของ ${name} ไม่ครบ`);
      pos++;

      switch (name) {
        case 'sin':
          return Math.sin(toRad(arg));
        case 'cos':
          return Math.cos(toRad(arg));
        case 'tan':
          return Math.tan(toRad(arg));
        case 'asin':
          return fromRad(Math.asin(arg));
        case 'acos':
          return fromRad(Math.acos(arg));
        case 'atan':
          return fromRad(Math.atan(arg));
        case 'log':
          if (arg <= 0) throw new Error('log ต้องรับค่ามากกว่า 0');
          return Math.log10(arg);
        case 'ln':
          if (arg <= 0) throw new Error('ln ต้องรับค่ามากกว่า 0');
          return Math.log(arg);
        case 'sqrt':
          if (arg < 0) throw new Error('ไม่สามารถถอดรากเลขติดลบได้');
          return Math.sqrt(arg);
        case 'abs':
          return Math.abs(arg);
        default:
          throw new Error(`ไม่รู้จักฟังก์ชัน "${name}"`);
      }
    }

    throw new Error(`ไม่รู้จักสัญลักษณ์ "${input[pos]}"`);
  }

  const result = parseExpression();
  skipWs();
  if (pos < len) {
    throw new Error(`พบอักขระเกินมาที่ "${input.slice(pos)}"`);
  }
  if (!Number.isFinite(result)) {
    throw new Error('ผลลัพธ์ไม่อยู่ในช่วงจำนวนจริง');
  }
  return result;
}

function formatNumber(val: number): string {
  if (Math.abs(val) < 1e-12) return '0';
  return Number(val.toPrecision(12)).toString();
}

export function ScientificCalculator({ tool }: { tool: ToolItem }) {
  const { t } = useLanguage();
  const [expression, setExpression] = useState('sin(30) * 1024 + sqrt(144)');
  const [angleUnit, setAngleUnit] = useState<AngleUnit>('DEG');
  const [memory, setMemory] = useState<number>(0);
  const [history, setHistory] = useState<CalcHistoryItem[]>([
    { expression: '2^10', result: '1024', angleUnit: 'DEG' },
    { expression: '5! + log(1000)', result: '123', angleUnit: 'DEG' },
  ]);

  const liveEvaluation = useMemo(() => {
    if (!expression.trim()) return { value: '', error: '' };
    try {
      const val = evaluateMathExpression(expression, angleUnit);
      return { value: formatNumber(val), error: '' };
    } catch (err) {
      return {
        value: '',
        error: err instanceof Error ? err.message : 'นิพจน์ไม่ถูกต้อง',
      };
    }
  }, [expression, angleUnit]);

  const appendToken = (token: string) => {
    setExpression((prev) => prev + token);
  };

  const handleEvaluate = () => {
    if (!liveEvaluation.value || liveEvaluation.error) return;
    setHistory((prev) => [
      { expression, result: liveEvaluation.value, angleUnit },
      ...prev.slice(0, 29),
    ]);
    setExpression(liveEvaluation.value);
  };

  const handleBackspace = () => {
    setExpression((prev) => prev.slice(0, -1));
  };

  const outputExport = useMemo(() => {
    const lines: string[] = [];
    if (liveEvaluation.value) {
      lines.push(`นิพจน์ปัจจุบัน: ${expression} = ${liveEvaluation.value} (${angleUnit})`);
      lines.push('');
    }
    if (history.length > 0) {
      lines.push('ประวัติการคำนวณ:');
      history.forEach((h, i) => {
        lines.push(`${i + 1}. ${h.expression} = ${h.result} [${h.angleUnit}]`);
      });
    }
    return lines.join('\n');
  }, [expression, liveEvaluation.value, angleUnit, history]);

  const sciButtons: { label: string; insert: string }[] = [
    { label: 'sin', insert: 'sin(' },
    { label: 'cos', insert: 'cos(' },
    { label: 'tan', insert: 'tan(' },
    { label: 'log', insert: 'log(' },
    { label: 'ln', insert: 'ln(' },
    { label: '√', insert: 'sqrt(' },
    { label: 'xʸ', insert: '^' },
    { label: 'n!', insert: '!' },
    { label: 'π', insert: 'π' },
    { label: 'e', insert: 'e' },
  ];

  const mainButtons: {
    label: string;
    action: () => void;
    variant?: 'accent' | 'op' | 'num';
  }[] = [
    { label: '(', action: () => appendToken('('), variant: 'op' },
    { label: ')', action: () => appendToken(')'), variant: 'op' },
    { label: '%', action: () => appendToken('%'), variant: 'op' },
    { label: '÷', action: () => appendToken(' ÷ '), variant: 'op' },
    { label: '7', action: () => appendToken('7'), variant: 'num' },
    { label: '8', action: () => appendToken('8'), variant: 'num' },
    { label: '9', action: () => appendToken('9'), variant: 'num' },
    { label: '×', action: () => appendToken(' × '), variant: 'op' },
    { label: '4', action: () => appendToken('4'), variant: 'num' },
    { label: '5', action: () => appendToken('5'), variant: 'num' },
    { label: '6', action: () => appendToken('6'), variant: 'num' },
    { label: '-', action: () => appendToken(' - '), variant: 'op' },
    { label: '1', action: () => appendToken('1'), variant: 'num' },
    { label: '2', action: () => appendToken('2'), variant: 'num' },
    { label: '3', action: () => appendToken('3'), variant: 'num' },
    { label: '+', action: () => appendToken(' + '), variant: 'op' },
    { label: '0', action: () => appendToken('0'), variant: 'num' },
    { label: '.', action: () => appendToken('.'), variant: 'num' },
    { label: 'C', action: () => setExpression(''), variant: 'op' },
    { label: '=', action: handleEvaluate, variant: 'accent' },
  ];

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('แป้นพิมพ์เครื่องคิดเลขวิทยาศาสตร์', 'Scientific Keypad')}
      outputTitle={t('ผลลัพธ์และประวัติการคำนวณ', 'Calculation History')}
      outputValue={outputExport}
      downloadFilename="calculator-history.txt"
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--ink-2)]">
              {t('หน่วยมุม:', 'Angle:')}
            </span>
            <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
              {(['DEG', 'RAD'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setAngleUnit(unit)}
                  className={`rounded-md px-3 py-1 font-mono text-xs font-semibold transition-colors ${
                    angleUnit === unit
                      ? 'jk-btn-primary'
                      : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
                  }`}
                >
                  {unit === 'DEG' ? t('องศา (DEG)', 'DEG') : t('เรเดียน (RAD)', 'RAD')}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[11px] text-[var(--ink-3)]">
              M = {formatNumber(memory)}
            </span>
            <button
              type="button"
              onClick={() => {
                if (liveEvaluation.value) {
                  setMemory((m) => m + Number(liveEvaluation.value));
                }
              }}
              className="jk-btn-secondary rounded-lg px-2 py-1 font-mono text-[11px]"
            >
              M+
            </button>
            <button
              type="button"
              onClick={() => appendToken(formatNumber(memory))}
              className="jk-btn-secondary rounded-lg px-2 py-1 font-mono text-[11px]"
            >
              MR
            </button>
            <button
              type="button"
              onClick={() => setMemory(0)}
              className="jk-btn-secondary rounded-lg px-2 py-1 font-mono text-[11px]"
            >
              MC
            </button>
          </div>
        </div>
      }
      inputActions={
        <>
          <button
            type="button"
            onClick={handleBackspace}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <Delete className="h-3.5 w-3.5" />
            ลบทีละตัว
          </button>
          <button
            type="button"
            onClick={() => setExpression('')}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            ล้างจอ
          </button>
        </>
      }
      leftPane={
        <div className="flex flex-1 flex-col gap-3 p-4">
          {/* Display Screen */}
          <div className="rounded-xl border border-[var(--edge)] bg-[var(--field)] p-4">
            <input
              type="text"
              value={expression}
              onChange={(e) => setExpression(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleEvaluate();
                }
              }}
              placeholder="พิมพ์สมการ เช่น sin(30) * 100 + 5!"
              className="w-full bg-transparent text-right font-mono text-base text-[var(--ink-2)] placeholder:text-[var(--ink-4)] focus:outline-none"
              aria-label="นิพจน์คณิตศาสตร์"
            />
            <div className="mt-2 min-h-[2.25rem] text-right font-mono text-3xl font-extrabold tracking-tight text-[var(--ink)]">
              {liveEvaluation.error ? (
                <span className="text-xs font-medium text-[var(--danger)]">
                  {liveEvaluation.error}
                </span>
              ) : (
                liveEvaluation.value || '0'
              )}
            </div>
          </div>

          {/* Scientific Row */}
          <div className="grid grid-cols-5 gap-1.5">
            {sciButtons.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => appendToken(btn.insert)}
                className="jk-btn-secondary rounded-lg py-2 font-mono text-xs font-semibold"
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Main Keypad */}
          <div className="grid flex-1 grid-cols-4 gap-2">
            {mainButtons.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={btn.action}
                className={`rounded-xl py-3 font-mono text-base font-bold transition-all active:scale-[0.98] ${
                  btn.variant === 'accent'
                    ? 'jk-btn-primary text-lg shadow-xs'
                    : btn.variant === 'op'
                      ? 'border border-[var(--edge)] bg-[var(--surface-2)] text-[var(--cat)] hover:border-[var(--edge-strong)]'
                      : 'border border-[var(--edge)] bg-[var(--field)] text-[var(--ink)] hover:bg-[var(--surface-2)]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      }
      rightPane={
        <div className="flex flex-1 flex-col overflow-hidden p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-2)]">
              <History className="h-4 w-4 text-[var(--cat)]" />
              <span>ประวัติการคำนวณ ({history.length})</span>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] hover:text-[var(--danger)]"
              >
                <Trash2 className="h-3 w-3" />
                ล้างประวัติ
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-center text-xs text-[var(--ink-4)]">
              กดปุ่ม = หรือ Enter เพื่อบันทึกผลการคำนวณลงในประวัติ
            </div>
          ) : (
            <ul className="flex-1 space-y-2 overflow-y-auto pr-1">
              {history.map((item, idx) => (
                <li key={`${item.expression}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => setExpression(item.expression)}
                    className="w-full rounded-xl border border-[var(--edge)] bg-[var(--field)] p-3 text-left transition-colors hover:border-[var(--edge-strong)] hover:bg-[var(--surface-2)]"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-xs text-[var(--ink-3)]">
                      <span className="truncate">{item.expression}</span>
                      <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px]">
                        {item.angleUnit}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--cat)]">
                      = {item.result}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      }
    />
  );
}
