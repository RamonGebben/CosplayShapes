'use client';

import { useId, useState, type ReactNode } from 'react';
import { Box } from '~/atoms/Box';
import { Chevron } from '~/atoms/Chevron';
import { Row } from '~/atoms/Row';
import { Caption, Heading } from '~/atoms/Typography';
import type { Category as ShapeCategory } from '~/utils/shapes';
import { Panel } from './components/Panel';
import { Toggle } from './components/Toggle';

export interface CategoryProps {
  category: ShapeCategory;
  defaultOpen: boolean;
  children: ReactNode;
}

/**
 * One category of shape tiles. Folded, its heading still names every shape in it, so nothing is
 * hidden from a maker scanning for one.
 */
export const Category = ({
  category,
  defaultOpen,
  children,
}: CategoryProps) => {
  const panelId = useId();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Box as="section" $border="hairline" $borderSides="bottom">
      <h3>
        <Toggle
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
        >
          <Row
            as="span"
            $wrap
            $align="baseline"
            $columnGap="base"
            $rowGap="xxs"
          >
            <Heading as="strong">{category.name}</Heading>
            {!open && (
              <Caption as="span" $weight="regular">
                {category.shapes.map(shape => shape.name).join(', ')}
              </Caption>
            )}
          </Row>
          <Chevron open={open} size={14} />
        </Toggle>
      </h3>
      <Panel id={panelId} hidden={!open}>
        {children}
      </Panel>
    </Box>
  );
};
