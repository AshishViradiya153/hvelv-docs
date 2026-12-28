import Link from 'next/link';
import type { Metadata } from 'next';

import { DocsHeader } from '@/components/DocsHeader';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'Find the Hvelv guide, API operation, or troubleshooting page you need.',
};

const startingPoints = [
  {
    href: '/getting-started/introduction',
    title: 'Introduction',
    description: 'Start with the product overview and first-run path.',
  },
  {
    href: '/sharing/create-a-link',
    title: 'Create a link',
    description: 'Share a document or data room with controlled access.',
  },
  {
    href: '/api-reference',
    title: 'API reference',
    description: 'Browse the v1 endpoints and guides.',
  },
  {
    href: '/troubleshooting',
    title: 'Troubleshooting',
    description: 'Match a symptom to a resolution.',
  },
];

export default function NotFound() {
  return (
    <>
      <DocsHeader />
      <main id="nd-page" className="mx-auto w-full max-w-2xl px-6 py-20">
        <p className="text-sm font-medium text-fd-muted-foreground">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fd-foreground">
          Page not found
        </h1>
        <p className="mt-3 text-base leading-7 text-fd-muted-foreground">
          The page may have moved or the URL may contain a typo. Search from the header, or start
          from one of these pages.
        </p>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          {startingPoints.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg border border-fd-border p-4 transition-colors hover:border-fd-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary"
            >
              <span className="block font-medium text-fd-foreground">{item.title}</span>
              <span className="mt-1 block text-sm text-fd-muted-foreground">
                {item.description}
              </span>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
