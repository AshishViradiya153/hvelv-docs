# hvelv-docs

Hvelv documentation site, built with [Fumadocs](https://fumadocs.dev) on
Next.js. Includes product docs, an OpenAPI API reference, and webhook guides.

- `content/docs/`: hand-written docs and webhook guides
- `content/docs/api-reference/`: generated from `openapi.json` (do not edit generated MDX)
- `openapi.json`: synced copy of the product's generated spec at `hvelv/apps/web/public/openapi.json`
- `scripts/generate-docs.mts`: regenerates the API reference

Run development server:

```bash
pnpm install
pnpm dev
```

Open http://localhost:3003 with your browser to see the result.

## Explore

In the project, you can see:

- `lib/source.ts`: Code for content source adapter, [`loader()`](https://fumadocs.dev/docs/headless/source-api) provides the interface to access your content.
- `lib/layout.shared.tsx`: Shared options for layouts, optional but preferred to keep.

| Route                     | Description                       |
| ------------------------- | --------------------------------- |
| `app/[[...slug]]`         | Docs layout and pages at the root. |
| `app/api/search/route.ts` | Route handler for search.          |

### Fumadocs MDX

Collections are defined with the [Macro API](https://fumadocs.dev/docs/mdx/macro) in `lib/source.ts`.

Read the [Introduction](https://fumadocs.dev/docs/mdx) for further details.

## Learn More

To learn more about Next.js and Fumadocs, take a look at the following
resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js
  features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.
- [Fumadocs](https://fumadocs.dev) - learn about Fumadocs

## Docs checks

```bash
pnpm check
pnpm build
```

`pnpm check` runs ESLint, TypeScript, and `scripts/check-docs.mjs`. The docs
check validates that every listed page exists, every page is listed, icon names
are valid Lucide exports, icons appear on section folders only, frontmatter has
a title and description, and no duplicate titles exist in one folder.

Navigation lives in `content/docs/**/meta.json`. Add an icon to a section folder,
not to a leaf page. Planned pages use `status: planned` and are excluded from
search and LLM output.

## API reference

The API reference is generated from `openapi.json`, a copy of the product's
generated spec. Refresh it from the product repo before regenerating:

```bash
# from the product repo: export the full (session-authenticated) spec,
# e.g. call getOpenApiDocument() in hvelv/apps/web/lib/api/openapi.ts and
# write it to a temp file, then back in this repo:
OPENAPI_SOURCE=/path/to/exported-openapi.json pnpm docs:sync
pnpm docs:generate
```

> **Sync status:** the converter handles `x-required-permissions` in its
> current `{ all, any }` object form (expanded to OpenAPI security
> requirements) as well as legacy flat `x-required-scopes`, strips the
> `x-*` extensions after conversion, and marks session-only operations
> with the `sessionAuth` scheme. With no `OPENAPI_SOURCE` set, `pnpm
> docs:sync` re-patches `./openapi.json` in place and warns that it is a
> self-copy. Do not hand-edit generated pages; refresh from a product
> export instead.

The product generator (`hvelv/apps/web/lib/api/openapi.ts`) adds request
and response examples, parameter descriptions, the `Hvelv-Version` request
parameter, idempotency response headers, and removes Zod safe-integer bounds.
`docs:sync` copies the product spec and reapplies the docs-only patches:

- Absolute Cloud and local server URLs, and the tag names `Data rooms` and `API keys`.
- Summary titles use `Data room` and `API key`.
- Prose fixes: `Advanced+` to `Advanced`, `processing` to `processingStatus`,
  `Dataroom-scoped` to `Data room-scoped`, `dataroom/link narrowing` to
  `data room/link narrowing`, and `stamped on every response` to
  `stamped on API responses`.
- The visit-documents description reports `404` for an unknown `viewId`. The
  webhook event catalog includes the `*.action` pattern, and the retry endpoint
  no longer claims to reuse the original idempotency key.
- The `POST /uploads` idempotency parameter notes the 30-minute replay window.
- The public `GET /errors` operation drops its impossible `401` response, and
  `expand` is removed from folder operations that do not support it.

Do not copy the product spec directly; the patches keep navigation, Try It,
plan names, and field names correct. Edit the synced spec, not the generated
MDX. Hand-written pages under `content/docs/api-reference/` and
`content/docs/api-reference/guides/` are not overwritten by the generator.

## Screenshots, media, and feedback

Reserve a screenshot slot anywhere in MDX with `<Screenshot />`. With no
`src` it renders a dashed placeholder box labeled by `title`; set `src` and
`alt` (or nest an image) to publish the real capture. Placeholders are
already inserted on the main how-to pages — find them with
`rg "<Screenshot" content/docs`.

```mdx
<Screenshot title="Create a link" />
<Screenshot src="/images/create-link.png" alt="Create link sheet" caption="The create-link sheet" />
<Screenshot title="Link settings" caption="Gate settings on a link">
  <img src="/images/link-settings.png" alt="Link settings" />
</Screenshot>
```

For recordings, use the existing `<Video src="…" title="…" />` (YouTube,
Vimeo, or a direct file) and `<Figure />` / `<Gallery />` for plain images.

A feedback widget is mounted on every page in `app/layout.tsx`
(`components/feedback-widget.tsx`): “Was this page helpful?” with an
optional comment, posting to `POST /api/feedback` (`app/api/feedback/route.ts`).
Set `FEEDBACK_WEBHOOK_URL` to forward submissions as JSON to your own
endpoint; without it, submissions are kept only in the visitor's browser
(`localStorage` key `hvelv-docs-feedback`), which is handy while testing.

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
- `app/marketing.css`: brand tokens and header styles
