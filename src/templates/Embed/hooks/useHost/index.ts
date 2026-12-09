import { useEffect, useEffectEvent, useSyncExternalStore } from 'react';
import {
  embedMessage,
  parseHostMessage,
  type EmbedMessageBody,
  type HostMessage,
} from '~/utils/embedProtocol';

const framed = () => typeof window !== 'undefined' && window.parent !== window;

/**
 * Tells the page framing the embed what happened. Posted to any origin: the
 * embed can't know its host, and what it sends is only the public share
 * query. Hosts check `event.origin` themselves. Opened on its own, it's a
 * no-op.
 */
export const postToHost = (body: EmbedMessageBody) => {
  if (framed()) window.parent.postMessage(embedMessage(body), '*');
};

/**
 * Hands over messages from the framing page that follow the protocol. Any
 * host may drive its own embed, so the origin isn't checked, only that the
 * message comes from the parent window.
 */
export const useHostMessages = (onMessage: (message: HostMessage) => void) => {
  const handle = useEffectEvent(onMessage);
  useEffect(() => {
    if (!framed()) return undefined;
    const listener = (event: MessageEvent) => {
      if (event.source !== window.parent) return;
      const message = parseHostMessage(event.data);
      if (message) handle(message);
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, []);
};

/**
 * The framing page's hostname when the browser tells us: Chrome and Safari
 * list ancestor origins; elsewhere the referrer usually carries it.
 */
const readHostname = () => {
  const ancestor = window.location.ancestorOrigins?.[0];
  const source = ancestor ?? document.referrer;
  if (!source) return undefined;
  try {
    return new URL(source).hostname || undefined;
  } catch {
    return undefined;
  }
};

const never = () => () => {};

/**
 * The host's hostname, for the attribution link. Unknown while rendering on
 * the server; it never changes once the frame has loaded.
 */
export const useHostname = () =>
  useSyncExternalStore(
    never,
    () => (framed() ? readHostname() : undefined),
    () => undefined,
  );
