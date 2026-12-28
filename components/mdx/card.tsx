import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Braces,
  Building2,
  FolderOpen,
  Inbox,
  MessagesSquare,
  Send,
} from 'lucide-react';
import type { ReactNode } from 'react';

const icons = {
  workspace: Building2,
  share: Send,
  'data-room': FolderOpen,
  collect: Inbox,
  collaborate: MessagesSquare,
  api: Braces,
} as const;

export type CardIcon = keyof typeof icons;

export function Cards({ children, columns = 2 }: { children: ReactNode; columns?: 2 | 3 }) {
  return <CardGrid columns={columns}>{children}</CardGrid>;
}

export function CardGrid({ children, columns = 2 }: { children: ReactNode; columns?: 2 | 3 }) {
  return (
    <div className="docs-card-grid" data-columns={columns}>
      {children}
    </div>
  );
}

export function Card({
  title,
  description,
  href,
  icon,
  children,
}: {
  title: string;
  description?: ReactNode;
  href?: string;
  icon?: CardIcon;
  children?: ReactNode;
}) {
  const body = children ?? description;
  const Arrow = href?.startsWith('http') ? ArrowUpRight : ArrowRight;
  const Icon = icon ? icons[icon] : null;

  const content = (
    <>
      {Icon ? (
        <span className="docs-card__icon" aria-hidden="true">
          <Icon />
        </span>
      ) : null}
      <span className="docs-card__title">{title}</span>
      {body ? <div className="docs-card__body">{body}</div> : null}
      {href ? (
        <span className="docs-card__arrow" aria-hidden="true">
          <Arrow />
        </span>
      ) : null}
    </>
  );

  if (href) {
    const className = 'docs-card docs-card--link';
    return href.startsWith('/') ? (
      <Link className={className} href={href} data-icon={icon}>
        {content}
      </Link>
    ) : (
      <a className={className} href={href} data-icon={icon}>
        {content}
      </a>
    );
  }

  return (
    <div className="docs-card" data-icon={icon}>
      {content}
    </div>
  );
}
