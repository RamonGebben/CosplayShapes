import { describe, expect, it } from 'vitest';
import {
  buildFeedbackEmail,
  createRateLimiter,
  isLikelySpam,
  parseQueryParams,
  validateFeedback,
} from '.';

describe('validateFeedback', () => {
  it('accepts a valid submission with context and optional reply email', () => {
    const result = validateFeedback({
      kind: 'bug',
      message: 'The cone seam allowance clips on A4.',
      replyTo: 'maker@example.com',
      elapsedMs: 1000,
      context: {
        url: 'https://cosplayshapes.com/cone?h=20',
        pathname: '/cone',
        search: '?h=20',
        viewport: '1440x900',
      },
    });

    expect(result).toEqual({
      ok: true,
      data: {
        kind: 'bug',
        message: 'The cone seam allowance clips on A4.',
        replyTo: 'maker@example.com',
        elapsedMs: 1000,
        context: {
          url: 'https://cosplayshapes.com/cone?h=20',
          pathname: '/cone',
          search: '?h=20',
          title: undefined,
          viewport: '1440x900',
          userAgent: undefined,
          referrer: undefined,
        },
      },
    });
  });

  it('rejects too-short messages and invalid reply emails', () => {
    expect(validateFeedback({ kind: 'feature', message: 'hi' })).toEqual({
      ok: false,
      error: 'Please enter at least 5 characters.',
    });
    expect(
      validateFeedback({
        kind: 'correction',
        message: 'Typo on the cylinder page.',
        replyTo: 'not-an-email',
      }),
    ).toEqual({
      ok: false,
      error: 'Please enter a valid email address.',
    });
    expect(
      validateFeedback({
        kind: 'correction',
        message: 'Typo on the cylinder page.',
        replyTo: `${'a'.repeat(245)}@example.com`,
      }),
    ).toEqual({
      ok: false,
      error: 'Email address must be 254 characters or fewer.',
    });
  });

  it('collapses line breaks in context metadata', () => {
    const result = validateFeedback({
      kind: 'bug',
      message: 'Broken layout',
      context: { title: 'Cone\nInjected: value' },
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.context?.title).toBe('Cone Injected: value');
    }
  });

  it('accepts honeypot-filled payloads so the route can drop them silently', () => {
    const result = validateFeedback({
      kind: 'other',
      message: '',
      website: 'https://spam.example',
    });
    expect(result.ok).toBe(true);
  });
});

describe('isLikelySpam', () => {
  it('flags honeypot submissions and instant bot submits', () => {
    expect(
      isLikelySpam({
        kind: 'bug',
        message: 'Valid looking message',
        website: 'spam',
      }),
    ).toBe(true);

    expect(
      isLikelySpam({
        kind: 'bug',
        message: 'Valid looking message',
        elapsedMs: 500,
      }),
    ).toBe(true);

    expect(
      isLikelySpam({
        kind: 'bug',
        message: 'Valid looking message',
        elapsedMs: 3000,
      }),
    ).toBe(false);
  });
});

describe('parseQueryParams', () => {
  it('parses query strings into entries', () => {
    expect(parseQueryParams('?u=cm&h=20&t=5')).toEqual([
      ['u', 'cm'],
      ['h', '20'],
      ['t', '5'],
    ]);
    expect(parseQueryParams('')).toEqual([]);
  });
});

describe('buildFeedbackEmail', () => {
  it('builds escaped HTML, readable text, and single-line subject with context', () => {
    const email = buildFeedbackEmail({
      kind: 'correction',
      message: 'Check <angle>\non cone page',
      replyTo: 'cosplayer@example.com',
      context: {
        url: 'https://cosplayshapes.com/cone?h=20&d=12',
        pathname: '/cone',
        search: '?h=20&d=12',
        viewport: '390x844',
      },
      serverUserAgent: 'TestBrowser/1.0',
      submittedAt: new Date('2026-12-04T12:00:00.000Z'),
    });

    expect(email.subject).toBe(
      '[CosplayShapes · Content correction] /cone: Check <angle> on cone page',
    );
    expect(email.text).toContain('Parameters: h=20, d=12');
    expect(email.text).toContain('User-Agent: TestBrowser/1.0');
    expect(email.html).toContain('Check &lt;angle&gt;');
  });

  it('keeps a client-supplied pathname with line breaks on one subject line', () => {
    const email = buildFeedbackEmail({
      kind: 'bug',
      message: 'Broken export',
      context: { pathname: '/cone\r\nBcc: someone@example.com' },
      submittedAt: new Date('2026-12-04T12:00:00.000Z'),
    });

    expect(email.subject).not.toMatch(/[\r\n]/);
  });
});

describe('createRateLimiter', () => {
  it('allows up to maxRequests inside the window and resets after', () => {
    const allow = createRateLimiter({ maxRequests: 2, windowMs: 1000 });
    expect(allow('1.2.3.4', 100)).toBe(true);
    expect(allow('1.2.3.4', 200)).toBe(true);
    expect(allow('1.2.3.4', 300)).toBe(false);
    expect(allow('1.2.3.4', 1200)).toBe(true);
  });
});
