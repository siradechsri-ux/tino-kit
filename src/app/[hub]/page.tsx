import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HUB_META, HUB_ORDER, isValidHub } from '@/data/hubs';
import { HubDashboard } from '@/components/dashboard/HubDashboard';

interface HubPageProps {
  params: Promise<{ hub: string }>;
}

export function generateStaticParams() {
  return HUB_ORDER.map((hub) => ({ hub }));
}

export async function generateMetadata({
  params,
}: HubPageProps): Promise<Metadata> {
  const { hub } = await params;
  if (!isValidHub(hub)) {
    return { title: 'ไม่พบหมวดหมู่ — Tino Kit' };
  }
  const meta = HUB_META[hub];
  const titleLabel = meta.nameTh.includes(meta.nameEn)
    ? meta.nameTh
    : `${meta.nameTh} (${meta.nameEn})`;
  return {
    title: `${titleLabel} — Tino Kit`,
    description: meta.subtitleTh,
  };
}

export default async function DynamicHubPage({ params }: HubPageProps) {
  const { hub } = await params;
  if (!isValidHub(hub)) {
    notFound();
  }
  return <HubDashboard hub={hub} />;
}
