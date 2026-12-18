import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { text } from '../../../../../packages/i18n/src/content';
import '../../site.css';

export const metadata: Metadata = {
  title: text.ru.title,
  description: text.ru.desc,
  robots: { index: false }, // klinika maʼlumoti toʻlguncha
  icons: { icon: '/favicon.svg' },
};
export const viewport: Viewport = { themeColor: '#124E8C' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ru"><body>{children}</body></html>;
}
