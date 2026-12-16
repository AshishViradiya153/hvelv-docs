import { publishedSource } from '@/lib/source';
import { createFromSource } from 'fumadocs-core/search/server';

const searchApi = createFromSource(publishedSource);

export async function GET(request: Request) {
  const response = await searchApi.GET(
    request as Parameters<typeof searchApi.GET>[0],
  );
  // The corpus only changes at deploy time; let the CDN cache results
  // (the query string is part of the cache key) instead of invoking the
  // function per keystroke-query.
  response.headers.set(
    'Cache-Control',
    'public, s-maxage=86400, stale-while-revalidate=604800',
  );
  return response;
}
