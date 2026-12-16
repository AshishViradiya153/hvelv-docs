import { source } from '@/lib/source';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { notFound } from 'next/navigation';
import { getMDXComponents } from '@/components/mdx';
import type { Metadata } from 'next';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import type { Node } from 'fumadocs-core/page-tree';
import { siteUrl } from '@/lib/config';
import { getLastModified } from '@/lib/git-lastmod';
import { getPageImageUrl, getPageMarkdownUrl, gitConfig } from '@/lib/shared';
import { openapi } from '@/lib/openapi';
import { getFilteredDocument } from '@/lib/openapi-document';
import { OpenAPIPage } from '@/components/api-page-dynamic';
import { DocsBreadcrumb } from '@/components/docs-breadcrumb';

function segmentName(
  nodes: Node[],
  segments: string[],
  depth = 1,
): string | undefined {
  const targetUrl = `/${segments.join('/')}`;
  for (const node of nodes) {
    if (node.type === 'page') {
      if (
        depth === segments.length &&
        node.url === targetUrl &&
        typeof node.name === 'string'
      ) {
        return node.name;
      }
    } else if (node.type === 'folder') {
      if (depth === segments.length) {
        if (node.index && typeof node.index.name === 'string') {
          return node.index.name;
        }
        return typeof node.name === 'string' ? node.name : undefined;
      }
      const found = segmentName(node.children, segments, depth + 1);
      if (found) return found;
    }
  }
  return undefined;
}

function breadcrumbItems(page: {
  slugs: string[];
  url: string;
  data: { title: string };
}): { name: string; url?: string }[] {
  const tree = source.getPageTree();
  const items: { name: string; url?: string }[] = [];
  for (let i = 0; i < page.slugs.length; i++) {
    const segmentSlugs = page.slugs.slice(0, i + 1);
    const segmentPage = source.getPage(segmentSlugs);
    if (segmentPage) {
      items.push({ name: segmentPage.data.title, url: segmentPage.url });
      continue;
    }
    // Folder without an index page: emit a name-only crumb (valid
    // Schema.org) instead of silently dropping the hierarchy level.
    const name = segmentName(tree.children, segmentSlugs);
    if (name) items.push({ name });
  }
  const last = items[items.length - 1];
  if (last?.url !== page.url) {
    if (last && !last.url && last.name === page.data.title) {
      last.url = page.url;
    } else {
      items.push({ name: page.data.title, url: page.url });
    }
  }
  return items;
}

function jsonLdScript(data: unknown) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  );
}

export default async function Page(props: PageProps<'/[[...slug]]'>) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const markdownUrl = getPageMarkdownUrl(page).url;
  const isPlanned = page.data.status === 'planned';
  const modified = isPlanned ? undefined : getLastModified(page.path);
  const breadcrumbs = isPlanned ? [] : breadcrumbItems(page);

  const techArticle = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: page.data.title,
    description: page.data.description,
    url: `${siteUrl}${page.url}`,
    image: `${siteUrl}${getPageImageUrl(page).url}`,
    inLanguage: 'en',
    isPartOf: { '@id': `${siteUrl}/#site` },
    publisher: { '@id': 'https://www.hvelv.io/#org' },
    ...(modified ? { dateModified: modified.toISOString() } : {}),
  };
  const breadcrumbList = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      ...(item.url ? { item: `${siteUrl}${item.url}` } : {}),
    })),
  };

  return (
    <DocsPage
      toc={page.data.toc}
      full={page.data.full}
      breadcrumb={{ enabled: true }}
      footer={{ enabled: true }}
      slots={{ breadcrumb: DocsBreadcrumb }}
    >
      {!isPlanned && jsonLdScript(techArticle)}
      {!isPlanned && breadcrumbs.length > 1 && jsonLdScript(breadcrumbList)}
      <div className="docs-page-head">
        <div className="docs-page-head__text">
          <DocsTitle>{page.data.title}</DocsTitle>
          <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
        </div>
        <div className="docs-page-actions">
          <MarkdownCopyButton markdownUrl={markdownUrl} />
          <ViewOptionsPopover
            markdownUrl={markdownUrl}
            githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/content/docs/${page.path}`}
          />
        </div>
      </div>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            // this allows you to link to other pages with relative file paths
            a: createRelativeLink(source, page),
            // Only API pages render <OpenAPIPage>; injecting it into
            // every page's component map preloads its chunk on prose
            // pages that never use it.
            ...(page.url.startsWith('/api-reference/')
              ? {
                  OpenAPIPage: async (props) => {
                    const operations = props.operations ?? [];
                    const operation = operations[0];
                    const webhooks = (props as { webhooks?: unknown }).webhooks;
                    const filtered =
                      operations.length === 1 &&
                      !webhooks &&
                      operation?.path &&
                      operation?.method
                        ? await getFilteredDocument(
                            operation.path,
                            operation.method,
                          )
                        : undefined;
                    if (!filtered) {
                      console.warn(
                        `[openapi] no filtered document for ${page.url} — falling back to full-spec preload`,
                      );
                      return (
                        <OpenAPIPage
                          {...await openapi.preloadOpenAPIPage(page)}
                          {...props}
                        />
                      );
                    }
                    return (
                      <OpenAPIPage
                        preloaded={{
                          docs: {
                            [String(props.document)]: filtered as Record<
                              string,
                              unknown
                            >,
                          },
                          proxyUrl: openapi.options.proxyUrl,
                        }}
                        {...props}
                      />
                    );
                  },
                }
              : {}),
          })}
        />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: PageProps<'/[[...slug]]'>): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const isPlanned = page.data.status === 'planned';
  const image = getPageImageUrl(page).url;

  return {
    title: page.data.title,
    description: page.data.description,
    ...(isPlanned
      ? {}
      : {
          alternates: {
            canonical: page.url,
            types: {
              'text/markdown': `${page.url}.md`,
            },
          },
        }),
    ...(isPlanned
      ? {}
      : {
          openGraph: {
            title: page.data.title,
            description: page.data.description,
            url: page.url,
            type:
              page.slugs.length <= 1 || page.url.startsWith('/api-reference/')
                ? 'website'
                : 'article',
            siteName: 'Hvelv',
            locale: 'en_US',
            images: [
              {
                url: image,
                width: 1200,
                height: 630,
                alt: page.data.title,
              },
            ],
          },
          twitter: {
            card: 'summary_large_image',
            title: page.data.title,
            description: page.data.description,
            images: [image],
          },
        }),
    robots: isPlanned ? { index: false, follow: false } : undefined,
  };
}
