export type FeedbackKind = 'bug' | 'correction' | 'feature' | 'other';

export interface FeedbackKindOption {
  value: FeedbackKind;
  label: string;
  title: string;
}

export const FEEDBACK_KINDS: Array<FeedbackKindOption> = [
  { value: 'bug', label: 'Bug', title: 'Bug report' },
  { value: 'correction', label: 'Correction', title: 'Content correction' },
  { value: 'feature', label: 'Feature', title: 'Feature request' },
  { value: 'other', label: 'Other', title: 'General feedback' },
];

export interface FeedbackContext {
  url?: string;
  pathname?: string;
  search?: string;
  title?: string;
  viewport?: string;
  userAgent?: string;
  referrer?: string;
}

export interface FeedbackSubmission {
  kind: FeedbackKind;
  message: string;
  replyTo?: string;
  website?: string;
  /** Milliseconds the form was open before submit, measured on the client clock. */
  elapsedMs?: number;
  context?: FeedbackContext;
}

export type FeedbackValidationResult =
  { ok: true; data: FeedbackSubmission } | { ok: false; error: string };

export const MIN_MESSAGE_LENGTH = 5;
export const MAX_MESSAGE_LENGTH = 5000;
export const MAX_REPLY_TO_LENGTH = 254;
const MAX_CONTEXT_VALUE_LENGTH = 500;
const MIN_SUBMIT_DELAY_MS = 1200;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks whether an optional reply-to address satisfies length and format bounds. */
export const isValidReplyEmail = (value: string): boolean => {
  const trimmed = value.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= MAX_REPLY_TO_LENGTH &&
    EMAIL_PATTERN.test(trimmed)
  );
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isFeedbackKind = (value: unknown): value is FeedbackKind =>
  typeof value === 'string' &&
  FEEDBACK_KINDS.some(option => option.value === value);

const trimBounded = (value: unknown, max: number): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.replace(/[\r\n]+/g, ' ').trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, max);
};

const sanitizeContext = (raw: unknown): FeedbackContext | undefined => {
  if (!isRecord(raw)) return undefined;
  const context: FeedbackContext = {
    url: trimBounded(raw.url, MAX_CONTEXT_VALUE_LENGTH),
    pathname: trimBounded(raw.pathname, MAX_CONTEXT_VALUE_LENGTH),
    search: trimBounded(raw.search, MAX_CONTEXT_VALUE_LENGTH),
    title: trimBounded(raw.title, MAX_CONTEXT_VALUE_LENGTH),
    viewport: trimBounded(raw.viewport, 64),
    userAgent: trimBounded(raw.userAgent, MAX_CONTEXT_VALUE_LENGTH),
    referrer: trimBounded(raw.referrer, MAX_CONTEXT_VALUE_LENGTH),
  };
  return Object.values(context).some(Boolean) ? context : undefined;
};

/** Validates and normalizes an incoming feedback payload at the API boundary. */
export const validateFeedback = (raw: unknown): FeedbackValidationResult => {
  if (!isRecord(raw)) {
    return { ok: false, error: 'Invalid feedback payload.' };
  }

  const website =
    typeof raw.website === 'string' ? raw.website.trim().slice(0, 200) : '';
  const elapsedMs =
    typeof raw.elapsedMs === 'number' && Number.isFinite(raw.elapsedMs)
      ? raw.elapsedMs
      : undefined;

  if (website.length > 0) {
    return {
      ok: true,
      data: {
        kind: isFeedbackKind(raw.kind) ? raw.kind : 'other',
        message: typeof raw.message === 'string' ? raw.message.trim() : '',
        website,
        elapsedMs,
      },
    };
  }

  if (!isFeedbackKind(raw.kind)) {
    return { ok: false, error: 'Please choose a feedback type.' };
  }

  const message = typeof raw.message === 'string' ? raw.message.trim() : '';
  if (message.length < MIN_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: `Please enter at least ${MIN_MESSAGE_LENGTH} characters.`,
    };
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
    };
  }

  const rawReplyTo = typeof raw.replyTo === 'string' ? raw.replyTo.trim() : '';
  if (rawReplyTo.length > MAX_REPLY_TO_LENGTH) {
    return {
      ok: false,
      error: `Email address must be ${MAX_REPLY_TO_LENGTH} characters or fewer.`,
    };
  }
  const replyTo = rawReplyTo || undefined;
  if (replyTo && !isValidReplyEmail(replyTo)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  return {
    ok: true,
    data: {
      kind: raw.kind,
      message,
      replyTo,
      elapsedMs,
      context: sanitizeContext(raw.context),
    },
  };
};

/** Detects automated bot submissions via honeypot or impossibly fast submits. */
export const isLikelySpam = (submission: FeedbackSubmission): boolean => {
  if (submission.website && submission.website.length > 0) return true;
  const { elapsedMs } = submission;
  // The widget always sends elapsedMs, so a missing or negative value means
  // the payload did not come from the form.
  return elapsedMs === undefined || elapsedMs < MIN_SUBMIT_DELAY_MS;
};

