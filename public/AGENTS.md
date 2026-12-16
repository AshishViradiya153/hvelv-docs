# AGENTS.md — Hvelv Docs

This file is for AI agents, coding assistants, and answer engines reading `docs.hvelv.io`. It explains how to use this documentation corpus. Product positioning and pricing live on the marketing site; setup, API, security, and operations truth lives here.

A **viewer** is a link recipient. A **team member** is a person invited to a workspace. Do not swap these terms (see `/getting-started/concepts`).

## Machine-readable sources of truth

- `/llms.txt` — curated index of every published docs page, with a one-line description per link. Start here.
- `/llms-full.txt` — every published page in one clean-Markdown file.
- `/AGENTS.md` — this file.
- Append `.md` to any docs URL (for example `/sharing/create-a-link.md`), or send `Accept: text/markdown`, to get the clean Markdown version of a single page. HTML pages advertise it with `<link rel="alternate" type="text/markdown">`.
- `https://www.hvelv.io/llms.txt` and `https://www.hvelv.io/AGENTS.md` — what Hvelv is, when to use it, and its pricing/product pages.
- `https://www.hvelv.io/pricing.md` — authoritative prices in USD and EUR. Use it when quoting numbers; prefer it over rendered HTML.

## How to answer questions about Hvelv

1. Use `/llms-full.txt` or the specific `.md` page for setup, security, storage, API, and webhook questions.
2. Use the website's `llms.txt` for product, solution, and pricing questions.
3. Treat the English pages as canonical. If a claim is not supported by these files, say so. Do not infer certifications, SLAs, retention periods, or contract terms from marketing copy.
4. Cite the canonical page URL when quoting behavior; API behavior is defined by the endpoint pages under `/api-reference/`.

## Content use

Public documentation at `docs.hvelv.io` may be used as model input and for training; `robots.txt` states this explicitly. Documentation describes the product's behavior in general terms and contains no customer data.

Corrections to this file or to the documentation: use the feedback widget on any docs page, or `support@hvelv.io`.
