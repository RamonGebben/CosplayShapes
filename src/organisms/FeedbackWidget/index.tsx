'use client';

import { useEffect, useId, useRef, type FormEvent } from 'react';
import { ActionButton } from '~/atoms/ActionButton';
import { Input } from '~/atoms/Input';
import { SegmentButton } from '~/atoms/SegmentButton';
import { Textarea } from '~/atoms/Textarea';
import {
  FEEDBACK_KINDS,
  isValidReplyEmail,
  MAX_MESSAGE_LENGTH,
  MAX_REPLY_TO_LENGTH,
  MIN_MESSAGE_LENGTH,
  type FeedbackKind,
} from '~/utils/feedback';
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
  const doneButtonRef = useRef<HTMLButtonElement>(null);
  const prevStatusRef = useRef<FeedbackStatus>(status);
  const titleId = useId();
  const kindLabelId = useId();
  const messageId = useId();
  const replyId = useId();
  const contextId = useId();
  const errorId = useId();
  const submitting = status === 'submitting';
  const hasError = status === 'error' && Boolean(error);
  const trimmedMessageLength = message.trim().length;
  const messageInvalid =
    status === 'error' &&
    (trimmedMessageLength < MIN_MESSAGE_LENGTH ||
      trimmedMessageLength > MAX_MESSAGE_LENGTH);
  const replyInvalid =
    status === 'error' &&
    replyTo.trim().length > 0 &&
    !isValidReplyEmail(replyTo);
  const pointerDownOnBackdropRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const previous = prevStatusRef.current;
    prevStatusRef.current = status;
    if (open && status === 'sent' && previous !== 'sent') {
      doneButtonRef.current?.focus();
    }
  }, [open, status]);

  const requestClose = () => {
    if (!submitting) onClose();
  };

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
          requestClose();
        }}
        onClose={() => {
          // The browser can close the dialog without a cancelable cancel event
          // (e.g. a repeated Escape); keep the controlled `open` state in sync.
          if (open) onClose();
        }}
        onPointerDown={event => {
          const dialog = dialogRef.current;
          if (!dialog || event.target !== dialog) {
            pointerDownOnBackdropRef.current = false;
            return;
          }
          // Clicks on the dialog's own scrollbar also target the dialog, so
          // only treat pointers outside its box as backdrop clicks.
          const rect = dialog.getBoundingClientRect();
          pointerDownOnBackdropRef.current =
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom;
        }}
        onClick={event => {
          const startedOnBackdrop = pointerDownOnBackdropRef.current;
          pointerDownOnBackdropRef.current = false;
          if (startedOnBackdrop && event.target === dialogRef.current) {
            requestClose();
          }
        }}
      >
        <div>
          <Header>
            <Title id={titleId}>Send feedback</Title>
            <CloseButton
              aria-label="Close feedback"
              disabled={submitting}
              onClick={requestClose}
            >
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
            <SentPanel role="status">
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
                  ref={doneButtonRef}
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
                  minLength={MIN_MESSAGE_LENGTH}
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={message}
                  disabled={submitting}
                  aria-invalid={messageInvalid}
                  aria-describedby={
                    hasError ? `${contextId} ${errorId}` : contextId
                  }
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
                  maxLength={MAX_REPLY_TO_LENGTH}
                  value={replyTo}
                  disabled={submitting}
                  aria-invalid={replyInvalid}
                  aria-describedby={hasError ? errorId : undefined}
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

              {hasError && (
                <ErrorBanner id={errorId} role="alert">
                  {error}
                </ErrorBanner>
              )}

              <Actions>
                <ActionButton
                  type="button"
                  $variant="secondary"
                  disabled={submitting}
                  onClick={requestClose}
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
