import { Music } from 'lucide-react';

export function Audio({
  src,
  title,
  caption,
  duration,
}: {
  src: string;
  title: string;
  caption?: string;
  duration?: string;
}) {
  return (
    <figure className="docs-audio not-prose">
      <div className="docs-audio__card">
        <span className="docs-audio__icon" aria-hidden="true">
          <Music />
        </span>
        <div className="docs-audio__body">
          <div className="docs-audio__meta">
            <span className="docs-audio__title">{title}</span>
            {duration ? <span className="docs-audio__duration">{duration}</span> : null}
          </div>
          <audio controls preload="metadata" src={src} aria-label={title} />
        </div>
      </div>
      {caption ? <figcaption className="docs-audio__caption">{caption}</figcaption> : null}
    </figure>
  );
}
