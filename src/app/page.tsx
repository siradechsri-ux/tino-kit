import type { Metadata } from 'next';
import { HomeDashboard } from '@/components/dashboard/HomeDashboard';

export const metadata: Metadata = {
  title: 'หน้าหลัก (Dashboard) — Tino Kit',
  description:
    'ศูนย์รวม 368+ เครื่องมือจัดการข้อมูล นักพัฒนา ข้อความ ยูทิลิตี้ และความปลอดภัย พร้อม Universal Drop ประมวลผลในเบราว์เซอร์ 100%',
};

export default function HomePage() {
  return <HomeDashboard />;
}
