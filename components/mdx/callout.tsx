import { Info, Lightbulb, ShieldCheck, Sparkles, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

type CalloutType = 'note' | 'tip' | 'important' | 'warning' | 'security';

const icons = {
  note: Info,
  tip: Lightbulb,
  important: Sparkles,
  warning: TriangleAlert,
  security: ShieldCheck,
} as const;

export function Callout({
  type = 'note',
  title,
  children,
}: {
  type?: CalloutType;
  title?: string;
  children: ReactNode;
}) {
  const Icon = icons[type];

  return (
    <aside className={`docs-callout docs-callout--${type}`} role="note">
      <span className="docs-callout__icon" aria-hidden="true">
        <Icon />
      </span>
      <div className="docs-callout__body">
        {title ? <p className="docs-callout__title">{title}</p> : null}
        <div className="docs-callout__content">{children}</div>
      </div>
    </aside>
  );
}
