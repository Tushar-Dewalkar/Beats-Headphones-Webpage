import type { Metadata } from 'next';
import { Poppins, Space_Grotesk } from 'next/font/google';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Beats × boAt Flagship Audio Store | Wireless Headphones, TWS & Wearables',
  description:
    'Full-stack dynamic audio flagship storefront featuring wireless ANC headphones, Airdopes TWS earbuds, PartyPal speakers, smartwatches, cart & checkout, client order tracking, and admin catalog management.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${poppins.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen antialiased selection:bg-[#ff1f44]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
