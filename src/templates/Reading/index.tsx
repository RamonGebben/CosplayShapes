import type { ReactNode } from 'react';
import { Section } from '~/atoms/Section';
import { Display } from '~/atoms/Typography';
import { ShapeRail } from '~/organisms/ShapeRail';
import { Frame } from './components/Frame';

/** A page to read, such as a material's: its title over its guide, beside the shape rail. */
export const Reading = ({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) => (
  <Frame>
    <ShapeRail />
    <Section as="main">
      <Display>{heading}</Display>
      {children}
    </Section>
  </Frame>
);
