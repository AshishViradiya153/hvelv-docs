// Pure helpers for scripts/check-docs.mjs, split out so they can be unit
// tested (`pnpm test`) instead of only exercised against the full content tree.

export function parseFrontmatter(content) {
  // Files can arrive with CRLF line endings from editors on Windows.
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return null;

  const end = normalized.indexOf('\n---', 4);
  if (end === -1) return null;

  const data = {};
  for (const line of normalized.slice(4, end).split('\n')) {
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!match) continue;

    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    data[match[1]] = value;
  }

  return data;
}

// Layout tags authors reach for in MDX. Shared components from components/mdx
// (Callout, Figure, FileCard, ...) cover these cases; raw tags are how one-off
// styling sneaks in and then gets copied.
export const RAW_HTML_TAGS = ['div', 'span', 'table', 'section', 'article', 'details', 'figure'];

/** Remove fenced code blocks and inline code so examples of HTML are allowed. */
function stripCode(content) {
  return content
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
}

export function findRawHtmlTags(content) {
  const found = new Set();
  for (const match of stripCode(content).matchAll(/<(\w+)[\s>]/g)) {
    if (RAW_HTML_TAGS.includes(match[1])) found.add(match[1]);
  }
  return [...found];
}
