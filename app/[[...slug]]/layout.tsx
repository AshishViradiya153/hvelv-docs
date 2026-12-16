import type { Root } from 'fumadocs-core/page-tree';
import { source } from '@/lib/source';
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
  const tree = source.getPageTree();

  return (
    <div className="site-shell">
      <DocsHeader />
      <div className="site-docs">
        <DocsLayout
          tree={{ ...tree, children: withProviderIcons(tree.children) }}
          sidebar={{ collapsible: true }}
          {...baseOptions()}
        >
          {children}
        </DocsLayout>
      </div>
      <footer className="border-t border-[var(--color-fd-border)] px-6 py-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-fd-muted-foreground">
          <a href="https://www.hvelv.io">Website</a>
          <a href="https://www.hvelv.io/product">Product</a>
          <a href="https://www.hvelv.io/pricing">Pricing</a>
          <a href="https://www.hvelv.io/product/security">Security</a>
          <a href="https://www.hvelv.io/contact">Contact</a>
          <span className="ml-auto">
            © {new Date().getFullYear()} Hvelv, Inc.
          </span>
        </div>
      </footer>
    </div>
  );
}
