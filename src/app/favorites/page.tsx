import type { Metadata } from 'next';
import { FavoritesPageClient } from '@/components/pages/FavoritesPageClient';

export const metadata: Metadata = {
  title: 'รายการโปรด (Favorites) — Tino Kit',
  description: 'รวมเครื่องมือที่คุณติดดาวจากทุกหมวดหมู่ไว้ในหน้าเดียว',
};

export default function FavoritesPage() {
  return <FavoritesPageClient />;
}
