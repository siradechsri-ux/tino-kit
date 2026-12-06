'use client';

import { useMemo, useState } from 'react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type HealthEverydayMode =
  | 'bmi'
  | 'calorie'
  | 'fuel'
  | 'electricity'
  | 'pace';

function fmt(n: number, dec = 2): string {
  return Number.isFinite(n)
    ? n.toLocaleString('en-US', {
        minimumFractionDigits: dec,
        maximumFractionDigits: dec,
      })
    : '—';
}

function formatHms(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (x: number) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

export function HealthEverydayTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: HealthEverydayMode;
}) {
  const { t } = useLanguage();

  // BMI & Calorie
  const [weightKg, setWeightKg] = useState(68);
  const [heightCm, setHeightCm] = useState(172);
  const [age, setAge] = useState(28);
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [activity, setActivity] = useState(1.55);

  // Fuel
  const [distanceKm, setDistanceKm] = useState(320);
  const [kmPerLiter, setKmPerLiter] = useState(15);
  const [fuelPrice, setFuelPrice] = useState(36.5);

  // Electricity
  const [watts, setWatts] = useState(1200);
  const [hoursPerDay, setHoursPerDay] = useState(8);
  const [kwhRate, setKwhRate] = useState(4.2);

  // Pace
  const [runDistKm, setRunDistKm] = useState(10);
  const [runMin, setRunMin] = useState(55);
  const [runSec, setRunSec] = useState(0);

  const output = useMemo(() => {
    const cards: { label: string; value: string; accent?: boolean }[] = [];

    if (mode === 'bmi') {
      const hM = Math.max(0.5, heightCm / 100);
      const bmi = weightKg / (hM * hM);
      const cat =
        bmi < 18.5
          ? t('น้ำหนักน้อย / ผอม', 'Underweight')
          : bmi < 23
            ? t('สมส่วน (เกณฑ์เอเชีย)', 'Healthy (Asian Standard)')
            : bmi < 25
              ? t('ท้วม (เกณฑ์เอเชีย)', 'Overweight (Asian)')
              : bmi < 30
                ? t('อ้วนระดับ 1', 'Obese Class I')
                : t('อ้วนระดับ 2', 'Obese Class II');
      const minHealthy = 18.5 * hM * hM;
      const maxHealthy = 24.9 * hM * hM;
      cards.push(
        { label: t('ค่า BMI ของคุณ', 'Your BMI'), value: `${fmt(bmi, 1)} — ${cat}`, accent: true },
        { label: t('ช่วงน้ำหนักที่เหมาะสม (WHO)', 'Healthy Weight Range'), value: `${fmt(minHealthy, 1)} – ${fmt(maxHealthy, 1)} kg` },
        { label: t('ส่วนสูง / น้ำหนัก', 'Height / Weight'), value: `${heightCm} cm / ${weightKg} kg` }
      );
    } else if (mode === 'calorie') {
      const bmr =
        10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
      const tdee = bmr * activity;
      cards.push(
        { label: t('พลังงานต่อวัน (TDEE คงน้ำหนัก)', 'Maintenance Calories (TDEE)'), value: `${fmt(tdee, 0)} kcal/day`, accent: true },
        { label: t('พลังงานพื้นฐาน (BMR)', 'Basal Metabolic Rate (BMR)'), value: `${fmt(bmr, 0)} kcal/day` },
        { label: t('ลดน้ำหนัก (−500 kcal)', 'Weight Loss (−500 kcal)'), value: `${fmt(tdee - 500, 0)} kcal/day` },
        { label: t('เพิ่มกล้ามเนื้อ (+300 kcal)', 'Lean Bulk (+300 kcal)'), value: `${fmt(tdee + 300, 0)} kcal/day` }
      );
    } else if (mode === 'fuel') {
      const liters = kmPerLiter > 0 ? distanceKm / kmPerLiter : 0;
      const totalCost = liters * fuelPrice;
      const costPerKm = distanceKm > 0 ? totalCost / distanceKm : 0;
      cards.push(
        { label: t('ค่าน้ำมันรวมตลอดทริป', 'Total Trip Fuel Cost'), value: `฿${fmt(totalCost)}`, accent: true },
        { label: t('ปริมาณน้ำมันที่ใช้', 'Fuel Needed'), value: `${fmt(liters)} L` },
        { label: t('ต้นทุนต่อกิโลเมตร', 'Cost per km'), value: `฿${fmt(costPerKm)} / km` }
      );
    } else if (mode === 'electricity') {
      const kwhDay = (watts * hoursPerDay) / 1000;
      const costDay = kwhDay * kwhRate;
      cards.push(
        { label: t('ค่าไฟต่อเดือน (30 วัน)', 'Monthly Cost (30 days)'), value: `฿${fmt(costDay * 30)}`, accent: true },
        { label: t('ค่าไฟต่อวัน', 'Daily Cost'), value: `฿${fmt(costDay)}` },
        { label: t('ค่าไฟต่อปี (365 วัน)', 'Annual Cost'), value: `฿${fmt(costDay * 365)}` },
        { label: t('หน่วยไฟฟ้าที่ใช้ต่อเดือน', 'Monthly Energy'), value: `${fmt(kwhDay * 30)} kWh` }
      );
    } else if (mode === 'pace') {
      const totalSec = runMin * 60 + runSec;
      const dist = Math.max(0.01, runDistKm);
      const secPerKm = totalSec / dist;
      const speedKmh = totalSec > 0 ? dist / (totalSec / 3600) : 0;
      cards.push(
        { label: t('เพซเฉลี่ย (นาที/กม.)', 'Pace (min / km)'), value: `${formatHms(secPerKm)} /km`, accent: true },
        { label: t('ความเร็วเฉลี่ย', 'Average Speed'), value: `${fmt(speedKmh)} km/h` },
        { label: '5K / 10K', value: `${formatHms(secPerKm * 5)}  |  ${formatHms(secPerKm * 10)}` },
        { label: t('ฮาล์ฟ 21.1K / มาราธอน 42.2K', 'Half 21.1K / Marathon 42.2K'), value: `${formatHms(secPerKm * 21.0975)}  |  ${formatHms(secPerKm * 42.195)}` }
      );
    }

    return {
      cards,
      exportText: cards.map((c) => `${c.label}: ${c.value}`).join('\n'),
    };
  }, [mode, weightKg, heightCm, age, sex, activity, distanceKm, kmPerLiter, fuelPrice, watts, hoursPerDay, kwhRate, runDistKm, runMin, runSec, t]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('กรอกข้อมูล', 'Inputs')}
      outputTitle={t('ผลลัพธ์', 'Results')}
      outputValue={output.exportText}
      downloadFilename={`${tool.slug}.txt`}
      leftPane={
        <div className="flex-1 space-y-4 p-5">
          {(mode === 'bmi' || mode === 'calorie') && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('น้ำหนัก (กิโลกรัม)', 'Weight (kg)')}</span>
                  <input type="number" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('ส่วนสูง (เซนติเมตร)', 'Height (cm)')}</span>
                  <input type="number" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
              </div>
              {mode === 'calorie' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1 text-xs">
                      <span className="text-[var(--ink-2)]">{t('อายุ (ปี)', 'Age')}</span>
                      <input type="number" value={age} onChange={(e) => setAge(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                    </label>
                    <label className="block space-y-1 text-xs">
                      <span className="text-[var(--ink-2)]">{t('เพศ', 'Sex')}</span>
                      <select value={sex} onChange={(e) => setSex(e.target.value as 'male' | 'female')} className="jk-input w-full rounded-xl px-3 py-2 text-sm">
                        <option value="male">{t('ชาย', 'Male')}</option>
                        <option value="female">{t('หญิง', 'Female')}</option>
                      </select>
                    </label>
                  </div>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[var(--ink-2)]">{t('ระดับกิจกรรม', 'Activity Level')}</span>
                    <select value={activity} onChange={(e) => setActivity(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 text-sm">
                      <option value={1.2}>{t('นั่งทำงานเป็นหลัก (1.2×)', 'Sedentary (1.2×)')}</option>
                      <option value={1.375}>{t('ออกกำลังกายเบา 1–3 วัน/สัปดาห์', 'Lightly Active (1.375×)')}</option>
                      <option value={1.55}>{t('ออกกำลังกายปานกลาง 3–5 วัน/สัปดาห์', 'Moderately Active (1.55×)')}</option>
                      <option value={1.725}>{t('ออกกำลังกายหนัก 6–7 วัน/สัปดาห์', 'Very Active (1.725×)')}</option>
                    </select>
                  </label>
                </>
              )}
            </>
          )}

          {mode === 'fuel' && (
            <>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('ระยะทางทั้งหมด (กม.)', 'Trip Distance (km)')}</span>
                <input type="number" value={distanceKm} onChange={(e) => setDistanceKm(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('อัตราสิ้นเปลือง (กม./ลิตร)', 'Fuel Economy (km/L)')}</span>
                <input type="number" step="0.5" value={kmPerLiter} onChange={(e) => setKmPerLiter(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('ราคาน้ำมันต่อลิตร (บาท)', 'Fuel Price / Liter')}</span>
                <input type="number" step="0.1" value={fuelPrice} onChange={(e) => setFuelPrice(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
            </>
          )}

          {mode === 'electricity' && (
            <>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('กำลังไฟฟ้าเครื่องใช้ (วัตต์ / W)', 'Power Usage (Watts)')}</span>
                <input type="number" step={50} value={watts} onChange={(e) => setWatts(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('ชั่วโมงใช้งานต่อวัน', 'Hours per Day')}</span>
                <input type="number" step="0.5" value={hoursPerDay} onChange={(e) => setHoursPerDay(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('ค่าไฟต่อหน่วย (บาท/kWh)', 'Rate per kWh')}</span>
                <input type="number" step="0.1" value={kwhRate} onChange={(e) => setKwhRate(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
            </>
          )}

          {mode === 'pace' && (
            <>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-2)]">{t('ระยะทางวิ่ง (กม.)', 'Distance (km)')}</span>
                <input type="number" step="0.1" value={runDistKm} onChange={(e) => setRunDistKm(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('เวลา (นาที)', 'Minutes')}</span>
                  <input type="number" min={0} value={runMin} onChange={(e) => setRunMin(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-[var(--ink-2)]">{t('เวลา (วินาที)', 'Seconds')}</span>
                  <input type="number" min={0} max={59} value={runSec} onChange={(e) => setRunSec(Number(e.target.value))} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm" />
                </label>
              </div>
            </>
          )}
        </div>
      }
      rightPane={
        <div className="flex flex-1 flex-col justify-center gap-3 p-5">
          {output.cards.map((card) => (
            <div
              key={card.label}
              className={
                card.accent
                  ? 'hub-hero rounded-2xl p-4'
                  : 'rounded-xl border border-[var(--edge)] bg-[var(--field)] p-4'
              }
            >
              <div className="text-xs font-medium text-[var(--ink-3)]">
                {card.label}
              </div>
              <div className="mt-1 font-mono text-lg font-extrabold text-[var(--ink)]">
                {card.value}
              </div>
            </div>
          ))}
        </div>
      }
    />
  );
}
