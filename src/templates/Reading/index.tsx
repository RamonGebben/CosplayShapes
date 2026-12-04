import type { ReactNode } from 'react';
import { DisplayTitle } from '~/atoms/DisplayTitle';
import { ShapeRail } from '~/organisms/ShapeRail';
import { Frame } from './components/Frame';
import { Main } from './components/Main';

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
    <Main>
      <DisplayTitle $size="xl">{heading}</DisplayTitle>
      {children}
    </Main>
  </Frame>
);
