import { ArrowUpRight, Image as ImageIcon } from 'lucide-react';

export function Figure({
  src,
  alt,
  caption,
  credit,
  width,
  height,
  zoom = false,
  loading = 'lazy',
}: {
  src?: string;
  alt: string;
  caption?: string;
  credit?: string;
  width?: number;
  height?: number;
  zoom?: boolean;
  loading?: 'lazy' | 'eager';
}) {
  if (!src) {
    return (
      <figure className="docs-figure not-prose">
        <div
          className="docs-figure__media docs-figure__placeholder"
          style={width && height ? { aspectRatio: `${width} / ${height}` } : undefined}
          role="img"
          aria-label={alt}
        >
          <ImageIcon aria-hidden="true" />
        </div>
        {caption || credit ? (
          <figcaption className="docs-figure__caption">
            {caption ? <span>{caption}</span> : null}
            {credit ? <span className="docs-figure__credit">{credit}</span> : null}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={width} height={height} loading={loading} decoding="async" />
  );

  return (
    <figure className="docs-figure not-prose">
      {zoom ? (
        <a
          className="docs-figure__media docs-figure__media--link"
          href={src}
          target="_blank"
          rel="noopener"
        >
          {image}
          <span className="docs-figure__zoom" aria-hidden="true">
            <ArrowUpRight />
          </span>
        </a>
      ) : (
        <div className="docs-figure__media">{image}</div>
      )}
      {caption || credit ? (
        <figcaption className="docs-figure__caption">
          {caption ? <span>{caption}</span> : null}
          {credit ? <span className="docs-figure__credit">{credit}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
