import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { llms, loader } from 'fumadocs-core/source';
import { lucideIconsPlugin } from 'fumadocs-core/source/lucide-icons';
import { openapiPlugin } from 'fumadocs-openapi/server';
import { siteUrl } from './config';
import { getFilteredDocument } from './openapi-document';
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
      node.index && !plannedUrls.has(node.index.url)
        ? node.index
        : undefined;
    const children = node.children
      .map((child) => filterNode(child, plannedUrls))
      .filter((child): child is Node => child !== null);

    if (!index && children.length === 0) return null;

    return { ...node, index, children };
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
  };
}

/**
 * The published view of the docs source.
 *
 * Navigation still renders planned pages so the roadmap is visible, but search
 * and LLM output must only contain pages a reader can act on.
 */
export const publishedSource: typeof source = {
  ...source,
  getPages: (language?: string) =>
    source.getPages(language).filter((page) => page.data.status !== 'planned'),
  getPage: (...args: Parameters<typeof source.getPage>) => {
    const page = source.getPage(...args);
    return page?.data.status === 'planned' ? undefined : page;
  },
  getPageTree: (locale?: string) => filterPageTree(source.getPageTree(locale)),
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function attributeMap(tag: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const match of tag.matchAll(/([\w-]+)="([^"]*)"/g)) {
    values.set(match[1], match[2]);
  }
  return values;
}

/** Step/Tab bodies arrive 4-space indented (JSX nesting); dedent the
 * block following each heading so strict Markdown doesn't render code. */
function dedentAfterHeadings(markdown: string): string {
  let inFence = false;
  let dedent = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (line.trimStart().startsWith('```')) {
        inFence = !inFence;
        dedent = false;
        return line;
      }
      if (inFence) return line;
      if (/^#{1,6} /.test(line)) {
        dedent = true;
        return line;
      }
      if (dedent && line.startsWith('    ')) return line.slice(4);
      if (dedent && line.trim() !== '') dedent = false;
      return line;
    })
    .join('\n');
}

/**
 * llms-full.txt and per-page Markdown must be clean prose for answer
 * engines, not raw MDX chrome. Titles become text/headings, self-closing
 * Cards/Figures become Markdown links/images, wrappers drop their tags
 * and keep inner text, heading anchors and MDX comments are stripped,
 * and relative links are absolutised.
 */
