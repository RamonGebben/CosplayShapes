import type { Metadata } from 'next';
import { COLOR_MODE_META } from '@pindakaasman/design-system';

export const metadata: Metadata = {
  // The generator page is the canonical one; the embed's attribution link
  // points crawlers there.
  robots: { index: false, follow: true },
};

/**
 * Applies `theme=light|dark` before first paint, as the color-mode meta tag
 * the theme's CSS selects on. `auto` (or nothing) leaves it to the OS. It
 * reads the address only: an embed stores nothing in the visitor's browser.
 */
const themeScript = `(function(){try{var t=new URLSearchParams(location.search).get('theme');if(t!=='light'&&t!=='dark')return;var m=document.createElement('meta');m.name=${JSON.stringify(COLOR_MODE_META)};m.content=t;document.head.appendChild(m);}catch(e){}})();`;

/** The embed: no site chrome, just the pattern and its attribution. */
const EmbedLayout = ({ children }: LayoutProps<'/embed'>) => (
  <>
    <script dangerouslySetInnerHTML={{ __html: themeScript }} />
    {children}
  </>
);

export default EmbedLayout;
