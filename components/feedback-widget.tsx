'use client';

import { useEffect, useRef, useState } from 'react';

import { usePathname } from 'next/navigation';

import { Check, MessageSquare, Send, ThumbsDown, ThumbsUp, X } from 'lucide-react';

const STORAGE_KEY = 'hvelv-docs-feedback';

type FeedbackRecord = {
  helpful: boolean;
  comment: string;
  path: string;
  at: string;
};

function saveLocally(record: FeedbackRecord) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const existing: FeedbackRecord[] = raw ? JSON.parse(raw) : [];
    existing.push(record);
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(existing.slice(-50)),
    );
  } catch {
    // Storage can be unavailable (private mode); the POST below still runs.
  }
}

export function FeedbackWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [helpful, setHelpful] = useState<boolean | null>(null);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector('textarea')?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, sent]);

  async function submit() {
    if (helpful === null || sending) return;
    setSending(true);
    const record: FeedbackRecord = {
      helpful,
      comment: comment.trim(),
      path: pathname ?? '/',
      at: new Date().toISOString(),
    };
    saveLocally(record);
    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(record),
      });
    } catch {
      // Kept in local storage; nothing else to do for the reader.
    }
    setSending(false);
    setSent(true);
  }

  function close() {
    setOpen(false);
    setSent(false);
    setHelpful(null);
    setComment('');
    toggleRef.current?.focus();
  }

  const panelStyle = {
    backgroundColor: 'var(--color-fd-popover)',
    color: 'var(--color-fd-popover-foreground)',
    borderColor: 'var(--color-fd-border)',
  } as const;

  const thumbButtonStyle = (selected: boolean) =>
    selected
      ? {
          backgroundColor: 'var(--color-fd-primary)',
          color: 'var(--color-fd-primary-foreground)',
          borderColor: 'var(--color-fd-primary)',
        }
      : panelStyle;

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2">
      {open ? (
        <div
          ref={panelRef}
          id="docs-feedback-panel"
          role="dialog"
          aria-label="Send page feedback"
          className="w-80 max-w-[calc(100vw-2rem)] space-y-3 rounded-2xl border p-4 shadow-xl"
          style={panelStyle}
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium">Was this page helpful?</p>
            <button
              type="button"
              onClick={close}
              aria-label="Close feedback"
              className="rounded-md p-1 opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-fd-ring)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {sent ? (
            <div className="space-y-3" role="status">
              <p className="flex items-center gap-2 text-sm">
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                Thanks for your feedback.
              </p>
              <button
                type="button"
                onClick={close}
                className="w-full rounded-lg border px-3 py-1.5 text-sm font-medium"
                style={panelStyle}
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setHelpful(true)}
                  aria-pressed={helpful === true}
                  aria-label="Yes, this page was helpful"
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-fd-ring)]"
                  style={thumbButtonStyle(helpful === true)}
                >
                  <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setHelpful(false)}
                  aria-pressed={helpful === false}
                  aria-label="No, this page was not helpful"
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-fd-ring)]"
                  style={thumbButtonStyle(helpful === false)}
                >
                  <ThumbsDown className="h-4 w-4" aria-hidden="true" />
                  No
                </button>
              </div>
              <label htmlFor="docs-feedback-comment" className="sr-only">
                What could be better? (optional)
              </label>
              <textarea
                id="docs-feedback-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="What could be better? (optional)"
                className="w-full resize-none rounded-lg border bg-transparent px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-fd-ring)]"
                style={panelStyle}
              />
              <button
                type="button"
                onClick={submit}
                disabled={helpful === null || sending}
                className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-fd-ring)]"
                style={{
                  backgroundColor: 'var(--color-fd-primary)',
                  color: 'var(--color-fd-primary-foreground)',
                }}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {sending ? 'Sending…' : 'Send feedback'}
              </button>
            </>
          )}
        </div>
      ) : null}

      <button
        ref={toggleRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls="docs-feedback-panel"
        aria-haspopup="dialog"
        className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-fd-ring)]"
        style={panelStyle}
      >
        <MessageSquare className="h-4 w-4" aria-hidden="true" />
        Feedback
      </button>
    </div>
  );
}
