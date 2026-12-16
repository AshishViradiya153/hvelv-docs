import { siteUrl } from '@/lib/config';

export const revalidate = false;

// Mirrored with the marketing site's public/robots.txt: search, user-fetch,
// and training crawlers are explicitly allowed (see also the Content-Signal
// header in next.config.mjs). The search API stays out of the crawlable
// surface: its query space is unbounded and duplicates page content.
// A route handler (not metadata robots.ts) so the body can carry the
// Content-Signal line exactly like the marketing site.
const aiCrawlers = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'Claude-SearchBot',
  'Claude-User',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Googlebot',
  'Applebot',
  'Applebot-Extended',
  'Meta-ExternalAgent',
  'Amazonbot',
  'cohere-ai',
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'CCBot',
];

export async function GET() {
  const blocks = aiCrawlers
    .map((userAgent) => `User-agent: ${userAgent}\nAllow: /\nDisallow: /api/`)
    .join('\n\n');
  const body = `User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /
Disallow: /api/

${blocks}

Sitemap: ${siteUrl}/sitemap.xml
Sitemap: https://www.hvelv.io/sitemap-index.xml
`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
