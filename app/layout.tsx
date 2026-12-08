import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { RootProvider } from 'fumadocs-ui/provider/next';
import './global.css';
import { appName, siteUrl } from '@/lib/config';

const googleSans = localFont({
  src: [
    {
      path: './fonts/google-sans-latin-normal.woff2',
      weight: '400 700',
      style: 'normal',
    },
    {
      path: './fonts/google-sans-latin-italic.woff2',
      weight: '400 700',
      style: 'italic',
    },
  ],
  variable: '--font-google-sans',
  display: 'swap',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: appName,
    template: `%s | ${appName}`,
  },
  description: 'Hvelv guides, storage setup, security, API reference, and webhooks.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={googleSans.variable}
      suppressHydrationWarning
    >
      <body className="flex flex-col min-h-screen">
        <RootProvider theme={{ defaultTheme: 'light', enableSystem: true }}>
          {children}
        </RootProvider>
      </body>
    </html>
  );
}
