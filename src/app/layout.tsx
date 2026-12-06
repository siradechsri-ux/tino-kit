import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Noto_Sans_Thai } from 'next/font/google';
import { Navbar } from '@/components/layout/Navbar';
import { CommandModal } from '@/components/layout/CommandModal';
import { ShortcutsModal } from '@/components/layout/ShortcutsModal';
import './globals.css';

const notoSansThai = Noto_Sans_Thai({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-noto-thai',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Tino Kit — ศูนย์รวม 368+ เครื่องมือ 100% Client-Side (TH / EN)',
  description:
    'ศูนย์รวมเครื่องมือจัดการข้อมูล นักพัฒนา ข้อความ ยูทิลิตี้ และความปลอดภัย ครบทั้ง 13 หมวด ประมวลผลบนเบราว์เซอร์ 100% ไม่มีการอัปโหลดไฟล์ขึ้นเซิร์ฟเวอร์',
  manifest: '/manifest.webmanifest',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      data-theme="dark"
      suppressHydrationWarning
      className={`${notoSansThai.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[var(--paper)] text-[var(--ink)] selection:bg-[var(--cat)] selection:text-[var(--on-cat)]">
        <CommandModal />
        <ShortcutsModal />
        <Navbar>{children}</Navbar>
      </body>
    </html>
  );
}
