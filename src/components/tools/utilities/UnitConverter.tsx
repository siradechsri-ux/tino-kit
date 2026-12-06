'use client';

import { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Copy } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { copyToClipboard } from '@/lib/downloadFile';
import { useLanguage } from '@/hooks/useLanguage';

export type UnitCategoryKey =
  | 'length'
  | 'weight'
  | 'temperature'
  | 'area'
  | 'volume'
  | 'speed'
  | 'data';

interface UnitDef {
  id: string;
  labelTh: string;
  symbol: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

const linear = (factor: number) => ({
  toBase: (v: number) => v * factor,
  fromBase: (v: number) => v / factor,
});

const UNIT_GROUPS: Record<
  UnitCategoryKey,
  { labelTh: string; defaultFrom: string; defaultTo: string; units: UnitDef[] }
> = {
  length: {
    labelTh: 'ความยาว',
    defaultFrom: 'mi',
    defaultTo: 'km',
    units: [
      { id: 'mm', labelTh: 'มิลลิเมตร', symbol: 'mm', ...linear(0.001) },
      { id: 'cm', labelTh: 'เซนติเมตร', symbol: 'cm', ...linear(0.01) },
      { id: 'm', labelTh: 'เมตร', symbol: 'm', ...linear(1) },
      { id: 'km', labelTh: 'กิโลเมตร', symbol: 'km', ...linear(1000) },
      { id: 'in', labelTh: 'นิ้ว (Inch)', symbol: 'in', ...linear(0.0254) },
      { id: 'ft', labelTh: 'ฟุต (Foot)', symbol: 'ft', ...linear(0.3048) },
      { id: 'yd', labelTh: 'หลา (Yard)', symbol: 'yd', ...linear(0.9144) },
      { id: 'mi', labelTh: 'ไมล์ (Mile)', symbol: 'mi', ...linear(1609.344) },
      { id: 'wa', labelTh: 'วา (ไทย)', symbol: 'วา', ...linear(2) },
    ],
  },
  weight: {
    labelTh: 'น้ำหนัก',
    defaultFrom: 'kg',
    defaultTo: 'lb',
    units: [
      { id: 'mg', labelTh: 'มิลลิกรัม', symbol: 'mg', ...linear(0.000001) },
      { id: 'g', labelTh: 'กรัม', symbol: 'g', ...linear(0.001) },
      { id: 'kg', labelTh: 'กิโลกรัม', symbol: 'kg', ...linear(1) },
      { id: 't', labelTh: 'เมตริกตัน', symbol: 't', ...linear(1000) },
      { id: 'oz', labelTh: 'ออนซ์', symbol: 'oz', ...linear(0.028349523125) },
      { id: 'lb', labelTh: 'ปอนด์', symbol: 'lb', ...linear(0.45359237) },
      { id: 'baht', labelTh: 'บาททองคำ (15.244 กรัม)', symbol: 'บาท', ...linear(0.015244) },
    ],
  },
  temperature: {
    labelTh: 'อุณหภูมิ',
    defaultFrom: 'c',
    defaultTo: 'f',
    units: [
      {
        id: 'c',
        labelTh: 'เซลเซียส',
        symbol: '°C',
        toBase: (v) => v,
        fromBase: (v) => v,
      },
      {
        id: 'f',
        labelTh: 'ฟาเรนไฮต์',
        symbol: '°F',
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (v) => (v * 9) / 5 + 32,
      },
      {
        id: 'k',
        labelTh: 'เคลวิน',
        symbol: 'K',
        toBase: (v) => v - 273.15,
        fromBase: (v) => v + 273.15,
      },
    ],
  },
  area: {
    labelTh: 'พื้นที่',
    defaultFrom: 'rai',
    defaultTo: 'sqm',
    units: [
      { id: 'sqm', labelTh: 'ตารางเมตร', symbol: 'm²', ...linear(1) },
      { id: 'sqwa', labelTh: 'ตารางวา', symbol: 'ตร.ว.', ...linear(4) },
      { id: 'ngan', labelTh: 'งาน', symbol: 'งาน', ...linear(400) },
      { id: 'rai', labelTh: 'ไร่', symbol: 'ไร่', ...linear(1600) },
      { id: 'sqkm', labelTh: 'ตารางกิโลเมตร', symbol: 'km²', ...linear(1_000_000) },
      { id: 'sqft', labelTh: 'ตารางฟุต', symbol: 'ft²', ...linear(0.09290304) },
      { id: 'acre', labelTh: 'เอเคอร์', symbol: 'ac', ...linear(4046.8564224) },
      { id: 'ha', labelTh: 'เฮกตาร์', symbol: 'ha', ...linear(10_000) },
    ],
  },
  volume: {
    labelTh: 'ปริมาตร',
    defaultFrom: 'l',
    defaultTo: 'ml',
    units: [
      { id: 'ml', labelTh: 'มิลลิลิตร', symbol: 'ml', ...linear(0.001) },
      { id: 'l', labelTh: 'ลิตร', symbol: 'L', ...linear(1) },
      { id: 'm3', labelTh: 'ลูกบาศก์เมตร', symbol: 'm³', ...linear(1000) },
      { id: 'tsp', labelTh: 'ช้อนชา', symbol: 'tsp', ...linear(0.00492892159375) },
      { id: 'tbsp', labelTh: 'ช้อนโต๊ะ', symbol: 'tbsp', ...linear(0.01478676478125) },
      { id: 'cup', labelTh: 'ถ้วยตวง (US)', symbol: 'cup', ...linear(0.2365882365) },
      { id: 'gal', labelTh: 'แกลลอน (US)', symbol: 'gal', ...linear(3.785411784) },
    ],
  },
  speed: {
    labelTh: 'ความเร็ว',
    defaultFrom: 'kmh',
    defaultTo: 'mph',
    units: [
      { id: 'ms', labelTh: 'เมตร/วินาที', symbol: 'm/s', ...linear(1) },
      { id: 'kmh', labelTh: 'กิโลเมตร/ชั่วโมง', symbol: 'km/h', ...linear(1 / 3.6) },
      { id: 'mph', labelTh: 'ไมล์/ชั่วโมง', symbol: 'mph', ...linear(0.44704) },
      { id: 'kn', labelTh: 'นอต (Knot)', symbol: 'kn', ...linear(0.514444444) },
    ],
  },
  data: {
    labelTh: 'ขนาดข้อมูล',
    defaultFrom: 'gb',
    defaultTo: 'mb',
    units: [
      { id: 'b', labelTh: 'ไบต์ (Byte)', symbol: 'B', ...linear(1) },
      { id: 'kb', labelTh: 'กิโลไบต์ (KB)', symbol: 'KB', ...linear(1024) },
      { id: 'mb', labelTh: 'เมกะไบต์ (MB)', symbol: 'MB', ...linear(1024 ** 2) },
      { id: 'gb', labelTh: 'กิกะไบต์ (GB)', symbol: 'GB', ...linear(1024 ** 3) },
      { id: 'tb', labelTh: 'เทระไบต์ (TB)', symbol: 'TB', ...linear(1024 ** 4) },
      { id: 'bit', labelTh: 'บิต (Bit)', symbol: 'bit', ...linear(0.125) },
    ],
  },
};

function fmt(val: number): string {
  if (!Number.isFinite(val)) return '—';
  if (Math.abs(val) < 1e-12) return '0';
  if (Math.abs(val) >= 1e12 || (Math.abs(val) > 0 && Math.abs(val) < 1e-6)) {
    return val.toExponential(6);
  }
  return Number(val.toPrecision(8)).toLocaleString('en-US', {
    maximumFractionDigits: 8,
  });
}

const GROUP_LABELS_EN: Record<UnitCategoryKey, string> = {
  length: 'Length',
  weight: 'Weight',
  temperature: 'Temperature',
  area: 'Area',
  volume: 'Volume',
  speed: 'Speed',
  data: 'Data Size',
};

export function UnitConverter({
  tool,
  initialGroup = 'length',
}: {
  tool: ToolItem;
  initialGroup?: UnitCategoryKey;
}) {
  const { lang, t } = useLanguage();
  const [groupKey, setGroupKey] = useState<UnitCategoryKey>(initialGroup);
  const [amount, setAmount] = useState('1');
  const [fromId, setFromId] = useState(UNIT_GROUPS[initialGroup].defaultFrom);
  const [toId, setToId] = useState(UNIT_GROUPS[initialGroup].defaultTo);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const group = UNIT_GROUPS[groupKey];

  const handleGroupChange = (next: UnitCategoryKey) => {
    setGroupKey(next);
    setFromId(UNIT_GROUPS[next].defaultFrom);
    setToId(UNIT_GROUPS[next].defaultTo);
  };

  const fromUnit =
    group.units.find((u) => u.id === fromId) ?? group.units[0];
  const toUnit =
    group.units.find((u) => u.id === toId) ?? group.units[1] ?? group.units[0];

  const numericInput = Number(amount);
  const isValidNumber = amount.trim() !== '' && Number.isFinite(numericInput);

  const conversions = useMemo(() => {
    if (!isValidNumber) return [];
    const baseVal = fromUnit.toBase(numericInput);
    return group.units.map((u) => ({
      unit: u,
      value: u.fromBase(baseVal),
    }));
  }, [isValidNumber, fromUnit, numericInput, group.units]);

  const targetValue = useMemo(() => {
    const found = conversions.find((c) => c.unit.id === toUnit.id);
    return found ? found.value : NaN;
  }, [conversions, toUnit.id]);

  const exportText = useMemo(() => {
    if (!isValidNumber) return '';
    return [
      `แปลงหน่วยหมวด: ${group.labelTh}`,
      `ต้นทาง: ${amount} ${fromUnit.labelTh} (${fromUnit.symbol})`,
      `ผลลัพธ์หลัก: ${fmt(targetValue)} ${toUnit.labelTh} (${toUnit.symbol})`,
      '',
      'ตารางเทียบทุกหน่วย:',
      ...conversions.map(
        (c) => `- ${c.unit.labelTh} (${c.unit.symbol}): ${fmt(c.value)}`
      ),
    ].join('\n');
  }, [
    isValidNumber,
    group.labelTh,
    amount,
    fromUnit,
    toUnit,
    targetValue,
    conversions,
  ]);

  const handleCopyRow = async (id: string, val: number) => {
    const ok = await copyToClipboard(String(Number(val.toPrecision(10))));
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1400);
    }
  };

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        lang === 'th'
          ? `ตั้งค่าการแปลงหน่วย (${group.labelTh})`
          : `Unit Conversion (${GROUP_LABELS_EN[groupKey]})`
      }
      outputTitle={t('ตารางเทียบทุกหน่วยในหมวดนี้', 'All Units in This Category')}
      outputValue={exportText}
      downloadFilename={`unit-conversion-${groupKey}.txt`}
      toolbar={
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(UNIT_GROUPS) as UnitCategoryKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleGroupChange(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                groupKey === key
                  ? 'jk-btn-primary'
                  : 'bg-[var(--surface-2)] text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              {lang === 'th' ? UNIT_GROUPS[key].labelTh : GROUP_LABELS_EN[key]}
            </button>
          ))}
        </div>
      }
      leftPane={
        <div className="flex flex-1 flex-col justify-between gap-6 p-5">
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">
                {t('ป้อนตัวเลขที่ต้องการแปลง', 'Enter Value to Convert')}
              </span>
              <input
                type="number"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="jk-input w-full rounded-xl px-4 py-3 font-mono text-2xl font-bold"
                placeholder="100"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  {t('จากหน่วย', 'From Unit')}
                </span>
                <select
                  value={fromUnit.id}
                  onChange={(e) => setFromId(e.target.value)}
                  className="jk-input w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  {group.units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {lang === 'th' ? `${u.labelTh} (${u.symbol})` : `${u.symbol} — ${u.labelTh}`}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => {
                  setFromId(toUnit.id);
                  setToId(fromUnit.id);
                }}
                className="jk-btn-secondary flex h-10 items-center justify-center rounded-xl px-3"
                title={t('สลับหน่วยต้นทางและปลายทาง', 'Swap units')}
                aria-label="Swap units"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  {t('เป็นหน่วย', 'To Unit')}
                </span>
                <select
                  value={toUnit.id}
                  onChange={(e) => setToId(e.target.value)}
                  className="jk-input w-full rounded-xl px-3 py-2.5 text-sm"
                >
                  {group.units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {lang === 'th' ? `${u.labelTh} (${u.symbol})` : `${u.symbol} — ${u.labelTh}`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Highlighted JellyKit-style Result Box */}
          <div className="hub-hero rounded-2xl p-5 text-center">
            <div className="font-mono text-xs text-[var(--ink-2)]">
              {isValidNumber ? `${amount} ${fromUnit.symbol}` : '—'} =
            </div>
            <div className="mt-2 font-mono text-3xl font-extrabold text-[var(--ink)]">
              {isValidNumber ? fmt(targetValue) : '—'}{' '}
              <span className="text-lg font-bold text-[var(--cat)]">
                {toUnit.symbol}
              </span>
            </div>
            <div className="mt-1 text-xs text-[var(--ink-3)]">
              {toUnit.labelTh}
            </div>
          </div>
        </div>
      }
      rightPane={
        <div className="flex flex-1 flex-col overflow-y-auto p-4">
          {!isValidNumber ? (
            <div className="flex flex-1 items-center justify-center text-xs text-[var(--ink-4)]">
              ป้อนตัวเลขด้านซ้ายเพื่อดูผลการแปลงเทียบทุกหน่วย
            </div>
          ) : (
            <ul className="space-y-2">
              {conversions.map(({ unit, value }) => {
                const isTarget = unit.id === toUnit.id;
                return (
                  <li
                    key={unit.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      isTarget
                        ? 'border-[var(--cat)]/60 bg-[var(--cat)]/12'
                        : 'border-[var(--edge)] bg-[var(--field)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--ink)]">
                        {unit.labelTh}
                      </div>
                      <div className="font-mono text-[10px] text-[var(--ink-4)]">
                        {unit.symbol}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[var(--ink)]">
                        {fmt(value)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyRow(unit.id, value)}
                        className="rounded-lg p-1.5 text-[var(--ink-3)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                        title="คัดลอกค่านี้"
                      >
                        {copiedId === unit.id ? (
                          <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      }
    />
  );
}
