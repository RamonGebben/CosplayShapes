/**
 * The embed's public contract: the query params it reads on top of a share
 * link's settings, and the messages it trades with the page that frames it.
 * Hosts build against this, so a change here is an API change: add, don't
 * repurpose, and bump `PROTOCOL` when a message changes meaning.
 */

/** The postMessage protocol version this embed speaks. */
export const PROTOCOL = 1;

export const EMBED_MODES = ['view', 'edit'] as const;
export const EMBED_THEMES = ['light', 'dark', 'auto'] as const;
export const EMBED_LAYOUTS = ['auto', 'side', 'stack'] as const;

export type EmbedMode = (typeof EMBED_MODES)[number];
export type EmbedTheme = (typeof EMBED_THEMES)[number];
export type EmbedLayout = (typeof EMBED_LAYOUTS)[number];

export interface EmbedParams {
  mode: EmbedMode;
  theme: EmbedTheme;
  layout: EmbedLayout;
  /** The protocol the host asked for, when it's one this embed speaks. */
  protocolSupported: boolean;
}

type Query = Pick<URLSearchParams, 'get'>;

const oneOf = <T extends string>(
  values: ReadonlyArray<T>,
  value: unknown,
): T | undefined => values.find(item => item === value);

/** The embed's own params from its query; anything unknown takes the default. */
export const parseEmbedParams = (search: Query): EmbedParams => {
  const protocol = search.get('protocol');
  return {
    mode: oneOf(EMBED_MODES, search.get('mode')) ?? 'view',
    theme: oneOf(EMBED_THEMES, search.get('theme')) ?? 'auto',
    layout: oneOf(EMBED_LAYOUTS, search.get('layout')) ?? 'auto',
    protocolSupported: protocol === null || protocol === String(PROTOCOL),
  };
};

/** The embed params as a query, leaving out the defaults. */
export const embedParamsSearch = (params: Partial<EmbedParams>) =>
  new URLSearchParams(
    [
      ['mode', params.mode, 'view'],
      ['theme', params.theme, 'auto'],
      ['layout', params.layout, 'auto'],
    ].flatMap(([key, value, fallback]) =>
      value === undefined || value === fallback ? [] : [[key!, value]],
    ),
  ).toString();

export const ERROR_REASONS = [
  'unknown-shape',
  'bad-settings',
  'unsupported-protocol',
] as const;

export type ErrorReason = (typeof ERROR_REASONS)[number];

/** What the embed says about the pattern it shows. */
export interface PatternPayload {
  shape: string;
  /** Exactly a share link's query: `toSearch(state)`. */
  search: string;
  /** A short readable label, at most `SUMMARY_MAX` characters. */
  summary: string;
}

export const SUMMARY_MAX = 200;

/** Embed → host. */
export type EmbedMessage = {
  source: 'cosplayshapes';
  protocol: typeof PROTOCOL;
} & (
  | ({ type: 'ready' } & PatternPayload)
  | ({ type: 'change' } & PatternPayload)
  | { type: 'resize'; height: number }
  | { type: 'error'; reason: ErrorReason }
);

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

export type EmbedMessageBody = DistributiveOmit<
  EmbedMessage,
  'source' | 'protocol'
>;

/** Host → embed. */
export type HostMessage = {
  source: 'mycosplanner' | 'host';
  protocol: typeof PROTOCOL;
} & (
  { type: 'set-mode'; mode: EmbedMode } | { type: 'set-state'; search: string }
);

export const embedMessage = (body: EmbedMessageBody): EmbedMessage =>
  ({ source: 'cosplayshapes', protocol: PROTOCOL, ...body }) as EmbedMessage;

/**
 * Tells the page framing the embed what happened. Posted to any origin: the
 * embed can't know its host, and what it sends is only the public share
 * query. Hosts check `event.origin` themselves. Unframed, it does nothing.
 */
export const postToParent = (body: EmbedMessageBody) => {
  if (typeof window !== 'undefined' && window.parent !== window)
    window.parent.postMessage(embedMessage(body), '*');
};

/** A share query is a few hundred characters; anything far past it is junk. */
const SEARCH_MAX = 4000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isSearch = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= SEARCH_MAX;

const isPatternPayload = (
  data: Record<string, unknown>,
): data is Record<string, unknown> & PatternPayload =>
  typeof data.shape === 'string' &&
  isSearch(data.search) &&
  typeof data.summary === 'string' &&
  data.summary.length <= SUMMARY_MAX;

/**
 * A message from the host, or undefined for anything that isn't one this
 * protocol defines. Extra fields are dropped, not trusted.
 */
export const parseHostMessage = (data: unknown): HostMessage | undefined => {
  if (!isRecord(data)) return undefined;
  if (data.source !== 'mycosplanner' && data.source !== 'host')
    return undefined;
  if (data.protocol !== PROTOCOL) return undefined;
  const envelope = { source: data.source, protocol: PROTOCOL } as const;
  if (data.type === 'set-mode') {
    const mode = oneOf(EMBED_MODES, data.mode);
    return mode && { ...envelope, type: 'set-mode', mode };
  }
  if (data.type === 'set-state' && isSearch(data.search))
    return { ...envelope, type: 'set-state', search: data.search };
  return undefined;
};

/**
 * A message from the embed, or undefined for anything else: for hosts, and
 * for tests that stand in for one.
 */
export const parseEmbedMessage = (data: unknown): EmbedMessage | undefined => {
  if (!isRecord(data)) return undefined;
  if (data.source !== 'cosplayshapes' || data.protocol !== PROTOCOL)
    return undefined;
  switch (data.type) {
    case 'ready':
    case 'change':
      return isPatternPayload(data)
        ? embedMessage({
            type: data.type,
            shape: data.shape,
            search: data.search,
            summary: data.summary,
          })
        : undefined;
    case 'resize':
      return typeof data.height === 'number' && Number.isFinite(data.height)
        ? embedMessage({ type: 'resize', height: data.height })
        : undefined;
    case 'error': {
      const reason = oneOf(ERROR_REASONS, data.reason);
      return reason && embedMessage({ type: 'error', reason });
    }
    default:
      return undefined;
  }
};
