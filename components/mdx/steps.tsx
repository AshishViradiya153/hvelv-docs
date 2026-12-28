import type { ReactNode } from 'react';

export function Steps({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ol className="docs-steps" aria-label={label}>
      {children}
    </ol>
  );
}

export function Step({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <li className="docs-step">
      <span className="docs-step__marker" aria-hidden="true" />
      <div className="docs-step__content">
        {title ? <p className="docs-step__title">{title}</p> : null}
        <div className="docs-step__body">{children}</div>
      </div>
    </li>
  );
}
