'use client';

import { useMemo, useState } from 'react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type FinanceToolMode =
  | 'loan'
  | 'emi'
  | 'mortgage'
  | 'simple-interest'
  | 'cagr'
  | 'sip'
  | 'inflation'
  | 'savings-goal'
  | 'rule-of-72'
  | 'discount'
  | 'vat'
  | 'unit-price'
  | 'tip'
  | 'split-bill'
  | 'salary'
  | 'roi'
  | 'freelance-rate';

function fmt(n: number, dec = 2): string {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });
}

function NumField({
  label,
  value,
  onChange,
  step = 1,
  min,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-[var(--ink-2)]">{label}</span>
      <input
        type="number"
        step={step}
        min={min}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number(e.target.value))}
        className="jk-input w-full rounded-xl px-3.5 py-2.5 font-mono text-sm"
      />
    </label>
  );
}

export function FinanceCalculators({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: FinanceToolMode;
}) {
  const { t } = useLanguage();

  // Shared flexible numeric states
  const [a, setA] = useState(() => {
    if (mode === 'mortgage') return 3500000;
    if (mode === 'loan' || mode === 'emi') return 500000;
    if (mode === 'simple-interest' || mode === 'cagr' || mode === 'inflation' || mode === 'roi') return 100000;
    if (mode === 'sip') return 5000;
    if (mode === 'savings-goal') return 1000000;
    if (mode === 'rule-of-72') return 8;
    if (mode === 'discount' || mode === 'vat' || mode === 'tip' || mode === 'split-bill') return 1500;
    if (mode === 'unit-price') return 89;
    if (mode === 'salary') return 500;
    if (mode === 'freelance-rate') return 80000;
    return 100000;
  });

  const [b, setB] = useState(() => {
    if (mode === 'mortgage') return 5.5;
    if (mode === 'loan' || mode === 'emi') return 7.5;
    if (mode === 'simple-interest') return 5;
    if (mode === 'cagr') return 220000;
    if (mode === 'sip') return 10;
    if (mode === 'inflation') return 3;
    if (mode === 'savings-goal') return 100000;
    if (mode === 'discount') return 20;
    if (mode === 'vat') return 7;
    if (mode === 'unit-price') return 500;
    if (mode === 'tip' || mode === 'split-bill') return 10;
    if (mode === 'salary') return 40;
    if (mode === 'roi') return 145000;
    if (mode === 'freelance-rate') return 15000;
    return 10;
  });

  const [c, setC] = useState(() => {
    if (mode === 'mortgage') return 30;
    if (mode === 'loan' || mode === 'emi') return 5;
    if (mode === 'simple-interest' || mode === 'cagr' || mode === 'roi') return 5;
    if (mode === 'sip' || mode === 'inflation') return 10;
    if (mode === 'savings-goal') return 10000;
    if (mode === 'discount') return 10;
    if (mode === 'unit-price') return 149;
    if (mode === 'tip' || mode === 'split-bill') return 4;
    if (mode === 'salary') return 52;
    if (mode === 'freelance-rate') return 120;
    return 5;
  });

  const [d, setD] = useState(() => {
    if (mode === 'savings-goal') return 6;
    if (mode === 'unit-price') return 1000;
    if (mode === 'freelance-rate') return 15;
    if (mode === 'mortgage') return 500000;
    return 0;
  });

  const [vatMode, setVatMode] = useState<'add' | 'remove'>('add');
  const [salaryBasis, setSalaryBasis] = useState<'hourly' | 'monthly' | 'annual'>('hourly');

  const computed = useMemo(() => {
    const cards: { label: string; value: string; accent?: boolean }[] = [];
    const details: string[] = [];

    if (mode === 'loan' || mode === 'emi' || mode === 'mortgage') {
      const principal = Math.max(0, mode === 'mortgage' ? a - d : a);
      const r = Math.max(0, b) / 100 / 12;
      const n = Math.max(1, Math.round(c * 12));
      const monthly =
        r === 0
          ? principal / n
          : (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      const totalPayment = monthly * n;
      const totalInterest = totalPayment - principal;

      cards.push(
        { label: t('ยอดผ่อนต่อเดือน', 'Monthly Payment'), value: fmt(monthly), accent: true },
        { label: t('ยอดเงินกู้สุทธิ', 'Loan Principal'), value: fmt(principal) },
        { label: t('ดอกเบี้ยรวมทั้งหมด', 'Total Interest'), value: fmt(totalInterest) },
        { label: t('ยอดชำระรวมตลอดสัญญา', 'Total Repayment'), value: fmt(totalPayment) }
      );
      details.push(`Principal: ${fmt(principal)}`, `Monthly Payment: ${fmt(monthly)}`, `Term: ${n} months @ ${b}%/yr`, `Total Interest: ${fmt(totalInterest)}`, `Total Paid: ${fmt(totalPayment)}`);
    } else if (mode === 'simple-interest') {
      const interest = (a * b * c) / 100;
      const total = a + interest;
      cards.push(
        { label: t('ดอกเบี้ยรับรวม', 'Simple Interest'), value: fmt(interest), accent: true },
        { label: t('เงินรวมปลายงวด', 'Total Amount'), value: fmt(total) },
        { label: t('ดอกเบี้ยเฉลี่ยต่อปี', 'Annual Interest'), value: fmt(c > 0 ? interest / c : 0) },
        { label: t('ดอกเบี้ยเฉลี่ยต่อเดือน', 'Monthly Interest'), value: fmt(c > 0 ? interest / (c * 12) : 0) }
      );
    } else if (mode === 'cagr') {
      const years = Math.max(0.01, c);
      const cagr = a > 0 && b > 0 ? (Math.pow(b / a, 1 / years) - 1) * 100 : 0;
      const totalPct = a > 0 ? ((b - a) / a) * 100 : 0;
      cards.push(
        { label: t('อัตราเติบโตทบต้นต่อปี (CAGR)', 'CAGR (% / yr)'), value: `${fmt(cagr)}%`, accent: true },
        { label: t('กำไร/ส่วนต่างรวม', 'Absolute Gain'), value: fmt(b - a) },
        { label: t('เติบโตสะสมทั้งหมด', 'Total Growth'), value: `${fmt(totalPct)}%` },
        { label: t('ระยะเวลา', 'Duration'), value: `${c} ${t('ปี', 'yrs')}` }
      );
    } else if (mode === 'sip') {
      const r = Math.max(0, b) / 100 / 12;
      const n = Math.max(1, Math.round(c * 12));
      const fv =
        r === 0 ? a * n : a * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
      const invested = a * n;
      cards.push(
        { label: t('มูลค่าพอร์ตปลายงวด', 'Future Value'), value: fmt(fv), accent: true },
        { label: t('เงินลงทุนรวม', 'Total Invested'), value: fmt(invested) },
        { label: t('ผลตอบแทนจากดอกเบี้ย', 'Estimated Gains'), value: fmt(fv - invested) },
        { label: t('อัตราผลตอบแทนรวม', 'Total Return'), value: `${fmt(invested > 0 ? ((fv - invested) / invested) * 100 : 0)}%` }
      );
    } else if (mode === 'inflation') {
      const futureCost = a * Math.pow(1 + b / 100, c);
      const purchasingPower = a / Math.pow(1 + b / 100, c);
      cards.push(
        { label: t(`มูลค่าเทียบเท่าในอีก ${c} ปี`, `Future Cost in ${c} yrs`), value: fmt(futureCost), accent: true },
        { label: t('อำนาจซื้อจริงของเงินวันนี้', 'Purchasing Power Left'), value: fmt(purchasingPower) },
        { label: t('ราคาสินค้าสูงขึ้น', 'Cumulative Inflation'), value: `+${fmt(((futureCost - a) / (a || 1)) * 100)}%` },
        { label: t('ส่วนต่างมูลค่า', 'Value Erosion'), value: fmt(a - purchasingPower) }
      );
    } else if (mode === 'savings-goal') {
      const target = Math.max(0, a);
      const current = Math.max(0, b);
      const monthly = Math.max(0, c);
      const r = Math.max(0, d) / 100 / 12;
      let bal = current;
      let months = 0;
      while (bal < target && months < 1200) {
        bal = bal * (1 + r) + monthly;
        months++;
        if (monthly === 0 && r === 0) break;
      }
      const reached = bal >= target;
      const yrs = Math.floor(months / 12);
      const remM = months % 12;
      cards.push(
        {
          label: t('ระยะเวลาที่ต้องใช้', 'Time to Reach Goal'),
          value: reached ? `${yrs} ${t('ปี', 'y')} ${remM} ${t('เดือน', 'm')}` : t('ไม่ถึงเป้าหมาย', 'Not reachable'),
          accent: true,
        },
        { label: t('จำนวนเดือนทั้งหมด', 'Total Months'), value: reached ? String(months) : '∞' },
        { label: t('ยอดออมเพิ่มทั้งหมด', 'Total Contributions'), value: fmt(monthly * months) },
        { label: t('ดอกเบี้ยช่วยออม', 'Interest Earned'), value: fmt(Math.max(0, bal - current - monthly * months)) }
      );
    } else if (mode === 'rule-of-72') {
      const rate = Math.max(0.01, a);
      const approx = 72 / rate;
      const exact = Math.log(2) / Math.log(1 + rate / 100);
      cards.push(
        { label: t('เวลาโตเป็น 2 เท่า (กฎเลข 72)', 'Doubling Time (Rule of 72)'), value: `${fmt(approx)} ${t('ปี', 'yrs')}`, accent: true },
        { label: t('เวลาจริงแบบแม่นยำ', 'Exact Compounding Time'), value: `${fmt(exact)} ${t('ปี', 'yrs')}` },
        { label: t('เวลาโตเป็น 4 เท่า', 'Quadruple Time (4×)'), value: `${fmt(exact * 2)} ${t('ปี', 'yrs')}` },
        { label: t('ผลตอบแทนต่อปี', 'Annual Return Rate'), value: `${rate}%` }
      );
    } else if (mode === 'discount') {
      const after1 = a * (1 - b / 100);
      const finalPrice = after1 * (1 - c / 100);
      const saved = a - finalPrice;
      const effectivePct = a > 0 ? (saved / a) * 100 : 0;
      cards.push(
        { label: t('ราคาสุทธิหลังลด', 'Final Sale Price'), value: fmt(finalPrice), accent: true },
        { label: t('ประหยัดไปทั้งหมด', 'Total Savings'), value: fmt(saved) },
        { label: t('ส่วนลดสุทธิเทียบเท่า', 'Effective Discount'), value: `${fmt(effectivePct)}%` },
        { label: t('หลังลดต่อแรก', 'After 1st Discount'), value: fmt(after1) }
      );
    } else if (mode === 'vat') {
      const rate = b / 100;
      const net = vatMode === 'add' ? a : a / (1 + rate);
      const tax = vatMode === 'add' ? a * rate : a - net;
      const gross = vatMode === 'add' ? a + tax : a;
      cards.push(
        { label: t('ราคารวมภาษี (Gross)', 'Total Inc. Tax'), value: fmt(gross), accent: true },
        { label: t('ราคาก่อนภาษี (Net)', 'Net Price (Excl. Tax)'), value: fmt(net) },
        { label: t(`ภาษี (${b}%)`, `Tax Amount (${b}%)`), value: fmt(tax) },
        { label: t('โหมดคำนวณ', 'Mode'), value: vatMode === 'add' ? t('บวกเพิ่ม VAT', 'Add Tax') : t('ถอด VAT ออก', 'Remove Tax') }
      );
    } else if (mode === 'unit-price') {
      const unitA = b > 0 ? a / b : 0;
      const unitB = d > 0 ? c / d : 0;
      const winner =
        unitA === unitB
          ? t('คุ้มค่าเท่ากัน', 'Equal Value')
          : unitA < unitB
            ? t('แพ็ก A คุ้มกว่า!', 'Pack A is Cheaper!')
            : t('แพ็ก B คุ้มกว่า!', 'Pack B is Cheaper!');
      const diffPct =
        Math.max(unitA, unitB) > 0
          ? (Math.abs(unitA - unitB) / Math.max(unitA, unitB)) * 100
          : 0;
      cards.push(
        { label: t('ผลสรุปความคุ้มค่า', 'Better Value'), value: winner, accent: true },
        { label: t('ราคาต่อหน่วย แพ็ก A', 'Pack A Unit Price'), value: fmt(unitA, 4) },
        { label: t('ราคาต่อหน่วย แพ็ก B', 'Pack B Unit Price'), value: fmt(unitB, 4) },
        { label: t('ประหยัดกว่า', 'Savings Difference'), value: `${fmt(diffPct)}%` }
      );
    } else if (mode === 'tip' || mode === 'split-bill') {
      const people = Math.max(1, Math.round(c));
      const tipAmt = a * (b / 100);
      const total = a + tipAmt;
      cards.push(
        { label: t('จ่ายเฉลี่ยต่อคน', 'Total Per Person'), value: fmt(total / people), accent: true },
        { label: t('ยอดรวมทั้งหมด', 'Grand Total'), value: fmt(total) },
        { label: t(`ทิป (${b}%)`, `Tip (${b}%)`), value: fmt(tipAmt) },
        { label: t('ทิปต่อคน', 'Tip Per Person'), value: fmt(tipAmt / people) }
      );
    } else if (mode === 'salary') {
      const hrsPerWeek = Math.max(1, b);
      const weeksPerYear = Math.max(1, c);
      let annual = 0;
      if (salaryBasis === 'hourly') annual = a * hrsPerWeek * weeksPerYear;
      else if (salaryBasis === 'monthly') annual = a * 12;
      else annual = a;
      const monthly = annual / 12;
      const weekly = annual / weeksPerYear;
      const daily = weekly / 5;
      const hourly = weekly / hrsPerWeek;
      cards.push(
        { label: t('รายได้ต่อปี', 'Annual'), value: fmt(annual), accent: true },
        { label: t('รายได้ต่อเดือน', 'Monthly'), value: fmt(monthly) },
        { label: t('รายได้ต่อวัน (5 วัน/สัปดาห์)', 'Daily'), value: fmt(daily) },
        { label: t('รายได้ต่อชั่วโมง', 'Hourly'), value: fmt(hourly) }
      );
    } else if (mode === 'roi') {
      const netProfit = b - a;
      const roi = a > 0 ? (netProfit / a) * 100 : 0;
      const years = Math.max(0.01, c);
      const annualized = a > 0 && b > 0 ? (Math.pow(b / a, 1 / years) - 1) * 100 : 0;
      cards.push(
        { label: t('อัตราผลตอบแทน (ROI)', 'Total ROI'), value: `${fmt(roi)}%`, accent: true },
        { label: t('กำไร / ขาดทุนสุทธิ', 'Net Profit'), value: fmt(netProfit) },
        { label: t('ผลตอบแทนเฉลี่ยต่อปี', 'Annualized ROI'), value: `${fmt(annualized)}%` },
        { label: t('ระยะเวลาลงทุน', 'Holding Period'), value: `${c} ${t('ปี', 'yrs')}` }
      );
    } else if (mode === 'freelance-rate') {
      const monthlyGoal = a;
      const monthlyCosts = b;
      const billableHours = Math.max(1, c);
      const taxRate = Math.max(0, Math.min(80, d)) / 100;
      const grossNeeded = (monthlyGoal + monthlyCosts) / (1 - taxRate);
      const hourlyRate = grossNeeded / billableHours;
      const dayRate = hourlyRate * 8;
      cards.push(
        { label: t('เรทค่าจ้างต่อชั่วโมงที่แนะนำ', 'Recommended Hourly Rate'), value: fmt(hourlyRate), accent: true },
        { label: t('เรทค่าจ้างต่อวัน (8 ชม.)', 'Recommended Day Rate'), value: fmt(dayRate) },
        { label: t('รายได้ขั้นต้นที่ต้องทำ/เดือน', 'Required Monthly Gross'), value: fmt(grossNeeded) },
        { label: t('กันสำรองภาษีต่อเดือน', 'Monthly Tax Reserve'), value: fmt(grossNeeded * taxRate) }
      );
    }

    const summaryText =
      details.length > 0
        ? details.join('\n')
        : cards.map((item) => `${item.label}: ${item.value}`).join('\n');

    return { cards, summaryText };
  }, [mode, a, b, c, d, vatMode, salaryBasis, t]);

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={t('ข้อมูลการคำนวณ', 'Inputs')}
      outputTitle={t('ผลลัพธ์การคำนวณ', 'Results')}
      outputValue={computed.summaryText}
      downloadFilename={`${tool.slug}-result.txt`}
      toolbar={
        mode === 'vat' ? (
          <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
            <button
              type="button"
              onClick={() => setVatMode('add')}
              className={`rounded-md px-3 py-1 text-xs font-semibold ${
                vatMode === 'add' ? 'jk-btn-primary' : 'text-[var(--ink-3)]'
              }`}
            >
              {t('บวก VAT เพิ่ม (+Tax)', 'Add Tax')}
            </button>
            <button
              type="button"
              onClick={() => setVatMode('remove')}
              className={`rounded-md px-3 py-1 text-xs font-semibold ${
                vatMode === 'remove' ? 'jk-btn-primary' : 'text-[var(--ink-3)]'
              }`}
            >
              {t('ถอด VAT ออก (-Tax)', 'Remove Tax')}
            </button>
          </div>
        ) : mode === 'salary' ? (
          <div className="inline-flex rounded-lg border border-[var(--edge)] bg-[var(--field)] p-0.5">
            {(
              [
                { id: 'hourly', th: 'ป้อนรายชั่วโมง', en: 'Hourly' },
                { id: 'monthly', th: 'ป้อนรายเดือน', en: 'Monthly' },
                { id: 'annual', th: 'ป้อนรายปี', en: 'Annual' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSalaryBasis(opt.id)}
                className={`rounded-md px-3 py-1 text-xs font-semibold ${
                  salaryBasis === opt.id ? 'jk-btn-primary' : 'text-[var(--ink-3)]'
                }`}
              >
                {t(opt.th, opt.en)}
              </button>
            ))}
          </div>
        ) : undefined
      }
      leftPane={
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {(mode === 'loan' || mode === 'emi' || mode === 'mortgage') && (
            <>
              <NumField
                label={mode === 'mortgage' ? t('ราคาบ้าน', 'Home Price') : t('วงเงินกู้', 'Loan Amount')}
                value={a}
                onChange={setA}
                step={10000}
                min={0}
              />
              {mode === 'mortgage' && (
                <NumField label={t('เงินดาวน์', 'Down Payment')} value={d} onChange={setD} step={10000} min={0} />
              )}
              <NumField label={t('อัตราดอกเบี้ยต่อปี (%)', 'Annual Interest Rate (%)')} value={b} onChange={setB} step={0.25} min={0} />
              <NumField label={t('ระยะเวลาผ่อน (ปี)', 'Loan Term (Years)')} value={c} onChange={setC} min={1} />
            </>
          )}
          {mode === 'simple-interest' && (
            <>
              <NumField label={t('เงินต้น', 'Principal')} value={a} onChange={setA} step={1000} min={0} />
              <NumField label={t('อัตราดอกเบี้ยต่อปี (%)', 'Annual Rate (%)')} value={b} onChange={setB} step={0.25} min={0} />
              <NumField label={t('ระยะเวลา (ปี)', 'Time (Years)')} value={c} onChange={setC} step={0.5} min={0} />
            </>
          )}
          {mode === 'cagr' && (
            <>
              <NumField label={t('มูลค่าเริ่มต้น', 'Beginning Value')} value={a} onChange={setA} step={1000} min={1} />
              <NumField label={t('มูลค่าปลายงวด', 'Ending Value')} value={b} onChange={setB} step={1000} min={1} />
              <NumField label={t('จำนวนปี', 'Number of Years')} value={c} onChange={setC} step={0.5} min={0.1} />
            </>
          )}
          {mode === 'sip' && (
            <>
              <NumField label={t('เงินลงทุนต่อเดือน (DCA/SIP)', 'Monthly Investment')} value={a} onChange={setA} step={500} min={0} />
              <NumField label={t('ผลตอบแทนคาดหวังต่อปี (%)', 'Expected Annual Return (%)')} value={b} onChange={setB} step={0.5} min={0} />
              <NumField label={t('ระยะเวลาลงทุน (ปี)', 'Investment Period (Years)')} value={c} onChange={setC} min={1} />
            </>
          )}
          {mode === 'inflation' && (
            <>
              <NumField label={t('จำนวนเงินปัจจุบัน', 'Current Amount')} value={a} onChange={setA} step={1000} min={0} />
              <NumField label={t('อัตราเงินเฟ้อต่อปี (%)', 'Annual Inflation Rate (%)')} value={b} onChange={setB} step={0.25} min={0} />
              <NumField label={t('จำนวนปี', 'Years')} value={c} onChange={setC} min={1} />
            </>
          )}
          {mode === 'savings-goal' && (
            <>
              <NumField label={t('เป้าหมายเงินเก็บ', 'Savings Target')} value={a} onChange={setA} step={10000} min={0} />
              <NumField label={t('เงินออมที่มีอยู่แล้ว', 'Current Savings')} value={b} onChange={setB} step={5000} min={0} />
              <NumField label={t('ออมเพิ่มต่อเดือน', 'Monthly Contribution')} value={c} onChange={setC} step={500} min={0} />
              <NumField label={t('ผลตอบแทนต่อปี (%)', 'Annual Return (%)')} value={d} onChange={setD} step={0.5} min={0} />
            </>
          )}
          {mode === 'rule-of-72' && (
            <NumField label={t('อัตราผลตอบแทนต่อปี (%)', 'Annual Return Rate (%)')} value={a} onChange={setA} step={0.5} min={0.1} />
          )}
          {mode === 'discount' && (
            <>
              <NumField label={t('ราคาเต็มก่อนลด', 'Original Price')} value={a} onChange={setA} step={50} min={0} />
              <NumField label={t('ส่วนลดต่อที่ 1 (%)', '1st Discount (%)')} value={b} onChange={setB} min={0} />
              <NumField label={t('ส่วนลดเพิ่มต่อที่ 2 (%)', 'Extra Stacked Discount (%)')} value={c} onChange={setC} min={0} />
            </>
          )}
          {mode === 'vat' && (
            <>
              <NumField
                label={vatMode === 'add' ? t('ราคาก่อน VAT', 'Net Price') : t('ราคารวม VAT แล้ว', 'Gross Price (Inc. Tax)')}
                value={a}
                onChange={setA}
                step={50}
                min={0}
              />
              <NumField label={t('อัตราภาษี VAT/GST (%)', 'Tax Rate (%)')} value={b} onChange={setB} step={0.5} min={0} />
            </>
          )}
          {mode === 'unit-price' && (
            <div className="grid grid-cols-2 gap-3">
              <NumField label={t('แพ็ก A: ราคา', 'Pack A: Price')} value={a} onChange={setA} />
              <NumField label={t('แพ็ก A: ปริมาณ (กรัม/มล./ชิ้น)', 'Pack A: Quantity')} value={b} onChange={setB} />
              <NumField label={t('แพ็ก B: ราคา', 'Pack B: Price')} value={c} onChange={setC} />
              <NumField label={t('แพ็ก B: ปริมาณ (กรัม/มล./ชิ้น)', 'Pack B: Quantity')} value={d} onChange={setD} />
            </div>
          )}
          {(mode === 'tip' || mode === 'split-bill') && (
            <>
              <NumField label={t('ยอดบิลค่าอาหาร', 'Bill Subtotal')} value={a} onChange={setA} step={50} min={0} />
              <NumField label={t('ทิป / Service Charge (%)', 'Tip (%)')} value={b} onChange={setB} min={0} />
              <NumField label={t('จำนวนคนหาร', 'Number of People')} value={c} onChange={setC} min={1} />
            </>
          )}
          {mode === 'salary' && (
            <>
              <NumField label={t('จำนวนเงินรายได้', 'Pay Amount')} value={a} onChange={setA} step={100} min={0} />
              <NumField label={t('ชั่วโมงทำงานต่อสัปดาห์', 'Hours per Week')} value={b} onChange={setB} min={1} />
              <NumField label={t('สัปดาห์ทำงานต่อปี', 'Weeks per Year')} value={c} onChange={setC} min={1} />
            </>
          )}
          {mode === 'roi' && (
            <>
              <NumField label={t('เงินลงทุนเริ่มต้น', 'Initial Investment')} value={a} onChange={setA} step={1000} min={1} />
              <NumField label={t('มูลค่าที่ได้รับกลับคืน', 'Final Value Returned')} value={b} onChange={setB} step={1000} min={0} />
              <NumField label={t('ระยะเวลา (ปี)', 'Holding Period (Years)')} value={c} onChange={setC} step={0.5} min={0.1} />
            </>
          )}
          {mode === 'freelance-rate' && (
            <>
              <NumField label={t('เป้ารายได้สุทธิต่อเดือน', 'Target Net Monthly Income')} value={a} onChange={setA} step={5000} min={0} />
              <NumField label={t('ค่าใช้จ่ายอุปกรณ์/ซอฟต์แวร์ต่อเดือน', 'Monthly Business Expenses')} value={b} onChange={setB} step={1000} min={0} />
              <NumField label={t('ชั่วโมงทำงานที่คิดเงินได้ต่อเดือน', 'Billable Hours / Month')} value={c} onChange={setC} min={1} />
              <NumField label={t('อัตราภาษีที่คาดการณ์ (%)', 'Estimated Tax Rate (%)')} value={d} onChange={setD} min={0} />
            </>
          )}
        </div>
      }
      rightPane={
        <div className="flex flex-1 flex-col justify-center gap-3 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {computed.cards.map((card) => (
              <div
                key={card.label}
                className={
                  card.accent
                    ? 'hub-hero rounded-2xl p-4 sm:col-span-2'
                    : 'rounded-xl border border-[var(--edge)] bg-[var(--field)] p-4'
                }
              >
                <div className="text-xs font-medium text-[var(--ink-3)]">
                  {card.label}
                </div>
                <div
                  className={`mt-1 font-mono font-extrabold text-[var(--ink)] ${
                    card.accent ? 'text-2xl sm:text-3xl' : 'text-lg'
                  }`}
                >
                  {card.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      }
    />
  );
}
