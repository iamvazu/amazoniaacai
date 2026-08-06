import type { Metadata, Viewport } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';
import { BRAND } from '@/data/menuData';
import { Analytics } from "@vercel/analytics/next";

/* -------------------------------------------------------------------------- */
/*  Fonts — exposed as CSS variables consumed by tailwind.config.js            */
/* -------------------------------------------------------------------------- */

const sans = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const display = Outfit({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800', '900'],
  variable: '--font-display',
  display: 'swap',
});

/* -------------------------------------------------------------------------- */
/*  Metadata                                                                   */
/* -------------------------------------------------------------------------- */

const siteUrl = 'https://amazoniaacai.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND.name} — ${BRAND.tagline}`,
    template: `%s · ${BRAND.name}`,
  },
  description:
    'Wild-harvested organic açaí from Pará, Brazil, layered the authentic Brazilian way with Leite Ninho, Leite Condensado and Nutella. 16 oz $16 / 32 oz $32. A mobile van serving San Francisco to San José, with corporate catering across the Bay Area.',
  keywords: [
    'açaí San Francisco',
    'açaí San Jose',
    'acai bowl Bay Area',
    'açaí truck Bay Area',
    'Brazilian açaí',
    'wild harvested açaí',
    'Bay Area catering',
    'corporate açaí catering',
    'Leite Ninho',
    'paçoca',
    'superfood bowl Peninsula',
  ],
  authors: [{ name: BRAND.name }],
  openGraph: {
    type: 'website',
    url: siteUrl,
    siteName: BRAND.name,
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      'Authentic wild-harvested Brazilian açaí, layered — not just topped. 16 oz $16 · 32 oz $32. Find the van from San Francisco to San José.',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: `${BRAND.name} — ${BRAND.tagline}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      'Wild-harvested Brazilian açaí, served from a van across the Bay Area. Catering available.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#0a0f0d',
  width: 'device-width',
  initialScale: 1,
  // Never block zoom — WCAG 1.4.4. 5x is plenty of headroom.
  maximumScale: 5,
  userScalable: true,
  // Lets the page paint behind the notch / home indicator; every fixed element
  // then pads itself back out with env(safe-area-inset-*).
  viewportFit: 'cover',
};

/* -------------------------------------------------------------------------- */
/*  Root layout                                                                */
/* -------------------------------------------------------------------------- */

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body className="bg-ink text-cream">
        {/* Skip link for keyboard users — the fixed canvas swallows focus otherwise. */}
        <a
          href="#menu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200]
                     focus:rounded-full focus:bg-toucan focus:px-5 focus:py-2 focus:text-sm
                     focus:font-bold focus:text-ink"
        >
          Skip to menu
        </a>

        {children}
        <Analytics />

        {/* Local business structured data for SF search visibility. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              // Mobile operation — no fixed storefront, so we describe a service
              // area rather than a street address.
              '@type': 'FoodEstablishment',
              name: BRAND.name,
              servesCuisine: 'Brazilian',
              priceRange: '$$',
              url: siteUrl,
              logo: `${siteUrl}/logo.png`,
              image: `${siteUrl}/og-image.png`,
              email: BRAND.email,
              telephone: BRAND.phone,
              sameAs: [BRAND.instagramUrl],
              areaServed: [
                { '@type': 'City', name: 'San Francisco' },
                { '@type': 'City', name: 'San Mateo' },
                { '@type': 'City', name: 'Palo Alto' },
                { '@type': 'City', name: 'San Jose' },
              ],
              hasMenu: {
                '@type': 'Menu',
                hasMenuSection: {
                  '@type': 'MenuSection',
                  name: 'Açaí Bowls',
                  hasMenuItem: [
                    {
                      '@type': 'MenuItem',
                      name: 'Regular Açaí Bowl (16 oz)',
                      offers: { '@type': 'Offer', price: '16.00', priceCurrency: 'USD' },
                    },
                    {
                      '@type': 'MenuItem',
                      name: 'Large Açaí Bowl (32 oz)',
                      offers: { '@type': 'Offer', price: '32.00', priceCurrency: 'USD' },
                    },
                  ],
                },
              },
            }),
          }}
        />
      </body>
    </html>
  );
}
