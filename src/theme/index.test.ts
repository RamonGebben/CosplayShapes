import type { BaseColor, BaseColorVariant } from '@pindakaasman/design-system';
import { describe, expect, it } from 'vitest';
import theme from '.';

type Swatch = [BaseColor, BaseColorVariant];

/** WCAG relative luminance of a `#rrggbb` colour. */
const luminance = (hex: string) => {
  const channels = [1, 3, 5].map(start => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
};

const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

/**
 * Text on the ground it sits on, as the surfaces in `utils/layoutStyles` and
 * the form atoms pair them: ink and muted ink on every surface.
 */
const TEXT_PAIRS: Array<[string, Swatch, Swatch]> = [
  ['ink on the page', ['background', 'text'], ['background', 'base']],
  ['ink on paper', ['background', 'text'], ['background', 'emphasis']],
  ['muted on the page', ['quaternary', 'emphasis'], ['background', 'base']],
  ['muted on paper', ['quaternary', 'emphasis'], ['background', 'emphasis']],
  ['text on ultramarine', ['primary', 'text'], ['primary', 'base']],
  ['muted on ultramarine', ['primary', 'emphasis'], ['primary', 'base']],
  ['text on ink', ['quaternary', 'text'], ['quaternary', 'base']],
  ['muted on ink', ['formBackground', 'emphasis'], ['quaternary', 'base']],
  ['text on yellow', ['tertiary', 'text'], ['tertiary', 'base']],
  ['text on magenta', ['secondary', 'text'], ['secondary', 'base']],
  ['error on its note', ['error', 'base'], ['error', 'emphasis']],
  ['text in a field', ['formBackground', 'text'], ['formBackground', 'base']],
];

/** Lines, rules and focus rings against the page (WCAG 1.4.11, 3:1). */
const MARKS: Array<Swatch> = [
  ['primary', 'base'],
  ['secondary', 'base'],
  ['quaternary', 'base'],
  ['error', 'base'],
];

describe.each(['light', 'dark'] as const)('the %s palette', mode => {
  const raw = ([hue, variant]: Swatch) => theme.rawColor(hue, variant, mode);

  it.each(TEXT_PAIRS)('keeps %s at AA (4.5:1)', (_, text, ground) => {
    expect(contrast(raw(text), raw(ground))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(MARKS)('keeps %s %s visible on the page (3:1)', (hue, variant) => {
    expect(
      contrast(raw([hue, variant]), raw(['background', 'base'])),
    ).toBeGreaterThanOrEqual(3);
  });
});
