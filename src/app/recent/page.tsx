import type { Metadata } from 'next';
import { RecentPageClient } from '@/components/pages/RecentPageClient';

export const metadata: Metadata = {
  title: 'ใช้งานล่าสุด (Recent) — Tino Kit',
  description: 'ประวัติเครื่องมือและไฟล์ที่คุณเปิดใช้งานล่าสุดในเครื่องนี้',
};

export default function RecentPage() {
  return <RecentPageClient />;
}
