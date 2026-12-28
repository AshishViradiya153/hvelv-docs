import type { ReactNode } from 'react';

export function Gallery({
  children,
  columns = 2,
  caption,
}: {
  children: ReactNode;
  columns?: 2 | 3;
  caption?: string;
}) {
  return (
    <figure className="docs-gallery not-prose">
      <div className="docs-gallery__grid" data-columns={columns}>
        {children}
      </div>
      {caption ? <figcaption className="docs-gallery__caption">{caption}</figcaption> : null}
    </figure>
  );
}
