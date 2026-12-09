import { describe, expect, it } from 'vitest';
import {
  embedMessage,
  embedParamsSearch,
  parseEmbedMessage,
  parseEmbedParams,
  parseHostMessage,
} from '.';

const query = (search: string) => new URLSearchParams(search);

describe('parseEmbedParams', () => {
  it('defaults to a view in the host’s colour scheme', () => {
    expect(parseEmbedParams(query('v=1&unit=cm'))).toEqual({
      mode: 'view',
      theme: 'auto',
      layout: 'auto',
      protocolSupported: true,
    });
  });

  it('reads every param it knows', () => {
    expect(
      parseEmbedParams(query('mode=edit&theme=dark&layout=stack&protocol=1')),
    ).toEqual({
      mode: 'edit',
      theme: 'dark',
      layout: 'stack',
      protocolSupported: true,
    });
  });

  it('falls back on values it doesn’t know', () => {
    expect(
      parseEmbedParams(query('mode=admin&theme=sepia&layout=grid')),
    ).toMatchObject({ mode: 'view', theme: 'auto', layout: 'auto' });
  });

  it('flags a protocol it doesn’t speak', () => {
    expect(parseEmbedParams(query('protocol=2')).protocolSupported).toBe(false);
  });
});

describe('embedParamsSearch', () => {
  it('writes only what differs from the defaults', () => {
    expect(embedParamsSearch({ mode: 'view', theme: 'dark' })).toBe(
      'theme=dark',
    );
    expect(embedParamsSearch({})).toBe('');
  });

  it('round-trips through parseEmbedParams', () => {
    const params = { mode: 'edit', theme: 'light', layout: 'side' } as const;
    expect(parseEmbedParams(query(embedParamsSearch(params)))).toMatchObject(
      params,
    );
  });
});

describe('parseHostMessage', () => {
  it('accepts set-mode and set-state', () => {
    expect(
      parseHostMessage({
        source: 'mycosplanner',
        protocol: 1,
        type: 'set-mode',
        mode: 'edit',
      }),
    ).toEqual({
      source: 'mycosplanner',
      protocol: 1,
      type: 'set-mode',
      mode: 'edit',
    });
    expect(
      parseHostMessage({
        source: 'host',
        protocol: 1,
        type: 'set-state',
        search: 'v=1&unit=cm',
      }),
    ).toEqual({
      source: 'host',
      protocol: 1,
      type: 'set-state',
      search: 'v=1&unit=cm',
    });
  });

  it('drops fields the protocol doesn’t define', () => {
    expect(
      parseHostMessage({
        source: 'host',
        protocol: 1,
        type: 'set-mode',
        mode: 'view',
        extra: '<script>',
      }),
    ).not.toHaveProperty('extra');
  });

  it.each([
    ['nothing', undefined],
    ['a string', 'set-mode'],
    ['an array', [1]],
    [
      'an unknown source',
      { source: 'evil', protocol: 1, type: 'set-mode', mode: 'view' },
    ],
    [
      'another protocol',
      { source: 'host', protocol: 2, type: 'set-mode', mode: 'view' },
    ],
    ['an unknown type', { source: 'host', protocol: 1, type: 'reload' }],
    [
      'an unknown mode',
      { source: 'host', protocol: 1, type: 'set-mode', mode: 'admin' },
    ],
    [
      'a search that isn’t text',
      { source: 'host', protocol: 1, type: 'set-state', search: 3 },
    ],
    [
      'an oversized search',
      {
        source: 'host',
        protocol: 1,
        type: 'set-state',
        search: 'x'.repeat(5000),
      },
    ],
    ['the embed’s own message', embedMessage({ type: 'resize', height: 10 })],
  ])('ignores %s', (_, data) => {
    expect(parseHostMessage(data)).toBeUndefined();
  });
});

describe('parseEmbedMessage', () => {
  const pattern = {
    shape: 'cone',
    search: 'v=1&unit=cm',
    summary: 'Cone · 32 × 15 cm · EVA 6 mm',
  };

  it.each([
    embedMessage({ type: 'ready', ...pattern }),
    embedMessage({ type: 'change', ...pattern }),
    embedMessage({ type: 'resize', height: 420 }),
    embedMessage({ type: 'error', reason: 'bad-settings' }),
  ])('reads back what the embed sends: $type', message => {
    expect(parseEmbedMessage(structuredClone(message))).toEqual(message);
  });

  it.each([
    [
      'a host message',
      { source: 'host', protocol: 1, type: 'set-mode', mode: 'view' },
    ],
    [
      'a change without its search',
      {
        source: 'cosplayshapes',
        protocol: 1,
        type: 'change',
        shape: 'cone',
        summary: '',
      },
    ],
    [
      'a long summary',
      {
        source: 'cosplayshapes',
        protocol: 1,
        type: 'ready',
        ...pattern,
        summary: 'x'.repeat(201),
      },
    ],
    [
      'a height that isn’t a number',
      { source: 'cosplayshapes', protocol: 1, type: 'resize', height: '10px' },
    ],
    [
      'an unknown reason',
      { source: 'cosplayshapes', protocol: 1, type: 'error', reason: 'oops' },
    ],
  ])('ignores %s', (_, data) => {
    expect(parseEmbedMessage(data)).toBeUndefined();
  });
});
