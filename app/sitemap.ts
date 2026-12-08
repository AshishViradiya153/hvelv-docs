import type { MetadataRoute } from 'next';

import { siteUrl } from '@/lib/config';
import { publishedSource } from '@/lib/source';

export default function sitemap(): MetadataRoute.Sitemap {
  return publishedSource.getPages().map((page) => ({
    url: `${siteUrl}${page.url}`,
    changeFrequency: 'weekly',
    priority: page.url === '/' ? 1 : 0.7,
  }));
}
