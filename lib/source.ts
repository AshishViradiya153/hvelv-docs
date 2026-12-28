import { llms, loader } from 'fumadocs-core/source';
import { lucideIconsPlugin } from 'fumadocs-core/source/lucide-icons';
import { openapiPlugin } from 'fumadocs-openapi/server';
import { docsRoute } from './shared';
import { defineDocs } from 'fumadocs-mdx/macro';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';
import type { Item, Node, Root } from 'fumadocs-core/page-tree';
import { z } from 'zod';

const docsPageSchema = pageSchema.extend({
  status: z.enum(['published', 'planned']).optional(),
});

const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    schema: docsPageSchema,
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    schema: metaSchema,
  },
});

// See https://fumadocs.dev/docs/headless/source-api for more info
export const source = loader({
  baseUrl: docsRoute,
  source: docs.toFumadocsSource(),
  plugins: [lucideIconsPlugin(), openapiPlugin()],
});

function filterNode(node: Node, plannedUrls: Set<string>): Node | null {
  if (node.type === 'page') {
    return plannedUrls.has(node.url) ? null : node;
  }

  if (node.type === 'folder') {
    const index: Item | undefined =
      node.index && !plannedUrls.has(node.index.url) ? node.index : undefined;
    const children = node.children
      .map((child) => filterNode(child, plannedUrls))
      .filter((child): child is Node => child !== null);

    if (!index && children.length === 0) return null;

    const { index: _index, ...rest } = node;
    return { ...rest, ...(index ? { index } : {}), children };
  }

  return node;
}

function filterPageTree(root: Root): Root {
  const plannedUrls = new Set(
    source
      .getPages()
      .filter((page) => page.data.status === 'planned')
      .map((page) => page.url),
  );

  return {
    ...root,
    children: root.children
      .map((child) => filterNode(child, plannedUrls))
      .filter((child): child is Node => child !== null),
    ...(root.fallback ? { fallback: filterPageTree(root.fallback) } : {}),
  };
}

/**
 * The published view of the docs source.
 *
 * Navigation, search, and LLM output exclude planned pages, so a planned
 * page is not readable at its URL.
 */
export const publishedSource: typeof source = {
  ...source,
  getPage: (slugs, options) => {
    const page = source.getPage(slugs, options);
    return page?.data.status === 'planned' ? undefined : page;
  },
  getPageByUrl: (url, language) => {
    const page = source.getPageByUrl(url, language);
    return page?.data.status === 'planned' ? undefined : page;
  },
  getPages: (language?: string) =>
    source.getPages(language).filter((page) => page.data.status !== 'planned'),
  getPageTree: (locale?: string) => filterPageTree(source.getPageTree(locale)),
};

export const docsLlms = llms(publishedSource, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await page.data.getText('processed')}`,
});
