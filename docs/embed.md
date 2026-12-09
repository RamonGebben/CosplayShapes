# Embedding a pattern

Any pattern from the generator can go on another page as an `<iframe>` that
shows the 3D shape and the flat pattern. Creators paste a snippet into a blog
or tutorial; apps such as My Cosplanner frame the same embed and listen to its
messages. Everything here is public API: there is no private mode.

The code lives in `src/app/embed`, `src/templates/Embed`,
`src/utils/embedProtocol` (params and messages) and `src/utils/embedSnippet`
(the snippet). Changes to the params or messages are API changes: add, don't
repurpose.

Creators read the plain-language version at
[cosplayshapes.com/embed-a-pattern](https://cosplayshapes.com/embed-a-pattern)
(copy in `content/embed.md`); this document is the developer reference.

## The snippet

The generator's export menu has **Embed**: pick what readers can do, the
colours and a size, check the live preview, and copy.

```html
<iframe
  src="https://cosplayshapes.com/embed/cone?v=1&amp;unit=cm&amp;circumference=32.0&amp;…"
  title="Cone · 32 × 15 cm · EVA 6 mm (CosplayShapes)"
  width="640"
  height="400"
  loading="lazy"
  style="border:0;max-width:100%"
  sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox"
  allow="fullscreen"
></iframe>
```

`allow-downloads` lets edit mode save the PDF; `allow-popups` and
`allow-popups-to-escape-sandbox` let "Open full pattern ↗" open the
generator in a normal tab.

## Routes

| Route                                         | What it is                                                                                                                                |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `/embed/[shape]?<share query>&<embed params>` | The embed. The share query is exactly what a share link carries (`toSearch`), so links, PDF QR codes and embeds share one format.         |
| `/embed?<embed params>`                       | A shape picker for a new, empty embed. Picking one opens its example settings and sends `change`.                                         |
| `/embed/[shape]/preview.png?<share query>`    | An 800 × 500 still: the shape's icon on the ultramarine field, the flat pattern, and the summary. For at-rest, offline and link previews. |

## Embed params

Never part of a share link; the embed never writes them back.

| Param      | Values                      | Default | Notes                                                                                          |
| ---------- | --------------------------- | ------- | ---------------------------------------------------------------------------------------------- |
| `mode`     | `view` \| `edit`            | `view`  | `edit` adds the settings form and Download PDF.                                                |
| `theme`    | `light` \| `dark` \| `auto` | `auto`  | `auto` follows the visitor's `prefers-color-scheme`.                                           |
| `layout`   | `auto` \| `side` \| `stack` | `auto`  | `auto` is side by side in a wide frame and stacked in a tall one, decided by the frame's size. |
| `protocol` | `1`                         | `1`     | Anything else still renders, and posts `error { reason: 'unsupported-protocol' }`.             |

## What it shows

- The query and nothing else: never the visitor's saved unit, material or
  paper. Two people opening the same embed see the same pattern.
- A `v` it doesn't know (a link from a newer site), or settings that don't
  build: in `view` a "settings couldn't be read" card with a link to the
  generator; in `edit` the form with its usual field errors. Either way it
  posts `error { reason: 'bad-settings' }`.
- An unknown shape is a 404 that posts `error { reason: 'unknown-shape' }`.
- Always the attribution: the CosplayShapes mark and "Open full pattern ↗",
  linking to `/{shape}?{share query}&utm_source=embed&utm_medium={host}`.
  Hosts may not hide it.
- Under 360px wide one pane at a time with a Model/Pattern toggle; under
  640px edit mode's settings open as a drawer.
- On touch, a one-finger drag scrolls the host page until a tap wakes the
  model; it sleeps again when focus leaves it.
- The model mounts only while the frame is in or near view, and renders only
  when something changes. There's no auto-rotation.

## Messages (protocol 1)

Plain objects through `postMessage`. Types and validators:
`src/utils/embedProtocol` (`parseEmbedMessage` for hosts, `parseHostMessage`
for the embed).

**Embed → host**: `{ source: 'cosplayshapes', protocol: 1, type, … }`, posted
to `window.parent` with target origin `'*'`. The embed can't know its host,
and what it sends is only the public share query. **Hosts must check
`event.origin`** (`https://cosplayshapes.com`).

| `type`   | Payload                      | When                                                                                                                                                          |
| -------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ready`  | `{ shape, search, summary }` | First render with settings applied.                                                                                                                           |
| `change` | `{ shape, search, summary }` | An edit settled: a text field was left or Enter pressed, or a choice was made. Never per keystroke, and never while the settings have errors. Save every one. |
| `resize` | `{ height }`                 | The content height changed (debounced). The embed fills its frame, so this only moves when content outgrows it.                                               |
| `error`  | `{ reason }`                 | `unknown-shape`, `bad-settings` or `unsupported-protocol`, as above.                                                                                          |

`search` is exactly a share link's query. `summary` is a readable line, such
as `"Cone · 32 × 15 cm · EVA 6 mm"`, at most 200 characters, for titles, alt
text and offline fallbacks.

**Host → embed**: `{ source: 'host' | 'mycosplanner', protocol: 1, type, … }`.
Accepted only from `window.parent`; the origin isn't checked, since any host
may drive its own embed. Anything malformed is ignored.

| `type`      | Payload                      | Effect                                                                                 |
| ----------- | ---------------------------- | -------------------------------------------------------------------------------------- |
| `set-mode`  | `{ mode: 'view' \| 'edit' }` | Switch mode without reloading.                                                         |
| `set-state` | `{ search }`                 | Show these settings. Doesn't send `change` back, so two collaborators can't ping-pong. |

To change shape, load a new `src`.

```js
const frame = document.querySelector('iframe');
addEventListener('message', event => {
  if (event.origin !== 'https://cosplayshapes.com') return;
  if (event.source !== frame.contentWindow) return;
  const message = event.data;
  if (message?.source !== 'cosplayshapes' || message.protocol !== 1) return;
  if (message.type === 'change') save(message.shape, message.search);
});

frame.contentWindow.postMessage(
  { source: 'host', protocol: 1, type: 'set-mode', mode: 'edit' },
  'https://cosplayshapes.com',
);
```

## Headers, privacy and SEO

- `/embed/*` sends `Content-Security-Policy: frame-ancestors *`; every other
  route sends `frame-ancestors 'self'`, so only the embed can be framed by
  other sites (`next.config.ts`).
- `/embed/*` sends `X-Robots-Tag: noindex` and stays out of the sitemap; it is
  not disallowed in `robots.txt`, or crawlers would never see the noindex. The
  generator page stays canonical.
- `preview.png` sends `Cache-Control: public, max-age=31536000, immutable`
  and `Access-Control-Allow-Origin: *`: the query fully decides the image and
  `v` versions it.
- No cookies and no local storage, so embedding needs no consent banner.
  `theme` is applied from the address by an inline script. Vercel Analytics
  is cookieless and counts embed views; the host shows up as the referrer.

## Compatibility

Embed URLs are pasted into blogs and stored in cosplan blocks, so they are
long-lived. A share key that changes meaning gets a `v` bump and a migration
in `stateFromSearch`, never a silent change. `src/utils/shareUrl/index.test.ts`
keeps frozen `v=1` links that must keep building the same pattern.

## Not built yet

- `/oembed` and the `<link rel="alternate" type="application/json+oembed">`
  discovery tag.
- `/embed/v1.js`, the optional auto-height script, with an SRI hash in the
  snippet.
- Zoom in the model view (it turns; it doesn't zoom yet).
