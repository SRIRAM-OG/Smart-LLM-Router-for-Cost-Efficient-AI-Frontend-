import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Smart LLM Router for Cost-Efficient AI',
  description:
    'Interactive 3D dashboard and per-turn model router explorer comparing small vs. larger local LLMs and MTRouter multi-turn benchmarks on ScienceWorld and HLE.',
  openGraph: {
    title: 'Smart LLM Router for Cost-Efficient AI',
    description:
      'Interactive 3D dashboard and per-turn model router explorer comparing small vs. larger local LLMs and MTRouter multi-turn benchmarks on ScienceWorld and HLE.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Smart LLM Router for Cost-Efficient AI',
    description:
      'Interactive 3D dashboard and per-turn model router explorer comparing small vs. larger local LLMs and MTRouter multi-turn benchmarks on ScienceWorld and HLE.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen overflow-x-hidden" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
