import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ORIGINAL_ENV = { ...process.env };

const loadRoute = async () => {
  vi.resetModules();
  return import('./route');
};

const jsonRequest = (
  body: unknown,
  headers: Record<string, string> = {},
): Request =>
  new Request('https://cosplayshapes.com/api/feedback', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

describe('POST /api/feedback', () => {
  beforeEach(() => {
    process.env = {
      ...ORIGINAL_ENV,
      RESEND_API_KEY: 're_test_key',
      FEEDBACK_TO_EMAIL: 'inbox@cosplayshapes.com',
      FEEDBACK_FROM_EMAIL: 'Feedback <feedback@cosplayshapes.com>',
    };
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('returns 400 for malformed JSON', async () => {
    const { POST } = await loadRoute();
    const response = await POST(jsonRequest('{not-json'));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: 'Invalid request body.',
    });
  });

  it('returns 400 for invalid feedback payloads', async () => {
    const { POST } = await loadRoute();
    const response = await POST(jsonRequest({ kind: 'bug', message: 'hi' }));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: 'Please enter at least 5 characters.',
    });
  });

  it('drops honeypot and instant-submit spam silently without calling Resend', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { POST } = await loadRoute();

    const honeypotResponse = await POST(
      jsonRequest({
        kind: 'other',
        message: 'buy now',
        website: 'https://spam.example',
      }),
    );
    expect(honeypotResponse.status).toBe(200);
    await expect(honeypotResponse.json()).resolves.toEqual({ ok: true });

    const fastResponse = await POST(
      jsonRequest({
        kind: 'bug',
        message: 'Valid looking spam',
        elapsedMs: 300,
      }),
    );
    expect(fastResponse.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 503 when Resend environment variables are not configured', async () => {
    delete process.env.RESEND_API_KEY;
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { POST } = await loadRoute();

    const response = await POST(
      jsonRequest({
        kind: 'bug',
        message: 'Cone seam allowance looks off.',
        elapsedMs: 2500,
      }),
    );

    expect(response.status).toBe(503);
    expect(errorSpy).toHaveBeenCalled();
  });

  it('forwards valid submissions to Resend and returns 200', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ id: 'email_123' }), { status: 200 }),
      );
    vi.stubGlobal('fetch', fetchMock);
    const { POST } = await loadRoute();

    const response = await POST(
      jsonRequest(
        {
          kind: 'feature',
          message: 'Please add a teardrop pauldron shape.',
          replyTo: 'maker@example.com',
          elapsedMs: 3000,
          context: { pathname: '/cone', search: '?h=20' },
        },
        { 'x-forwarded-for': '203.0.113.10' },
      ),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init.method).toBe('POST');
    const sent = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(sent).toMatchObject({
      from: 'Feedback <feedback@cosplayshapes.com>',
      to: ['inbox@cosplayshapes.com'],
      reply_to: 'maker@example.com',
      subject:
        '[CosplayShapes · Feature request] /cone: Please add a teardrop pauldron shape.',
    });
  });

  it('returns 502 when Resend returns an error response', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response('bad gateway', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { POST } = await loadRoute();

    const response = await POST(
      jsonRequest({
        kind: 'bug',
        message: 'Export fails on mobile Safari.',
        elapsedMs: 2500,
      }),
    );

    expect(response.status).toBe(502);
    expect(errorSpy).toHaveBeenCalled();
  });

  it('enforces the per-IP rate limit with 429', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(() =>
        Promise.resolve(
          new Response(JSON.stringify({ id: 'ok' }), { status: 200 }),
        ),
      );
    vi.stubGlobal('fetch', fetchMock);
    const { POST } = await loadRoute();

    const makeValid = () =>
      jsonRequest(
        {
          kind: 'bug',
          message: 'Repeated submission test.',
          elapsedMs: 2500,
        },
        { 'x-real-ip': '198.51.100.42' },
      );

    for (let index = 0; index < 5; index += 1) {
      const okResponse = await POST(makeValid());
      expect(okResponse.status).toBe(200);
    }

    const limitedResponse = await POST(makeValid());
    expect(limitedResponse.status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });
});
