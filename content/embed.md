---
title: Embed a cosplay pattern on your blog or website
description: Put a live cosplay pattern in your tutorial or build log. Readers turn the 3D shape, see the flat pattern and can resize it to their own measurements.
heading: Embed a pattern in your tutorial
keywords:
  - embed cosplay pattern
  - cosplay pattern embed code
  - embed pattern in blog post
  - interactive cosplay pattern
  - cosplay tutorial pattern template
  - iframe pattern generator
  - share foam armour pattern
---

Writing a build log or a tutorial? Put the pattern right in it. An embedded
pattern shows the 3D shape your readers can turn, and the flat pattern beside
it, in your sizes. If you let them, readers can change the sizes to their
own and download the PDF without leaving your page.

It's free, there's no account, and you don't need to ask.

## How to embed a pattern

1. **Open the shape** you used, or one of the patterns such as the
   [bracer](/patterns/bracer) or the [demon horn](/patterns/demon-horn).
2. **Set it up the way you built it:** your measurements, material and
   thickness. The embed shows exactly these settings.
3. **Open the export menu.** It's the arrow next to **Download PDF**. Choose
   **Embed**.
4. **Pick what readers can do, the colours and the size.** The preview shows
   the embed as it will look.
5. **Copy the code and paste it into your page's HTML.** Most blog editors
   have a block for this. In WordPress it's the **Custom HTML** block.

The code is a single `<iframe>` tag, like this one:

```html
<iframe
  src="https://cosplayshapes.com/embed/cone?v=1&amp;unit=cm&amp;…"
  title="Cone · 22 × 15 cm · EVA 6 mm (CosplayShapes)"
  width="640"
  height="400"
  loading="lazy"
  style="border:0;max-width:100%"
  sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox"
  allow="fullscreen"
></iframe>
```

## What your readers see

- **The 3D shape**, cel-shaded like on this site. Readers drag to turn it, or
  use the arrow keys. On a phone, a tap wakes it first, so scrolling past it
  still scrolls your page.
- **The flat pattern**, drawn to scale over a grid, with each piece named.
- **A line with the sizes and material**, such as "Cone · 22 × 15 cm · EVA
  6 mm".
- **A link back to the full pattern**, which opens this site with your
  settings in a new tab. It's always there, so readers can find the source.

On a narrow phone screen the embed shows one pane at a time, with a switch
between the model and the pattern.

## Look, or resize

When you make the code, choose what readers can do:

- **Look:** the model and the pattern, in your sizes. Good for showing what
  you made.
- **Resize:** adds the settings and a **Download PDF** button, so readers can
  put in their own measurements and print their own copy. What they change
  stays with them. It doesn't change your page, and the next visitor still
  sees your sizes.

## Colours and size

- **Colours:** **Auto** follows each reader's device, light or dark. Choose
  **Light** or **Dark** to match your site instead.
- **Size:** **Full width** fills your column, 420 pixels tall. Or pick a fixed
  640 × 400 or 400 × 560 frame. The embed lays itself out to fit the frame,
  side by side when it's wide and stacked when it's tall.

## Privacy and speed

The embed sets no cookies and stores nothing in your readers' browsers. Like
the rest of the site, it counts views without cookies, and the pattern is
drawn in the reader's browser.

It loads only when a reader scrolls near it, and the 3D view only starts while
it's on screen. You can put several on one page.

## For developers

The embed talks to the page around it with `postMessage`. It says when it's
**ready**, sends a **change** each time a reader finishes an edit, and
reports its height. Your page can switch it between look and resize, or give
it new settings. The full reference, with the message formats and an example,
is in the
[embed documentation on GitHub](https://github.com/RamonGebben/CosplayShapes/blob/main/docs/embed.md).

## Questions

### Is embedding a CosplayShapes pattern free?

Yes. Embed as many patterns as you like, on any site. There's no account and
nothing to sign up for. The link back to
CosplayShapes stays in the embed.

### Can readers change the measurements to their own size?

Yes, if you choose **Resize** when you make the code. They get the same
settings as on this site, and can download a true-scale PDF of their own
version. Your page keeps showing your sizes.

### Can I hide the CosplayShapes link?

No. The link back to the full pattern is part of every embed. It's small, and
it's how readers find the generator to make their own.

### What if I change the measurements later?

Make a new code and replace the old one. An embed always shows the settings
in its code. Old codes keep working as the site changes, so a tutorial from
years ago still shows the pattern it was written about.

### Will an embedded pattern slow my page down?

It waits until a reader scrolls near it before it loads, and the 3D view only
runs while it's on screen. The PDF code only loads when someone downloads.

### Why doesn't the pattern show on my blog?

Some blog platforms and plans strip `<iframe>` code from posts. Check that
your editor keeps HTML as you pasted it, or that your plan allows embeds. If
the frame shows but is blank, try opening the link inside the code on its own
to check it works.
