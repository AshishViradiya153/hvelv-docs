import {
  ArrowUpRight,
  Download,
  File,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FileType,
} from 'lucide-react';

type FileTypeName = 'file' | 'pdf' | 'csv' | 'doc' | 'zip' | 'text';

const icons = {
  file: File,
  pdf: FileType,
  csv: FileSpreadsheet,
  doc: FileText,
  zip: FileArchive,
  text: FileText,
} as const;

export function FileCard({
  href,
  title,
  meta,
  description,
  type = 'file',
  download = false,
}: {
  href: string;
  title: string;
  meta?: string;
  description?: string;
  type?: FileTypeName;
  download?: boolean;
}) {
  const Icon = icons[type];
  const Action = download ? Download : ArrowUpRight;

  return (
    <a className="docs-file-card not-prose" href={href} download={download ? '' : undefined}>
      <span className="docs-file-card__icon" aria-hidden="true">
        <Icon />
      </span>
      <span className="docs-file-card__body">
        <span className="docs-file-card__title">{title}</span>
        {description ? <span className="docs-file-card__description">{description}</span> : null}
        {meta ? <span className="docs-file-card__meta">{meta}</span> : null}
      </span>
      <span className="docs-file-card__action" aria-hidden="true">
        <Action />
      </span>
    </a>
  );
}
