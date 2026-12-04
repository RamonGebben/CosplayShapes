import { Row } from '~/atoms/Row';
import type { Unit } from '~/utils/units';
import { List } from './components/List';
import { Swatch } from './components/Swatch';

/** Says what each kind of line means, and which measurement is lit. */
export const Legend = ({
  guides,
  pages,
  litLabel,
  unit,
}: {
  guides: boolean;
  pages: boolean;
  litLabel: string;
  unit: Unit;
}) => (
  <List
    as="ul"
    aria-label="Line key"
    $wrap
    $justify="end"
    $rowGap="xs"
    $columnGap="base"
  >
    <Row as="li" $gap="xs">
      <Swatch $kind="cut" />
      Cut line
    </Row>
    {guides && (
      <Row as="li" $gap="xs">
        <Swatch $kind="guide" />
        Stitch or fold line
      </Row>
    )}
    <Row as="li" $gap="xs">
      <Swatch $kind="notch" />
      Alignment notch
    </Row>
    <Row as="li" $gap="xs">
      <Swatch $kind="lit" />
      {litLabel}
    </Row>
    {pages && (
      <Row as="li" $gap="xs">
        <Swatch $kind="pages" />
        Page edge
      </Row>
    )}
    <Row as="li" $gap="xs">
      <Swatch $kind="grid" />
      {unit === 'cm' ? '1 cm grid' : '1 in grid'}
    </Row>
  </List>
);
