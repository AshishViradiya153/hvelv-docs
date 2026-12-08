import { ChevronRight, FileText, Folder as FolderIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function Files({ children }: { children: ReactNode }) {
  return <div className="docs-files">{children}</div>;
}

export function Folder({
  name,
  children,
  open = false,
}: {
  name: string;
  children?: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="docs-files__folder" open={open}>
      <summary className="docs-files__summary">
        <ChevronRight className="docs-files__caret" aria-hidden="true" />
        <FolderIcon className="docs-files__icon" aria-hidden="true" />
        <span className="docs-files__name">{name}</span>
      </summary>
      {children ? <div className="docs-files__children">{children}</div> : null}
    </details>
  );
}

export function File({ name, meta }: { name: string; meta?: string }) {
  return (
    <div className="docs-files__file">
      <FileText className="docs-files__icon" aria-hidden="true" />
      <span className="docs-files__name">{name}</span>
      {meta ? <em className="docs-files__meta">{meta}</em> : null}
    </div>
  );
}
