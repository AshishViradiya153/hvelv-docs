# Contributing to Hvelv Docs

Thanks for helping improve the documentation for [Hvelv](https://www.hvelv.io).

## Before you start

- Be respectful and collaborative. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- For non-trivial changes, open an issue first at https://github.com/AshishViradiya153/hvelv-docs/issues so maintainers can align on scope.
- Keep pull requests focused on one topic.
- Never commit secrets, credentials, or private keys. Report security issues privately as described in [SECURITY.md](SECURITY.md).

## Development setup

Prerequisites:

- Node.js `>=22.23.4` (see `.nvmrc`)
- pnpm `12.14.0` (see `package.json`)

```bash
pnpm install
pnpm dev
```

The docs site runs at [http://localhost:3003](http://localhost:3003).

## Quality checks

Run these before opening a pull request; CI runs both:

```bash
pnpm check   # Prettier, ESLint (zero warnings), node tests, TypeScript, docs checks
pnpm build   # production build
```

`docs:check` validates navigation, frontmatter, links, local assets, icons, anchor spacing, the OpenAPI sync, and generated API pages.

## Documentation standards

- Lead with the answer or task. Use short paragraphs, second person, active voice, and present tense.
- Give every page a `title` and one-sentence `description` in frontmatter. Use sentence case for titles and headings; start body headings at `##`.
- End instructional and reference pages with `## Related` linking 3-6 genuinely related pages.
- Use the shared components in `components/mdx/` rather than raw HTML.
- Use root-relative internal links and verify that they resolve.
- Keep product claims accurate. Do not invent UI labels, limits, permissions, plan entitlements, or API behavior.
- Put section icons in `meta.json` on folders only, and use valid Lucide icon names.
- Do not commit secrets, private customer data, or screenshots containing real account information.

## Architecture

- `lib/` is the foundation layer: content source, config, OpenAPI client, and media helpers.
- `components/` renders shared UI and MDX components on top of `lib/`.
- `app/` is the Next.js composition root: routes, layouts, styles, and metadata endpoints.
- ESLint enforces these boundaries with `no-restricted-imports`.

## Updating the API reference

Generated API pages live in `content/docs/api-reference/` and are regenerated from `contracts/openapi.json`. Do not edit generated MDX by hand.

1. Copy [`packages/sdk/openapi.json`](https://github.com/AshishViradiya153/Hvelv/blob/main/packages/sdk/openapi.json) from the Hvelv product repository into `contracts/openapi.json`.
2. Run `pnpm docs:sync` to produce the docs-patched `openapi.json`.
3. Run `pnpm docs:generate` to regenerate the pages.
4. Update the relevant `meta.json` lists so the pages you want appear in navigation.
5. Run `pnpm check` and `pnpm build`.

Edit `scripts/sync-openapi.mjs` when a patch needs to be applied consistently on every sync. See [README.md](README.md#api-reference) for the current patch list.

## Branch, commit, and PR flow

- `main` is the stable branch. Branch from `main` with a descriptive name such as `docs/link-gates` or `fix/api-navigation`.
- Use [Conventional Commits](https://www.conventionalcommits.org/) where practical, for example `docs: clarify link expiry`, `fix: repair broken internal link`, or `chore: sync OpenAPI spec`.
- Include a clear summary of what changed and why, linked issues when applicable, and screenshots for visual changes.
- Resolve review comments with follow-up commits so discussion history stays clear.

## Licensing

By contributing, you agree that your contributions are licensed under the MIT [LICENSE](LICENSE). The [Hvelv product repository](https://github.com/AshishViradiya153/Hvelv) has separate licensing terms.
