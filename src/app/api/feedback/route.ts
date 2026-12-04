import { NextResponse } from 'next/server';
import {
  buildFeedbackEmail,
  createRateLimiter,
  isLikelySpam,
  validateFeedback,
} from '~/utils/feedback';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_FROM_EMAIL = 'CosplayShapes Feedback <onboarding@resend.dev>';

const allowRequest = createRateLimiter({
  maxRequests: 5,
  windowMs: 60_000,
});

const clientIp = (request: Request): string => {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
};

export const POST = async (request: Request) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400 },
    );
  }

  const validation = validateFeedback(body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  if (isLikelySpam(validation.data)) {
    return NextResponse.json({ ok: true });
  }

  if (!allowRequest(clientIp(request))) {
    return NextResponse.json(
      {
        error:
          'Too many feedback submissions. Please wait a minute and try again.',
      },
      { status: 429 },
    );
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const toEmail = process.env.FEEDBACK_TO_EMAIL?.trim();
  const fromEmail =
    process.env.FEEDBACK_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;

  if (!apiKey || !toEmail) {
    console.error(
      'Feedback endpoint missing RESEND_API_KEY or FEEDBACK_TO_EMAIL.',
    );
    return NextResponse.json(
      { error: 'Feedback delivery is not configured yet.' },
      { status: 503 },
    );
  }

  const { subject, text, html } = buildFeedbackEmail({
    kind: validation.data.kind,
    message: validation.data.message,
    replyTo: validation.data.replyTo,
    context: validation.data.context,
    serverUserAgent: request.headers.get('user-agent') ?? undefined,
    submittedAt: new Date(),
  });

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        ...(validation.data.replyTo
          ? { reply_to: validation.data.replyTo }
          : {}),
        subject,
        text,
        html,
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('Resend API error:', response.status, detail);
      return NextResponse.json(
        { error: 'Could not send feedback right now. Please try again later.' },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Failed to reach Resend API:', error);
    return NextResponse.json(
      { error: 'Could not send feedback right now. Please try again later.' },
      { status: 502 },
    );
  }
};
