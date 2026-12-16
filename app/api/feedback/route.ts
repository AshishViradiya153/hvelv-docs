import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

/**
 * Page-feedback intake for the docs feedback widget.
 *
 * Set FEEDBACK_WEBHOOK_URL to forward each submission as JSON to your own
 * endpoint (chat, CRM, or issue tracker). Without it, the widget still
 * records submissions in the visitor's browser local storage (key
 * `hvelv-docs-feedback`) and this route acknowledges receipt.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_json' },
      { status: 400 },
    );
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, error: 'invalid_body' }, { status: 400 });
  }

  const { helpful, comment, path } = body as Record<string, unknown>;
  if (typeof helpful !== 'boolean') {
    return NextResponse.json(
      { ok: false, error: 'helpful_required' },
      { status: 400 },
    );
  }

  const payload = {
    helpful,
    comment: typeof comment === 'string' ? comment.slice(0, 2000) : '',
    path:
      typeof path === 'string' && path.startsWith('/')
        ? path.slice(0, 500)
        : '',
    at: new Date().toISOString(),
    userAgent: request.headers.get('user-agent') ?? undefined,
  };

  const webhookUrl = process.env.FEEDBACK_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      // Delivery failure must not break the reader-facing widget.
    }
  }

  return NextResponse.json({ ok: true, delivered: Boolean(webhookUrl) });
}
