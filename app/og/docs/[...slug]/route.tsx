import { publishedSource, source } from '@/lib/source';
import { notFound } from 'next/navigation';
import { generateOGImage } from 'fumadocs-ui/og';
import { appName } from '@/lib/config';
import { getPageImageUrl } from '@/lib/shared';

export const revalidate = false;

export async function GET(_req: Request, { params }: RouteContext<'/og/docs/[...slug]'>) {
  const { slug } = await params;
  const page = source.getPage(slug.slice(0, -1));
  if (!page || page.data.status === 'planned') notFound();

  return generateOGImage({
    title: page.data.title,
    description: page.data.description,
    site: appName,
    // Brand palette (matches the marketing OG generator): electric iris
    // accent instead of the stock pink/purple.
    primaryColor: '#0a33ff',
    primaryTextColor: '#8f9bff',
  });
}

export function generateStaticParams() {
  return publishedSource.getPages().map((page) => ({
    lang: page.locale,
    slug: getPageImageUrl(page).segments,
  }));
}
