import Link from 'next/link';
import { Section } from '~/atoms/Section';
import { Body, Display } from '~/atoms/Typography';
import SiteLayout from './(site)/layout';

/**
 * Any page that doesn't exist, outside the embed (which has its own). It
 * renders under the root layout only, so it takes the site's chrome itself:
 * light whatever the OS prefers, and the feedback widget.
 */
const NotFound = () => (
  <SiteLayout>
    <Section as="main" $gap="base" $paddingY="xl">
      <Display>Page not found</Display>
      <Body>
        There’s no pattern here. <Link href="/">Pick a shape</Link> to start
        one.
      </Body>
    </Section>
  </SiteLayout>
);

export default NotFound;
