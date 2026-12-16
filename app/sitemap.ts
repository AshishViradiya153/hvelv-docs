import type { MetadataRoute } from 'next';

import { siteUrl } from '@/lib/config';
import { getLastModified } from '@/lib/git-lastmod';
import { publishedSource } from '@/lib/source';

export default function sitemap(): MetadataRoute.Sitemap {
  return publishedSource.getPages().map((page) => {
    const depth = page.slugs.length;
    const priority =
      page.url === '/getting-started/introduction'
        ? 1
        : page.url.startsWith('/api-reference/') && depth > 1
          ? 0.5
          : depth <= 1
            ? 0.8
            : 0.7;
    const lastModified = getLastModified(page.path);
    return {
      url: `${siteUrl}${page.url}`,
      ...(lastModified ? { lastModified } : {}),
      priority,
    };
  });
}
