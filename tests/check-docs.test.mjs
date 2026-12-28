import assert from 'node:assert/strict';
import test from 'node:test';

import { findRawHtmlTags, parseFrontmatter } from '../scripts/lib/check-docs-lib.mjs';

test('parseFrontmatter reads scalars and strips quotes', () => {
  const parsed = parseFrontmatter(
    '---\ntitle: "Sharing documents"\ndescription: \'How links work\'\nstatus: published\n---\nBody',
  );

  assert.deepEqual(parsed, {
    title: 'Sharing documents',
    description: 'How links work',
    status: 'published',
  });
});

test('parseFrontmatter rejects missing or unterminated blocks', () => {
  assert.equal(parseFrontmatter('# Heading\n\nNo frontmatter'), null);
  assert.equal(parseFrontmatter('---\ntitle: Unterminated\n'), null);
  // An empty block has no fields; the checker treats it as malformed.
  assert.equal(parseFrontmatter('---\n---\nBody'), null);
});

test('parseFrontmatter accepts CRLF line endings', () => {
  assert.deepEqual(parseFrontmatter('---\r\ntitle: Windows\r\n---\r\nBody'), {
    title: 'Windows',
  });
});

test('findRawHtmlTags flags layout tags but not shared components', () => {
  assert.deepEqual(findRawHtmlTags('<Steps><Step>One</Step></Steps>'), []);
  assert.deepEqual(findRawHtmlTags('Text with a <br/> break and <code>x</code>'), []);
  assert.deepEqual(findRawHtmlTags('<div className="x"><table><tr/></table></div>').sort(), [
    'div',
    'table',
  ]);
  assert.deepEqual(findRawHtmlTags('<Figure src="/a.png" />'), []);
});

test('findRawHtmlTags ignores HTML shown in code', () => {
  assert.deepEqual(findRawHtmlTags('```html\n<div>example</div>\n```'), []);
  assert.deepEqual(findRawHtmlTags('Inline `<table>` example'), []);
  assert.deepEqual(findRawHtmlTags('~~~mdx\n<section>example</section>\n~~~'), []);
});
