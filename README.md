# Hvelv Docs

<p align="center">Documentation site for <a href="https://www.hvelv.io">Hvelv</a> — secure document sharing and virtual data rooms, open source.</p>

<p align="center">
  <a href="https://www.hvelv.io">Website</a>
  · <a href="https://docs.hvelv.io">Documentation</a>
  · <a href="https://github.com/AshishViradiya153/hvelv-docs">GitHub</a>
  · <a href="https://github.com/AshishViradiya153/Hvelv">Product &amp; SDK</a>
  · <a href="#quick-start">Quick start</a>
  · <a href="#contributing">Contribute</a>
</p>

Built with [Fumadocs](https://fumadocs.dev) on Next.js. Contains product guides,
an OpenAPI-generated API reference, SDK guides, and webhook documentation for
the [Hvelv platform](https://github.com/AshishViradiya153/Hvelv).

## Quick start

Requires Node.js `>=22.23.4` (see `.nvmrc`) and pnpm `12.14.0`.

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3003](http://localhost:3003) to browse the docs locally.

## Project layout

| Path                          | Purpose                                                                   |
| ----------------------------- | ------------------------------------------------------------------------- |
| `content/docs/`               | Hand-written MDX pages and `meta.json` navigation                         |
| `content/docs/api-reference/` | API reference generated from `openapi.json` (do not edit generated MDX)   |
| `contracts/openapi.json`      | Committed copy of the product's OpenAPI 3.1 document                      |
| `openapi.json`                | Docs-patched synced spec consumed by the generator                        |
| `scripts/`                    | Spec sync, API page generation, docs checks, and spacing checks           |
| `components/mdx/`             | Shared MDX components used by documentation pages                         |
| `components/DocsHeader.tsx`   | Sticky header mirroring the marketing site                                |
| `app/`                        | Next.js routes, styles, fonts, OG images, `llms.txt`, sitemap, and robots |
| `lib/`                        | Content source, config, and media helpers                                 |
| `tests/`                      | Node test suite for docs parsing and validation helpers                   |

The code follows a layered architecture enforced by ESLint: `lib/` is the
foundation, `components/` sits above it, and `app/` is the composition root.
Upward imports fail lint instead of relying on review.

## Writing docs

- Every page needs `title` and `description` in frontmatter. Use sentence case for titles; write a one-sentence description that starts with the outcome.
- Start body content at `##`. Lead with the task or definition, then cover details, defaults, role and plan gates, failure modes, and a worked example.
- End with `## Related` linking 3-6 genuinely related pages.
- Use the shared components in `components/mdx/` instead of raw HTML. The docs check rejects raw layout tags.
- Internal links are root-relative and must resolve to a page. Add a section icon in the folder's `meta.json`, not on a leaf page.
- Use `Figure` without `src` to reserve an image slot with the right aspect ratio and caption, then add the asset under `public/docs` and pass `src` when it is ready:

```mdx
<Figure
  alt="The Create link sheet with Email Protection on and Allow Download off."
  caption="Create link sheet."
  width={720}
  height={420}
/>
```

`width` and `height` set the reserved aspect ratio. Keep descriptive `alt` text even while the slot is empty.

## Checks

```bash
pnpm check
pnpm build
```

`pnpm check` runs Prettier, ESLint, the Node tests, TypeScript, and `docs:check`. The docs check validates that every listed page exists, every page is listed, icon names are valid Lucide exports, icons appear on section folders only, frontmatter has a title and description, no duplicate titles exist in one folder, local assets and root-relative links resolve, no raw HTML layout tags are used, anchor spacing is consistent, the OpenAPI spec is in sync, and generated API pages are current.

CI runs `pnpm check` and `pnpm build` on pushes to `main` and on pull requests.

## API reference

The API reference is generated from `openapi.json`, a docs-patched copy of the product's OpenAPI 3.1 document in `contracts/openapi.json`. The current spec has 188 operations across 142 paths. The authoritative spec is [`packages/sdk/openapi.json`](https://github.com/AshishViradiya153/Hvelv/blob/main/packages/sdk/openapi.json) in the Hvelv product repository.

To refresh the spec, copy the product's OpenAPI 3.1 document into `contracts/openapi.json`, then run:

```bash
pnpm docs:sync
pnpm docs:generate
```

`pnpm docs:check` verifies `openapi.json` against `contracts/openapi.json` and checks that generated pages are current, so CI fails if the patches or generated MDX drift. `docs:sync` reapplies docs-only patches:

- Absolute Cloud and local server URLs.
- Tag names: `Datarooms` to `Data rooms`, `API Keys` to `API keys`, and `Brand Kits` to `Branding`. Routes tagged `Other` are regrouped into Analytics, Viewers, Branding, Links, Documents, or Folders by path.
- Prose fixes such as `Advanced+` to `Advanced`, `Dataroom-scoped` to `Data room-scoped`, and `stamped on every response` to `stamped on API responses`.
- Short operation descriptions for endpoints whose product description was only the operation name, plus a session-auth security scheme for session-only routes.
- Permission-key prose rewritten to the product's **Admin**/**Owner** minimum-role model.
- The `POST /uploads` idempotency parameter notes the 30-minute replay window.
- The public `GET /errors` operation drops its impossible `401` response.

Do not copy the product spec directly; the patches keep navigation, Try It, plan names, and field names correct. Edit the synced spec or the sync script, not the generated MDX. The generator creates one page per operation and prunes unlisted pages, so list the pages you want to keep in the tag's `meta.json`. Hand-written pages under `content/docs/api-reference/` and `content/docs/api-reference/guides/` are not overwritten by the generator.

## Webhooks

- `content/docs/webhooks/index.mdx`: delivery contract, setup, and headers
- `content/docs/webhooks/signatures.mdx`: Standard Webhooks verification and replay protection
- `content/docs/webhooks/events.mdx`: event catalog and payload envelope
- `content/docs/webhooks/deliveries-and-retries.mdx`: retries, endpoint health, and history
- `content/docs/webhooks/secret-rotation.mdx`: secret rotation with a 24-hour overlap

## Marketing chrome

The docs site mirrors the marketing header:

- `components/DocsHeader.tsx`: sticky brand header with search, theme, GitHub, and sign-up actions
- `lib/config.ts`: app, site, GitHub, and proxy origin configuration
- `app/marketing.css` and `app/design-tokens.css`: brand tokens and header styles

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the contribution workflow and docs standards, [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community expectations, [SUPPORT.md](SUPPORT.md) for help, and [SECURITY.md](SECURITY.md) for private vulnerability reporting. Report suspected security vulnerabilities to [security@hvelv.io](mailto:security@hvelv.io), not in a public issue.

## License

MIT. See [LICENSE](LICENSE). The official SDK ([`@hvelv/sdk`](https://www.npmjs.com/package/@hvelv/sdk)) is also MIT. The Hvelv product repository ([`AshishViradiya153/Hvelv`](https://github.com/AshishViradiya153/Hvelv)) uses AGPL-3.0-only with the Hvelv Section 7 Application Exception and commercial files marked `@license Enterprise`.
