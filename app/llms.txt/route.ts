import { siteUrl } from '@/lib/config';
import { docsLlms } from '@/lib/source';

export const revalidate = false;

const machineResources = `
## Machine-readable resources

- [Hvelv website (llms.txt)](https://www.hvelv.io/llms.txt): product, solution, and pricing pages in Markdown.
- [Agent guide for www.hvelv.io](https://www.hvelv.io/AGENTS.md): how agents should use the website's machine-readable content.
- [Agent guide for these docs](https://docs.hvelv.io/AGENTS.md): how to use this documentation corpus.
- [Pricing (Markdown)](https://www.hvelv.io/pricing.md): authoritative plans and prices in USD and EUR.
`;

export async function GET() {
  const index = (await docsLlms.index()).replaceAll(
    '](/',
    `](${siteUrl}/`,
  );
  return new Response(`${index.trimEnd()}\n${machineResources}`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
