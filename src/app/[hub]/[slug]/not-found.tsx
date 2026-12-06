import Link from 'next/link';
import { ArrowLeft, SearchX } from 'lucide-react';

export default function ToolNotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="jk-card mb-4 flex h-14 w-14 items-center justify-center text-[var(--ink-3)]">
        <SearchX className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
        ไม่พบเครื่องมือที่ต้องการ
      </h1>
      <p className="mt-2 text-sm text-[var(--ink-3)]">
        ยังไม่มีเครื่องมือนี้ใน{' '}
        <code className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink-2)]">
          toolsRegistry.ts
        </code>
      </p>
      <Link
        href="/data"
        className="jk-btn-primary mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        กลับหน้าหลัก
      </Link>
    </div>
  );
}
