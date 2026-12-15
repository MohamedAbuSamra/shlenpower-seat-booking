import type { Metadata } from 'next';
import {
  Bricolage_Grotesque,
  IBM_Plex_Sans_Arabic,
  Noto_Kufi_Arabic,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import { publicEnv } from '@/lib/env';
import './globals.css';

const displayEn = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-display-en',
  weight: ['600', '700', '800'],
  display: 'swap',
});

const bodyEn = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-body-en',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const displayAr = Noto_Kufi_Arabic({
  subsets: ['arabic'],
  variable: '--font-display-ar',
  weight: ['600', '700'],
  display: 'swap',
});

const bodyAr = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  variable: '--font-body-ar',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Shlenpower · Seat Booking',
  description: `Hold and book seats for ${publicEnv.eventName}`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${displayEn.variable} ${bodyEn.variable} ${displayAr.variable} ${bodyAr.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
