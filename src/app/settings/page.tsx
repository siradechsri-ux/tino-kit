import type { Metadata } from 'next';
import { SettingsPageClient } from '@/components/pages/SettingsPageClient';

export const metadata: Metadata = {
  title: 'ตั้งค่าระบบ (Settings) — Tino Kit',
  description: 'ตั้งค่าธีม มืด/สว่าง/ตามระบบ ภาษาไทย/อังกฤษ แถบเมนู และข้อมูลในเครื่อง',
};

export default function SettingsPage() {
  return <SettingsPageClient />;
}
