import {
  aspectRatio,
  isVimeoUrl,
  isYoutubeUrl,
  vimeoId,
  youtubeId,
  type MediaAspect,
} from '@/lib/media';

export function Video({
  src,
  title,
  caption,
  poster,
  aspect = '16:9',
  start,
  autoplay = false,
  loop = false,
  muted = false,
  captions,
  captionsLabel = 'Captions',
  captionsLang = 'en',
}: {
  src: string;
  title: string;
  caption?: string;
  poster?: string;
  aspect?: MediaAspect;
  start?: number;
  autoplay?: boolean;
  loop?: boolean;
  muted?: boolean;
  captions?: string;
  captionsLabel?: string;
  captionsLang?: string;
}) {
  const isYouTube = isYoutubeUrl(src);
  const isVimeo = isVimeoUrl(src);
  const ytId = isYouTube ? youtubeId(src) : undefined;
  const vimeo = isVimeo ? vimeoId(src) : undefined;
  const embedMuted = autoplay || muted;
  let embedSrc: string | undefined;

  if (ytId) {
    const params = new URLSearchParams();
    if (start) params.set('start', String(start));
    if (autoplay) params.set('autoplay', '1');
    if (embedMuted) params.set('mute', '1');
    if (loop) {
      params.set('loop', '1');
      params.set('playlist', encodeURIComponent(ytId));
    }
    const query = params.toString();
    embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}${query ? `?${query}` : ''}`;
  } else if (vimeo) {
    const params = new URLSearchParams();
    if (autoplay) params.set('autoplay', '1');
    if (embedMuted) params.set('muted', '1');
    if (loop) params.set('loop', '1');
    params.set('dnt', '1');
    const query = params.toString();
    const hash = start ? `#t=${start}s` : '';
    embedSrc = `https://player.vimeo.com/video/${vimeo}${query ? `?${query}` : ''}${hash}`;
  }

  if (isYouTube && !ytId) return null;
  if (isVimeo && !vimeo) return null;

  return (
    <figure className="docs-video not-prose">
      <div className="docs-video__frame" style={{ aspectRatio: aspectRatio(aspect) }}>
        {embedSrc ? (
          <iframe
            src={embedSrc}
            title={title}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <video
            controls
            playsInline
            preload="metadata"
            poster={poster}
            aria-label={title}
            autoPlay={autoplay}
            loop={loop}
            muted={embedMuted}
          >
            <source src={start ? `${src}#t=${start}` : src} />
            {captions ? (
              <track
                kind="captions"
                src={captions}
                label={captionsLabel}
                srcLang={captionsLang}
                default
              />
            ) : null}
          </video>
        )}
      </div>
      {caption ? <figcaption className="docs-video__caption">{caption}</figcaption> : null}
    </figure>
  );
}
