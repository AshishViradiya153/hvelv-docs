import type { Root } from 'fumadocs-core/page-tree';
import { publishedSource } from '@/lib/source';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { baseOptions } from '@/lib/layout.shared';
import { DocsHeader } from '@/components/DocsHeader';
import { providerIconForUrl } from '@/lib/provider-icons';

function withProviderIcons(nodes: Root['children']): Root['children'] {
  return nodes.map((node) => {
    if (node.type === 'page') {
      const icon = providerIconForUrl(node.url);
      return icon ? { ...node, icon } : node;
    }

    if (node.type === 'folder') {
      return { ...node, children: withProviderIcons(node.children) };
    }

    return node;
  });
}

export default function Layout({ children }: LayoutProps<'/[[...slug]]'>) {
  const tree = publishedSource.getPageTree();

  return (
    <div className="site-shell">
      <DocsHeader />
      <div className="site-docs">
        <DocsLayout
          tree={{ ...tree, children: withProviderIcons(tree.children) }}
          sidebar={{ collapsible: false }}
          {...baseOptions()}
        >
          {children}
        </DocsLayout>
      </div>
    </div>
  );
}
