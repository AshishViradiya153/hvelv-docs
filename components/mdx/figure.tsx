import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';

const RASTER_IMAGE = /\.(png|jpe?g|webp|avif)$/i;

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
  src: string;
  alt: string;
  caption?: string;
  credit?: string;
  width?: number;
  height?: number;
  zoom?: boolean;
  loading?: 'lazy' | 'eager';
}) {
  // Raster captures go through next/image (responsive srcset, modern
  // formats); SVGs and dimension-less usages keep the plain <img>, which
  // preserves intrinsic size and therefore aspect ratio.
  const image =
    RASTER_IMAGE.test(src) && width && height ? (
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes="(max-width: 768px) 100vw, 768px"
        loading={loading}
      />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
      />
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
          <span className="sr-only">(opens in a new tab)</span>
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
