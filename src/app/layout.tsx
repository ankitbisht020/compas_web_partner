import type { Metadata } from 'next';
import { Libre_Caslon_Text, Plus_Jakarta_Sans } from 'next/font/google';

import { Providers } from '@/components/providers';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({ variable: '--font-jakarta', subsets: ['latin'] });
const caslon = Libre_Caslon_Text({ variable: '--font-caslon', subsets: ['latin'], weight: '700' });

export const metadata: Metadata = {
  title: { default: 'Compass for Organisers', template: '%s · Compass for Organisers' },
  description: 'List your group trips, manage departures and travellers, and get paid on time.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en-IN" className={`${jakarta.variable} ${caslon.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
