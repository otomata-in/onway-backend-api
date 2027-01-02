import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { DealerShell } from '../../components/dealers/DealerShell';

export const metadata: Metadata = {
  title: 'Sell-Ox Dealers',
  description: 'Invite dealers to Sell-Ox and collect their catalogs',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' };

export default function DealersLayout({ children }: { readonly children: ReactNode }) {
  return <DealerShell>{children}</DealerShell>;
}
