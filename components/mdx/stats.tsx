import type { ReactNode } from 'react';

export function Stats({ children, columns = 3 }: { children: ReactNode; columns?: 2 | 3 | 4 }) {
  return (
    <dl className="docs-stats not-prose" data-columns={columns}>
      {children}
    </dl>
  );
}

export function Stat({ value, label, hint }: { value: string; label: string; hint?: string }) {
  return (
    <div className="docs-stat">
      <dt className="docs-stat__label">{label}</dt>
      <dd className="docs-stat__value">{value}</dd>
      {hint ? <dd className="docs-stat__hint">{hint}</dd> : null}
    </div>
  );
}
