import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { RootProvider } from 'fumadocs-ui/provider/next';
import './global.css';
import { SpeedInsights } from '@vercel/speed-insights/next';

import { FeedbackWidget } from '@/components/feedback-widget';
import { appName, siteUrl } from '@/lib/config';

// Split calls so only the normal face is preloaded (next/font preload is
// per-call, not per-src): most pages never render italic, and the 13 KB
// italic file otherwise competes with LCP resources on every page.
const googleSans = localFont({
  src: [
    {
      path: './fonts/google-sans-latin-normal.woff2',
      weight: '400 700',
      style: 'normal',
    },
  ],
  variable: '--font-google-sans',
  display: 'swap',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
});

const googleSansItalic = localFont({
  src: [
    {
      path: './fonts/google-sans-latin-italic.woff2',
      weight: '400 700',
      style: 'italic',
    },
  ],
  variable: '--font-google-sans-italic',
  display: 'swap',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: appName,
    template: `%s | ${appName}`,
  },
  description: 'Hvelv guides, storage setup, security, API reference, and webhooks.',
  openGraph: {
    siteName: 'Hvelv',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    site: '@hvelv',
    creator: '@hvelv',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
  },
  manifest: '/site.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#080b12',
};

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${googleSans.variable} ${googleSansItalic.variable}`}
      suppressHydrationWarning
    >
      <body className="flex flex-col min-h-screen">
        <RootProvider theme={{ defaultTheme: 'light', enableSystem: true }}>
          {children}
          {/* The Organization entity is defined once on www.hvelv.io (#org);
              this WebSite node references it as publisher. Per-page
              TechArticles point isPartOf here. */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'WebSite',
                '@id': `${siteUrl}/#site`,
                url: siteUrl,
                name: appName,
                inLanguage: 'en',
                publisher: { '@id': 'https://www.hvelv.io/#org' },
              }).replace(/</g, '\\u003c'),
            }}
          />
          <FeedbackWidget />
          <SpeedInsights />
        </RootProvider>
      </body>
    </html>
  );
}
