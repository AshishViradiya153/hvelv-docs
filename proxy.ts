import { NextRequest, NextResponse } from 'next/server';
import { isMarkdownPreferred, rewritePath } from 'fumadocs-core/negotiation';
import { docsContentRoute, docsRoute } from '@/lib/shared';

const docsPattern = docsRoute === '/' ? '/{*path}' : `${docsRoute}{/*path}`;
const suffixPattern = docsRoute === '/' ? '/{*path}.md' : `${docsRoute}{/*path}.md`;

const { rewrite: rewriteDocs } = rewritePath(
  docsPattern,
  `${docsContentRoute}{/*path}/content.md`,
);
const { rewrite: rewriteSuffix } = rewritePath(
  suffixPattern,
  `${docsContentRoute}{/*path}/content.md`,
);

const RESERVED_PREFIXES = [
  '/api',
  '/_next',
  '/llms',
  '/og',
  '/favicon',
  '/icon',
  '/apple-icon',
  '/robots',
  '/sitemap',
  // Static file in public/: must not be caught by the `.md` suffix rewrite.
  '/AGENTS',
];

function isReserved(pathname: string) {
  return RESERVED_PREFIXES.some(
    (prefix) =>
      pathname === prefix ||
      pathname.startsWith(`${prefix}/`) ||
      pathname.startsWith(`${prefix}.`),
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

  return NextResponse.next();
}

// Keep the proxy off routes that never need negotiation (API, static
// assets, OG/llms routes, robots/sitemap, public files) instead of paying
// a proxy invocation on every request. The in-function reserved check
// above stays as defence-in-depth.
export const config = {
  matcher: [
    '/((?!api(?:/|$)|_next/(?:static|image)/|og(?:/|$)|llms(?:\\.|/|-|$)|AGENTS\\.md|favicon\\.ico|robots\\.txt|sitemap\\.xml|icon(?:/|$)|apple-icon(?:/|$)|.*\\.(?:svg|png|jpg|jpeg|webp|avif|gif|mp4|webm|json|woff2?|ico|txt)$).*)',
  ],
};
