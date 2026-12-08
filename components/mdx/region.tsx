import type { ReactNode } from 'react';

export type FlagCode =
  | 'au'
  | 'ca'
  | 'eu'
  | 'hk'
  | 'il'
  | 'in'
  | 'jp'
  | 'nz'
  | 'sg'
  | 'us';

export function Regions({ children }: { children: ReactNode }) {
  return (
    <ul className="docs-regions not-prose">
      {children}
    </ul>
  );
}

export function Region({
  flag,
  note,
  children,
}: {
  flag: FlagCode;
  note?: string;
  children: ReactNode;
}) {
  return (
    <li className="docs-region">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="docs-region__flag"
        src={`/flags/${flag}.svg`}
        alt=""
        aria-hidden="true"
        width={16}
        height={16}
        loading="lazy"
        decoding="async"
      />
      <span className="docs-region__name">{children}</span>
      {note ? <span className="docs-region__note">{note}</span> : null}
    </li>
  );
}
