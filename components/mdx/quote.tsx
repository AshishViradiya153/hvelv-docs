import { Quote as QuoteIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function Quote({
  children,
  cite,
  role,
}: {
  children: ReactNode;
  cite?: string;
  role?: string;
}) {
  return (
    <figure className="docs-quote">
      <QuoteIcon className="docs-quote__mark" aria-hidden="true" />
      <blockquote className="docs-quote__body">{children}</blockquote>
      {cite || role ? (
        <figcaption className="docs-quote__caption">
          {cite ? <cite className="docs-quote__cite">{cite}</cite> : null}
          {role ? <span className="docs-quote__role">{role}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
