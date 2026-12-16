import { docsLlms, publishedSource } from '@/lib/source';
import { getPageMarkdownUrl } from '@/lib/shared';

export const revalidate = false;

export async function GET(_req: Request, { params }: RouteContext<'/llms.mdx/docs/[[...slug]]'>) {
  const { slug } = await params;
  const page = publishedSource.getPage(slug?.slice(0, -1));
  if (!page || page.data.status === 'planned') {
    // Short cache on purpose: this route is statically generated, and a
    // year-long cached 404 for a mistyped .md URL would linger.
    return new Response('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=60, s-maxage=60',
      },
    });
  }

  return new Response(await docsLlms.page(page), {
    headers: {
      'Content-Type': 'text/markdown',
    },
  });
}

export function generateStaticParams() {
  return publishedSource.getPages().map((page) => ({
    slug: getPageMarkdownUrl(page).segments,
  }));
}
