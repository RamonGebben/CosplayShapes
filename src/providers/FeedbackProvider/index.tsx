'use client';

import { useEffect, useRef, useState } from 'react';
import {
  FeedbackWidget,
  type FeedbackStatus,
} from '~/organisms/FeedbackWidget';
import {
  validateFeedback,
  type FeedbackContext,
  type FeedbackKind,
} from '~/utils/feedback';

const collectContext = (): FeedbackContext => ({
  url: window.location.href,
  pathname: window.location.pathname,
  search: window.location.search || undefined,
  title: document.title || undefined,
  viewport: `${window.innerWidth}x${window.innerHeight}`,
  userAgent: navigator.userAgent || undefined,
  referrer: document.referrer || undefined,
});

const readError = (raw: unknown): string | undefined => {
  if (typeof raw !== 'object' || raw === null || !('error' in raw)) {
    return undefined;
  }
  return typeof raw.error === 'string' ? raw.error : undefined;
};

/** App-level state and network boundary for the global feedback modal. */
export const FeedbackProvider = () => {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [message, setMessage] = useState('');
  const [replyTo, setReplyTo] = useState('');
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<FeedbackStatus>('idle');
  const [error, setError] = useState<string>();
  const openedAtRef = useRef(0);

  const resetForm = () => {
    setMessage('');
    setWebsite('');
    setStatus('idle');
    setError(undefined);
  };

  const handleOpen = () => {
    openedAtRef.current = Date.now();
    if (status === 'sent') resetForm();
    setOpen(true);
  };

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest('a[href="#feedback"]');
      if (!link) return;
      event.preventDefault();
      openedAtRef.current = Date.now();
      setKind('correction');
      setStatus(current => {
        if (current === 'sent') {
          setMessage('');
          setWebsite('');
          setError(undefined);
          return 'idle';
        }
        return current;
      });
      setOpen(true);
    };

    document.addEventListener('click', onDocumentClick);
    return () => document.removeEventListener('click', onDocumentClick);
  }, []);

  const handleClose = () => {
    setOpen(false);
    if (status === 'sent') resetForm();
  };

  const handleReset = () => {
    openedAtRef.current = Date.now();
    resetForm();
  };

  const handleSubmit = async () => {
    const payload = {
      kind,
      message,
      replyTo: replyTo.trim() || undefined,
      website,
      elapsedMs: Date.now() - openedAtRef.current,
      context: collectContext(),
    };

    const validation = validateFeedback(payload);
    if (!validation.ok) {
      setStatus('error');
      setError(validation.error);
      return;
    }

    setStatus('submitting');
    setError(undefined);

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        setStatus('error');
        setError(
          readError(body) ??
            'Could not send feedback right now. Please try again later.',
        );
        return;
      }

      setStatus('sent');
    } catch {
      setStatus('error');
      setError('Network error — please check your connection and try again.');
    }
  };

  return (
    <FeedbackWidget
      open={open}
      onOpen={handleOpen}
      onClose={handleClose}
      kind={kind}
      onKind={next => {
        setKind(next);
        if (status === 'error') {
          setStatus('idle');
          setError(undefined);
        }
      }}
      message={message}
      onMessage={next => {
        setMessage(next);
        if (status === 'error') {
          setStatus('idle');
          setError(undefined);
        }
      }}
      replyTo={replyTo}
      onReplyTo={next => {
        setReplyTo(next);
        if (status === 'error') {
          setStatus('idle');
          setError(undefined);
        }
      }}
      website={website}
      onWebsite={setWebsite}
      status={status}
      error={error}
      onSubmit={handleSubmit}
      onReset={handleReset}
    />
  );
};
