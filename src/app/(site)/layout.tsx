import type { ReactNode } from 'react';
import { COLOR_MODE_META } from '@pindakaasman/design-system';
import { FeedbackProvider } from '~/providers/FeedbackProvider';

/**
 * The site's own pages: light only, whatever the OS prefers (see the theme's
 * modes), with the feedback widget.
 */
const SiteLayout = ({ children }: { children: ReactNode }) => (
  <>
    <meta name={COLOR_MODE_META} content="light" />
    {children}
    <FeedbackProvider />
  </>
);

export default SiteLayout;
