import { aspectRatio, type MediaAspect } from '@/lib/media';

export function Embed({
  src,
  title,
  caption,
  aspect = '16:9',
  height = 480,
  allow = 'fullscreen; clipboard-write',
  sandbox,
}: {
  src: string;
  title: string;
  caption?: string;
  aspect?: MediaAspect | 'auto';
  height?: number;
  allow?: string;
  sandbox?: string;
}) {
  let embedSrc: string | undefined;

  try {
    const url = new URL(src);
    if (url.protocol === 'http:' || url.protocol === 'https:') embedSrc = url.href;
  } catch {
    embedSrc = undefined;
  }

  if (!embedSrc) return null;

  const isAuto = aspect === 'auto';

  return (
    <figure className="docs-embed not-prose">
      <div
        className={`docs-embed__frame${isAuto ? ' docs-embed__frame--auto' : ''}`}
        style={
          isAuto
            ? { height: `${height}px` }
            : { aspectRatio: aspectRatio(aspect) }
        }
      >
        <iframe
          src={embedSrc}
          title={title}
          loading="lazy"
          allow={allow}
          allowFullScreen
          sandbox={sandbox}
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
      {caption ? <figcaption className="docs-embed__caption">{caption}</figcaption> : null}
    </figure>
  );
}