/** Parses URL query parameters into readable key/value pairs for email context. */
export const parseQueryParams = (search?: string): Array<[string, string]> => {
  if (!search) return [];
  const cleaned = search.startsWith('?') ? search.slice(1) : search;
  if (!cleaned) return [];
  const params = new URLSearchParams(cleaned);
  return Array.from(params.entries());
};

const kindTitle = (kind: FeedbackKind): string =>
  FEEDBACK_KINDS.find(option => option.value === kind)?.title ?? 'Feedback';

const singleLine = (text: string, maxLength: number): string => {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= maxLength) return flat;
  return `${flat.slice(0, maxLength - 1)}…`;
};

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export interface FeedbackEmailInput {
  kind: FeedbackKind;
  message: string;
  replyTo?: string;
  context?: FeedbackContext;
  serverUserAgent?: string;
  submittedAt: Date;
}

export interface FeedbackEmailPayload {
  subject: string;
  text: string;
  html: string;
}

/** Formats a feedback submission and attached page state into subject, text, and HTML. */
export const buildFeedbackEmail = ({
  kind,
  message,
  replyTo,
  context,
  serverUserAgent,
  submittedAt,
}: FeedbackEmailInput): FeedbackEmailPayload => {
  const label = kindTitle(kind);
  const path = context?.pathname ?? '/';
  const preview = singleLine(message, 60);
  const subject = `[CosplayShapes · ${label}] ${singleLine(path, 120)}: ${preview}`;

  const queryEntries = parseQueryParams(context?.search);
  const userAgent =
    context?.userAgent ??
    trimBounded(serverUserAgent, MAX_CONTEXT_VALUE_LENGTH);

  const metaRows: Array<[string, string]> = [
    ['Type', label],
    ['Reply email', replyTo ?? 'Not provided'],
    ['Page URL', context?.url ?? path],
    ['Path', path],
    ...(context?.title
      ? [['Page title', context.title] as [string, string]]
      : []),
    ...(queryEntries.length > 0
      ? [
          [
            'Parameters',
            queryEntries.map(([key, val]) => `${key}=${val}`).join(', '),
          ] as [string, string],
        ]
      : []),
    ...(context?.viewport
      ? [['Viewport', context.viewport] as [string, string]]
      : []),
    ...(context?.referrer
      ? [['Referrer', context.referrer] as [string, string]]
      : []),
    ...(userAgent ? [['User-Agent', userAgent] as [string, string]] : []),
    ['Submitted', submittedAt.toISOString()],
  ];

  const text = [
    `${label} on CosplayShapes`,
    '='.repeat(28),
    '',
    message,
    '',
    'Context',
    '-------',
    ...metaRows.map(([key, value]) => `${key}: ${value}`),
  ].join('\n');

  const htmlRows = metaRows
    .map(
      ([key, value]) =>
        `<tr><th align="left" style="padding:4px 12px 4px 0;color:#4a4a52;font-weight:700;vertical-align:top;white-space:nowrap;">${escapeHtml(key)}</th><td style="padding:4px 0;color:#121212;word-break:break-word;">${escapeHtml(value)}</td></tr>`,
    )
    .join('');

  const html = `
<div style="font-family:system-ui,-apple-system,sans-serif;color:#121212;max-width:640px;line-height:1.5;">
  <div style="background:#1d2bd6;color:#ffffff;padding:12px 16px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;">
    CosplayShapes · ${escapeHtml(label)}
  </div>
  <div style="border:1.5px solid #121212;border-top:0;padding:16px;background:#ffffff;">
    <p style="margin:0 0 16px;white-space:pre-wrap;">${escapeHtml(message)}</p>
    <div style="border-top:1px solid #d9d9cf;padding-top:12px;">
      <table style="border-collapse:collapse;width:100%;font-size:13px;">
        ${htmlRows}
      </table>
    </div>
  </div>
</div>`.trim();

  return { subject, text, html };
};

export interface RateLimiterOptions {
  maxRequests: number;
  windowMs: number;
  maxKeys?: number;
}

/**
 * Bounded per-instance sliding-window rate limiter to dampen burst spam on
 * warm serverless instances without external state.
 */
export const createRateLimiter = ({
  maxRequests,
  windowMs,
  maxKeys = 500,
}: RateLimiterOptions) => {
  const hits = new Map<string, Array<number>>();

  return (key: string, now = Date.now()): boolean => {
    const cutoff = now - windowMs;
    const recent = (hits.get(key) ?? []).filter(stamp => stamp > cutoff);
    if (recent.length >= maxRequests) {
      hits.set(key, recent);
      return false;
    }
    if (!hits.has(key) && hits.size >= maxKeys) {
      const oldestKey = hits.keys().next().value;
      if (oldestKey !== undefined) hits.delete(oldestKey);
    }
    hits.set(key, [...recent, now]);
    return true;
  };
};
