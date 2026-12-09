import type { ReactNode } from 'react';
import { Caption, Heading } from '~/atoms/Typography';
import { Header } from './components/Header';

/** A group of settings under a small heading, with context on the right. */
export const Section = ({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: string;
  children: ReactNode;
}) => (
  <section aria-label={title}>
    <Header $align="baseline" $justify="between" $gap="base">
      <Heading>{title}</Heading>
      {aside && (
        <Caption as="span" $align="end">
          {aside}
        </Caption>
      )}
    </Header>
    {children}
  </section>
);
