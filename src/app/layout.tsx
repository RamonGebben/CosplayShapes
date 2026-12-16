import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Atkinson_Hyperlegible, Big_Shoulders } from 'next/font/google';
import { StyledComponentsRegistry } from '~/providers/StyledComponentsRegistry';
import { ThemeProvider } from '~/providers/ThemeProvider';
import { UmamiScript } from '~/atoms/UmamiScript';
import { homeCopy } from '~/utils/copy';
import { SITE } from '~/utils/seo';

const atkinson = Atkinson_Hyperlegible({
  variable: '--font-atkinson',
  weight: ['400', '700'],
  subsets: ['latin'],
});

const bigShoulders = Big_Shoulders({
  variable: '--font-big-shoulders',
  weight: ['800', '900'],
  subsets: ['latin'],
  // next/font has no metrics for Big Shoulders to size a fallback from.
  adjustFontFallback: false,
  fallback: ['Impact', 'sans-serif'],
});

/** Built from the copy on each call, so a dev edit to it shows on refresh. */
export const generateMetadata = (): Metadata => {
  const home = homeCopy().meta;
  return {
    metadataBase: new URL(SITE.url),
    title: {
      default: home.title,
      template: `%s · ${SITE.name}`,
    },
    description: home.description,
    keywords: home.keywords,
    applicationName: SITE.name,
    category: 'crafts',
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      siteName: SITE.name,
      title: home.title,
      description: home.description,
      url: '/',
      locale: 'en',
    },
    twitter: {
      card: 'summary_large_image',
      title: home.title,
      description: home.description,
    },
    robots: { index: true, follow: true },
  };
};

export const viewport: Viewport = {
  themeColor: '#1d2bd6',
};

/**
 * What every page shares, the embed included: fonts, theme and the cookieless
 * analytics. Site chrome lives in `(site)/layout`, the embed's in `embed/`.
 */
const RootLayout = ({ children }: LayoutProps<'/'>) => {
  const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();
  return (
    <html lang="en" className={`${atkinson.variable} ${bigShoulders.variable}`}>
      <body>
        <StyledComponentsRegistry>
          <ThemeProvider>{children}</ThemeProvider>
        </StyledComponentsRegistry>
        <Analytics />
        <SpeedInsights />
        {umamiWebsiteId && (
          <UmamiScript
            websiteId={umamiWebsiteId}
            domain={new URL(SITE.url).hostname}
          />
        )}
      </body>
    </html>
  );
};

export default RootLayout;
