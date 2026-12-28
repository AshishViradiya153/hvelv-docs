# Security Policy

## Supported Versions

Security fixes are applied to:

| Version                | Supported          |
| ---------------------- | ------------------ |
| `main`                 | :white_check_mark: |
| Older release branches | :x:                |

## Reporting a Vulnerability

If you believe you have found a security issue (or a potential vulnerability), we strongly encourage you to report it privately.

Please do **not** open public GitHub issues or post proof-of-concept details publicly.

Instead, report privately by emailing:

- `security@hvelv.io`

Include:

- A clear description of the vulnerability
- Steps to reproduce
- Potential impact
- Any suggested mitigation
- Any proof-of-concept code (if available)

### Responsible disclosure expectations

If possible, avoid exploiting the issue beyond what is necessary to verify it. Keep the report and any sensitive details confidential until we have had a chance to triage and fix the problem.

### What to expect after you report

We aim to respond to your initial report within **one business day**.

After that, we will coordinate:

- Acknowledgment and initial triage (typically within the same week, depending on complexity)
- Ongoing status updates until a fix is available
- A disclosure timeline that is mutually agreed with you

## Bug Bounty / Rewards

Hvelv does not currently run a formal bug bounty program. If you would like to be credited for a good-faith report, we will consider reasonable acknowledgment after the issue is resolved.

## Public Discussion

If a patch is applied and enough time has passed for users to take the update, we may grant permission for you to discuss the details publicly. We will try to align on timing as part of the disclosure coordination.

## Legal Notice (Good-Faith Reporting)

Hvelv intends not to pursue legal action against individuals who submit reports in good faith and do not exploit vulnerabilities. This policy is intended to reduce friction and encourage responsible reporting; if there are exceptional circumstances, we may still need to address them on a case-by-case basis.

## Scope

In scope:

- `app/`, `components/`, `lib/`, `scripts/`, `proxy.ts`
- Production-impacting vulnerabilities in dependencies, the OpenAPI proxy, and deployment configuration
- Documentation content that could direct readers to unsafe behavior

Out of scope:

- Social engineering tests
- Denial-of-service tests that degrade shared infrastructure
- Reports without a reproducible path or clear impact
- Vulnerabilities in the Hvelv product or API (report those against
  `AshishViradiya153/Hvelv` using its `SECURITY.md`)

## Security Features

We regularly work on security improvements. For general security recommendations (not specific vulnerability reports), please open a discussion at https://github.com/AshishViradiya153/hvelv-docs/discussions.

If you are unsure whether something should be treated as a vulnerability report or a general suggestion, please default to the vulnerability reporting process above.
