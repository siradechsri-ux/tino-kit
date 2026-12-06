import type { Metadata } from 'next';
import { PrivacyPageClient } from '@/components/pages/PrivacyPageClient';

export const metadata: Metadata = {
  title: 'ศูนย์ความเป็นส่วนตัว (Privacy Center) — Tino Kit',
  description: 'ตรวจสอบการทำงานแบบ 100% Client-Side ความสามารถเบราว์เซอร์ และโควต้าพื้นที่จัดเก็บในเครื่อง',
};

export default function PrivacyPage() {
  return <PrivacyPageClient />;
}
