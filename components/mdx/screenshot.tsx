import type { ReactNode } from 'react';

import { ImagePlus } from 'lucide-react';

import { Figure } from './figure';

/**
 * Reserved space for a product screenshot.
 *
 * - No `src` and no children: renders a dashed placeholder box labeled with
 *   `title`, so the slot is visible while the capture is pending.
 * - `src` + `alt`: renders the real image (via Figure).
 * - Children: renders whatever media you nest (an <img>, <Figure>, or a
 *   <Video>) inside the same frame and caption block.
 */
export function Screenshot({
  src,
  alt,
  caption,
  credit,
  title,
  width,
  height,
  zoom = false,
  loading = 'lazy',
  children,
}: {
  src?: string;
  alt?: string;
  caption?: string;
  credit?: string;
  title?: string;
  width?: number;
  height?: number;
  zoom?: boolean;
  loading?: 'lazy' | 'eager';
  children?: ReactNode;
}) {
  if (!children && src) {
    return (
      <Figure
        src={src}
        alt={alt ?? title ?? ''}
        caption={caption}
        credit={credit}
        width={width}
        height={height}
        zoom={zoom}
        loading={loading}
      />
    );
  }

  // Placeholder-only slots are authoring aids: visible while writing in
  // dev, omitted from production HTML until a capture is added via src or
  // nested media, so no instructional text ships to readers or crawlers.
  if (!children && process.env.NODE_ENV === 'production') return null;

  return (
    <figure className="docs-screenshot not-prose">
      <div className="docs-figure__media docs-screenshot__media">
        {children ?? (
          <div className="docs-screenshot__placeholder" aria-hidden="true">
            <ImagePlus aria-hidden="true" />
            <span className="docs-screenshot__title">
              {title ?? 'Screenshot'}
            </span>
            <span className="docs-screenshot__hint">
              Add the capture here: set <code>src</code> and <code>alt</code>,
              or nest an image inside this component.
            </span>
          </div>
        )}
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
