import { Row } from '~/atoms/Row';
import type { Unit } from '~/utils/units';
import { BevelProfile } from './components/BevelProfile';
import { List } from './components/List';
import { Swatch } from './components/Swatch';

/** Says what each kind of line means, and which measurement is lit. */
export const Legend = ({
  guides,
  pages,
  bevels = false,
  litLabel,
  unit,
}: {
  guides: boolean;
  pages: boolean;
  /** Bevel angles are printed on the pieces: say which way each slopes. */
  bevels?: boolean;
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
    {bevels && (
      <>
        <Row as="li" $gap="xs">
          <BevelProfile slope="in" />
          30°: slope in under the piece
        </Row>
        <Row as="li" $gap="xs">
          <BevelProfile slope="out" />
          -30°: slope out past the line
        </Row>
      </>
    )}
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
