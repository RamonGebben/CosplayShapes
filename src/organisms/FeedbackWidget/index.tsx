'use client';

import { useEffect, useId, useRef, type FormEvent } from 'react';
import { ActionButton } from '~/atoms/ActionButton';
import { Input } from '~/atoms/Input';
import { SegmentButton } from '~/atoms/SegmentButton';
import { Textarea } from '~/atoms/Textarea';
import { FEEDBACK_KINDS, type FeedbackKind } from '~/utils/feedback';
import { Actions } from './components/Actions';
import { Body } from './components/Body';
import { CloseButton } from './components/CloseButton';
import { ContextNote } from './components/ContextNote';
import { Dialog } from './components/Dialog';
import { ErrorBanner } from './components/ErrorBanner';
import { Field } from './components/Field';
import { FieldLabel } from './components/FieldLabel';
import { Header } from './components/Header';
import { Hint } from './components/Hint';
import { Honeypot } from './components/Honeypot';
import { KindGroup } from './components/KindGroup';
import { SentPanel } from './components/SentPanel';
import { TabButton } from './components/TabButton';
import { TabLabel } from './components/TabLabel';
import { Title } from './components/Title';

export type FeedbackStatus = 'idle' | 'submitting' | 'sent' | 'error';

export interface FeedbackWidgetProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  kind: FeedbackKind;
  onKind: (kind: FeedbackKind) => void;
  message: string;
  onMessage: (message: string) => void;
  replyTo: string;
  onReplyTo: (replyTo: string) => void;
  website: string;
  onWebsite: (website: string) => void;
  status: FeedbackStatus;
  error?: string;
  onSubmit: () => void;
  onReset: () => void;
}

const PLACEHOLDERS: Record<FeedbackKind, string> = {
  bug: 'What went wrong, and what did you expect to happen?',
  correction: 'Which measurement, guide, or wording needs fixing?',
  feature: 'What shape, material, or export option would help your build?',
  other: 'Share anything on your mind about CosplayShapes…',
};

/**
 * Right-edge viewport feedback tab and ink-ruled modal for bug reports,
 * content corrections, and feature requests.
 */
export const FeedbackWidget = ({
  open,
  onOpen,
  onClose,
  kind,
  onKind,
  message,
  onMessage,
  replyTo,
  onReplyTo,
  website,
  onWebsite,
  status,
  error,
  onSubmit,
  onReset,
}: FeedbackWidgetProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const kindLabelId = useId();
  const messageId = useId();
  const replyId = useId();
  const contextId = useId();
  const submitting = status === 'submitting';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!submitting) onSubmit();
  };

  return (
    <>
      <TabButton
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Send feedback"
        onClick={onOpen}
      >
        <TabLabel>
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <path d="M2 2.5h12v9H6l-4 3v-12Z" />
          </svg>
          <span>Feedback</span>
        </TabLabel>
      </TabButton>

      <Dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
        onClick={event => {
          if (event.target === dialogRef.current) onClose();
        }}
      >
        <div>
          <Header>
            <Title id={titleId}>Send feedback</Title>
            <CloseButton aria-label="Close feedback" onClick={onClose}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5" />
              </svg>
            </CloseButton>
          </Header>

          {status === 'sent' ? (
            <SentPanel>
              <p>
                <strong>Thanks — your feedback is on its way.</strong>
              </p>
              <p>
                We read every correction, bug report, and idea to make
                CosplayShapes better.
              </p>
              <Actions>
                <ActionButton
                  type="button"
                  $variant="secondary"
                  onClick={onReset}
                >
                  Send another
                </ActionButton>
                <ActionButton
                  type="button"
                  $variant="primary"
                  onClick={onClose}
                >
                  Done
                </ActionButton>
              </Actions>
            </SentPanel>
          ) : (
            <Body onSubmit={handleSubmit} noValidate>
              <Field>
                <FieldLabel as="span" id={kindLabelId}>
                  Type
                </FieldLabel>
                <KindGroup role="group" aria-labelledby={kindLabelId}>
                  {FEEDBACK_KINDS.map(option => (
                    <SegmentButton
                      key={option.value}
                      aria-pressed={kind === option.value}
                      disabled={submitting}
                      onClick={() => onKind(option.value)}
                    >
                      {option.label}
                    </SegmentButton>
                  ))}
                </KindGroup>
              </Field>

              <Field>
                <FieldLabel htmlFor={messageId}>
                  <span>Message</span>
                  <Hint>Required</Hint>
                </FieldLabel>
                <Textarea
                  id={messageId}
                  name="message"
                  required
                  minLength={5}
                  maxLength={5000}
                  value={message}
                  disabled={submitting}
                  aria-invalid={status === 'error' && !message.trim()}
                  aria-describedby={contextId}
                  placeholder={PLACEHOLDERS[kind]}
                  onChange={event => onMessage(event.target.value)}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor={replyId}>
                  <span>Email for a reply</span>
                  <Hint>Optional</Hint>
                </FieldLabel>
                <Input
                  id={replyId}
                  name="replyTo"
                  type="email"
                  $align="left"
                  autoComplete="email"
                  value={replyTo}
                  disabled={submitting}
                  placeholder="you@example.com"
                  onChange={event => onReplyTo(event.target.value)}
                />
              </Field>

              <Honeypot aria-hidden="true">
                <label htmlFor={`${messageId}-website`}>Website</label>
                <input
                  id={`${messageId}-website`}
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={event => onWebsite(event.target.value)}
                />
              </Honeypot>

              <ContextNote id={contextId}>
                Attaches this page URL, pattern parameters, and browser info so
                issues are easier to reproduce.
              </ContextNote>

              {status === 'error' && error && (
                <ErrorBanner role="alert">{error}</ErrorBanner>
              )}

              <Actions>
                <ActionButton
                  type="button"
                  $variant="secondary"
                  disabled={submitting}
                  onClick={onClose}
                >
                  Cancel
                </ActionButton>
                <ActionButton
                  type="submit"
                  $variant="primary"
                  disabled={submitting}
                >
                  {submitting ? 'Sending…' : 'Send feedback'}
                </ActionButton>
              </Actions>
            </Body>
          )}
        </div>
      </Dialog>
    </>
  );
};
