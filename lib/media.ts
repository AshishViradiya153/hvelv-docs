export type MediaAspect = '16:9' | '4:3' | '1:1' | '9:16';

export function aspectRatio(aspect: MediaAspect | 'auto') {
  return aspect === 'auto' ? undefined : aspect.replace(':', ' / ');
}

function hostIs(hostname: string, domain: string) {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

export function isYoutubeUrl(value: string) {
  try {
    const { hostname } = new URL(value, 'https://www.youtube.com');
    return hostIs(hostname, 'youtube.com') || hostIs(hostname, 'youtu.be');
  } catch {
    return false;
  }
}

export function isVimeoUrl(value: string) {
  try {
    return hostIs(new URL(value, 'https://vimeo.com').hostname, 'vimeo.com');
  } catch {
    return false;
  }
}

export function youtubeId(value: string) {
  try {
    const url = new URL(value, 'https://www.youtube.com');
    if (!isYoutubeUrl(url.href)) return undefined;
    if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('/')[0] || undefined;
    if (/\/(?:embed|shorts|live)\//.test(url.pathname)) {
      return url.pathname.split('/').filter(Boolean).at(-1);
    }
    return url.searchParams.get('v') ?? undefined;
  } catch {
    return undefined;
  }
}

export function vimeoId(value: string) {
  try {
    const url = new URL(value, 'https://vimeo.com');
    if (!isVimeoUrl(url.href)) return undefined;
    return url.pathname
      .split('/')
      .filter(Boolean)
      .find((part) => /^\d+$/.test(part));
  } catch {
    return undefined;
  }
}
