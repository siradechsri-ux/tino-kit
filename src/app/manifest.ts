import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Tino Kit — ชุดเครื่องมือ 100% Client-Side (TH / EN)',
    short_name: 'Tino Kit',
    description:
      'ศูนย์รวม 368+ เครื่องมือจัดการข้อมูล นักพัฒนา ข้อความ ยูทิลิตี้ และความปลอดภัย ทำงานในเครื่อง 100%',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#161513',
    theme_color: '#161513',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
