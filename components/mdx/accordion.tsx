import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

export function Accordion({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="docs-accordion" role={label ? 'group' : undefined} aria-label={label}>
      {children}
    </div>
  );
}

export function AccordionItem({
  title,
  children,
  open = false,
  name,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
  name?: string;
}) {
  return (
    <details className="docs-accordion__item" open={open} name={name}>
      <summary className="docs-accordion__summary">
        <span className="docs-accordion__title">{title}</span>
        <ChevronDown className="docs-accordion__caret" aria-hidden="true" />
      </summary>
      <div className="docs-accordion__body">{children}</div>
    </details>
  );
}