function toPlainMarkdown(markdown: string): string {
  const stripped = markdown
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/<(Step|Tab)\b[^>]*\btitle="([^"]*)"[^>]*>/g, '\n\n### $2\n\n')
    .replace(/<Card\b([^>]*?)\/>/g, (_match, attrs: string) => {
      const values = attributeMap(attrs);
      const title = values.get('title');
      if (!title) return '';
      const href = values.get('href');
      const description = values.get('description');
      const link = href
        ? `[${title}](${href.startsWith('/') ? `${siteUrl}${href}` : href})`
        : `**${title}**`;
      return `\n\n- ${link}${description ? `: ${description}` : ''}\n\n`;
    })
    .replace(
      /<(Figure|Screenshot)\b([^>]*?)\/>/g,
      (_match, _tag: string, attrs: string) => {
        const values = attributeMap(attrs);
        const src = values.get('src');
        if (!src) return '';
        const alt = values.get('alt') ?? '';
        const caption = values.get('caption');
        const url = src.startsWith('/') ? `${siteUrl}${src}` : src;
        return `\n\n![${alt}](${url})${caption ? `\n\n${caption}` : ''}\n\n`;
      },
    )
    .replace(
      /<(Callout|AccordionItem|Card)\b[^>]*\btitle="([^"]*)"[^>]*>/g,
      '\n\n**$2**\n\n',
    )
    .replace(/<[A-Z][A-Za-z0-9]*\b[^>]*\/>/g, '')
    .replace(
      /<\/?(Cards|Card|Callout|Steps|Step|Tabs|Tab|Accordion|AccordionItem|Checklist|ChecklistItem|Gallery|Quote|Stats|Stat|Files|File|Folder|Regions|Region|Badge|Embed|Audio|Figure|Screenshot|Video|OpenAPIPage)\b[^>]*>/g,
      '',
    )
    .replace(/ \[#[^\]]+\]/g, '')
    .replace(/\]\(\//g, `](${siteUrl}/`)
    .replace(/\n{3,}/g, '\n\n');
  return dedentAfterHeadings(stripped);
}

function resolveComponentRef(
  doc: Record<string, unknown> | undefined,
  value: unknown,
): Record<string, unknown> | undefined {
  if (!isRecord(value)) return undefined;
  const ref = value.$ref;
  if (typeof ref !== 'string') return value;
  const parts = ref.split('/');
  const components = isRecord(doc?.components) ? doc.components : {};
  const group = components[parts[2] ?? ''];
  const resolved = isRecord(group) ? group[parts[3] ?? ''] : undefined;
  return isRecord(resolved) ? resolved : undefined;
}

/**
 * API-operation pages are pure <OpenAPIPage/> shells in MDX (no prose),
 * so their Markdown rendering is synthesized from the filtered
 * operation document: method/path, description, parameters, request
 * body properties, and responses.
 */
async function operationMarkdown(
  path: string,
  method: string,
): Promise<string> {
  const doc = await getFilteredDocument(path, method).catch(
    () => undefined,
  );
  const paths = isRecord(doc?.paths) ? doc.paths : {};
  const pathItem = isRecord(paths[path]) ? paths[path] : undefined;
  const operation = pathItem?.[method.toLowerCase()];
  if (!isRecord(operation)) return '';

  const lines: string[] = [`## ${method.toUpperCase()} ${path}`];
  if (typeof operation.summary === 'string') {
    lines.push('', `**${operation.summary}**`);
  }
  if (
    typeof operation.description === 'string' &&
    operation.description.trim()
  ) {
    lines.push('', operation.description.trim());
  }

  if (Array.isArray(operation.parameters) && operation.parameters.length > 0) {
    lines.push('', '### Parameters', '');
    for (const raw of operation.parameters) {
      const param = resolveComponentRef(doc, raw);
      if (!param) continue;
      const schema = isRecord(param.schema) ? param.schema : {};
      const type = typeof schema.type === 'string' ? schema.type : 'any';
      const required = param.required === true ? 'required' : 'optional';
      const desc =
        typeof param.description === 'string'
          ? ` — ${param.description}`
          : '';
      lines.push(
        `- \`${String(param.name ?? '?')}\` (${String(param.in ?? '?')}; ${required}; ${type})${desc}`,
      );
    }
  }

  const requestBody = resolveComponentRef(doc, operation.requestBody);
  if (requestBody) {
    const content = isRecord(requestBody.content) ? requestBody.content : {};
    const mediaEntry = (content['application/json'] ??
      Object.values(content)[0]) as unknown;
    const schema = resolveComponentRef(
      doc,
      isRecord(mediaEntry) ? mediaEntry.schema : undefined,
    );
    lines.push('', '### Request body', '');
    const properties = isRecord(schema?.properties)
      ? schema.properties
      : undefined;
    if (properties) {
      const requiredList = Array.isArray(schema?.required)
        ? schema.required
        : [];
      for (const [name, rawProp] of Object.entries(properties)) {
        const prop = resolveComponentRef(doc, rawProp) ?? {};
        const type = typeof prop.type === 'string' ? prop.type : 'any';
        const desc =
          typeof prop.description === 'string'
            ? ` — ${prop.description}`
            : '';
        lines.push(
          `- \`${name}\` (${type}${requiredList.includes(name) ? '; required' : ''})${desc}`,
        );
      }
    } else {
      lines.push(
        `Content types: ${Object.keys(content).join(', ') || 'application/json'}`,
      );
    }
  }

  if (isRecord(operation.responses)) {
    lines.push('', '### Responses', '');
    for (const [status, rawResponse] of Object.entries(
      operation.responses,
    )) {
      const response = resolveComponentRef(doc, rawResponse);
      const desc =
        typeof response?.description === 'string'
          ? ` — ${response.description}`
          : '';
      lines.push(`- \`${status}\`${desc}`);
    }
  }

  return lines.join('\n');
}

export const docsLlms = llms(publishedSource, {
  renderPage: async (page) => {
    const header = `# ${page.data.title} (${siteUrl}${page.url})`;
    const processed = await page.data.getText('processed');
    // Processed markdown strips JSX entirely, so API operations are read
    // from the raw MDX source (where the generated <OpenAPIPage> carries
    // them as a JSON literal).
    let operations: { path: string; method: string }[] | undefined;
    try {
      const raw = await readFile(
        join(process.cwd(), 'content/docs', page.path),
        'utf8',
      );
      const operationsMatch = raw.match(/operations=\{\[(.*?)\]\}/s);
      if (operationsMatch) {
        operations = JSON.parse(`[${operationsMatch[1]}]`) as {
          path: string;
          method: string;
        }[];
      }
    } catch {
      // Fall through to prose rendering below.
    }
    if (operations?.length) {
      const sections = await Promise.all(
        operations.map((op) => operationMarkdown(op.path, op.method)),
      );
      const body = sections.filter(Boolean).join('\n\n');
      if (body) return `${header}\n\n${body}`;
    }
    return `${header}\n\n${toPlainMarkdown(processed)}`;
  },
});
