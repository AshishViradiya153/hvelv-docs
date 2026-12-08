import { Check, Minus } from 'lucide-react';
import type { ReactNode } from 'react';

type ChecklistState = 'done' | 'todo' | 'optional';

export function Checklist({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul className="docs-checklist" role="list" aria-label={label}>
      {children}
    </ul>
  );
}

export function ChecklistItem({
  children,
  state,
  done = false,
}: {
  children: ReactNode;
  state?: ChecklistState;
  done?: boolean;
}) {
  const resolved: ChecklistState = done ? 'done' : (state ?? 'todo');
  const Icon = resolved === 'done' ? Check : resolved === 'optional' ? Minus : null;
  const stateLabel = resolved === 'done' ? 'Done' : resolved === 'optional' ? 'Optional' : 'To do';

  return (
    <li className={`docs-checklist__item docs-checklist__item--${resolved}`}>
      <span className="docs-checklist__mark" aria-hidden="true">
        {Icon ? <Icon className="docs-checklist__icon" /> : null}
      </span>
      <div className="docs-checklist__text">
        <span className="docs-sr-only">{stateLabel}: </span>
        {children}
      </div>
    </li>
  );
}
