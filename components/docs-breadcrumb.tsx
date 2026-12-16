'use client';

import type { ComponentProps } from 'react';

import { PageBreadcrumb } from 'fumadocs-ui/layouts/docs/page';

/**
 * Visual breadcrumb with a proper landmark. Upstream renders a bare
 * <div>; wrap it in <nav aria-label="Breadcrumb"> so assistive tech and
 * crawlers get the landmark the JSON-LD BreadcrumbList mirrors.
 */
export function DocsBreadcrumb(props: ComponentProps<typeof PageBreadcrumb>) {
  return (
    <nav aria-label="Breadcrumb">
      <PageBreadcrumb {...props} />
    </nav>
  );
}
