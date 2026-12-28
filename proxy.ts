import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isMarkdownPreferred, rewritePath } from 'fumadocs-core/negotiation';
import { docsContentRoute, docsRoute } from '@/lib/shared';

const docsPattern = docsRoute === '/' ? '/{*path}' : `${docsRoute}{/*path}`;
const suffixPattern = docsRoute === '/' ? '/{*path}.md' : `${docsRoute}{/*path}.md`;

const { rewrite: rewriteDocs } = rewritePath(docsPattern, `${docsContentRoute}{/*path}/content.md`);
const { rewrite: rewriteSuffix } = rewritePath(
  suffixPattern,
  `${docsContentRoute}{/*path}/content.md`,
);

const RESERVED_PREFIXES = [
  '/api',
  '/_next',
  '/llms',
  '/llms-full',
  '/og',
  '/favicon',
  '/icon',
  '/apple-icon',
  '/robots',
  '/sitemap',
];

function isReserved(pathname: string) {
  return RESERVED_PREFIXES.some(
    (prefix) =>
      pathname === prefix || pathname.startsWith(`${prefix}/`) || pathname.startsWith(`${prefix}.`),
  );
}

export default function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === '/' || isReserved(pathname)) return NextResponse.next();

  const result = rewriteSuffix(pathname);
  if (result) {
    return NextResponse.rewrite(new URL(result, request.nextUrl));
  }

  if (isMarkdownPreferred(request)) {
    const result = rewriteDocs(pathname);

    if (result) {
      return NextResponse.rewrite(new URL(result, request.nextUrl), {
        // this URL has two representations, selected by `Accept`
        headers: { Vary: 'Accept' },
      });
    }
  }

  // The HTML representation also depends on `Accept`; keep caches honest.
  return NextResponse.next({ headers: { Vary: 'Accept' } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|svg|ico|css|js|woff2)$).*)'],
};
