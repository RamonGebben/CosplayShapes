import { describe, expect, it } from 'vitest';
import theme from '~/theme';
import { textCss, toneColor } from '.';

describe('textCss', () => {
  it('sets the display voice from its row of the table', () => {
    const css = textCss(theme, 'display', {});
    expect(css).toContain(`font-family: ${theme.fontFamily('heading')};`);
    expect(css).toContain('font-weight: 900;');
    expect(css).toContain('text-transform: uppercase;');
    expect(css).toContain(`font-size: ${theme.fontSize('xl')};`);
  });

  it('mutes captions by default, and lets a tone override it', () => {
    expect(textCss(theme, 'caption', {})).toContain(
      `color: ${toneColor(theme, 'muted')};`,
    );
    expect(textCss(theme, 'caption', { $tone: 'error' })).toContain(
      `color: ${theme.color('error')};`,
    );
  });

  it('leaves colour alone for inherited tones', () => {
    expect(textCss(theme, 'body', {})).not.toContain('color:');
  });

  it('applies the props on top of the role', () => {
    const css = textCss(theme, 'small', {
      $weight: 'bold',
      $measure: 60,
      $numeric: true,
      $size: { base: 'xs', tabletLandscape: 's' },
    });
    expect(css).toContain(`font-weight: ${theme.fontWeight('bold')};`);
    expect(css).toContain('max-width: 60ch;');
    expect(css).toContain('font-variant-numeric: tabular-nums;');
    expect(css).toContain(
      `@media not all and (max-width: ${theme.bp('tabletLandscape')}) { font-size: ${theme.fontSize('s')}; }`,
    );
  });
});

describe('toneColor', () => {
  it('reads muted ink from the surface, falling back to the page’s', () => {
    expect(toneColor(theme, 'muted')).toBe(
      `var(--text-muted, ${theme.color('quaternary', 'emphasis')})`,
    );
  });
});
