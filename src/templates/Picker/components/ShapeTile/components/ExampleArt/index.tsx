'use client';

import { useMemo } from 'react';
import { ShapeIcon } from '~/atoms/ShapeIcon';
import { PatternDrawing } from '~/molecules/PatternDrawing';
import { ModelStill } from '~/organisms/ModelStill';
import { buildExample } from '~/utils/examples';
import { PAPERS, layoutPattern } from '~/utils/layout';
import type { ShapeSlug } from '~/utils/shapes';
import { Art } from '../Art';
import { FlatArt } from '../FlatArt';
import { ModelField } from '../ModelField';

/**
 * The shape's example, built where it's drawn. Passing the built pattern down
 * from the server put every model's mesh in the page, over a megabyte for the
 * homepage; the slug is all the browser needs to build it again.
 */
export const ExampleArt = ({
  slug,
  name,
}: {
  slug: ShapeSlug;
  name: string;
}) => {
  const { layout, model } = useMemo(() => {
    const example = buildExample(slug);
    return {
      layout: layoutPattern(example.pieces, PAPERS.a4),
      model: example.model,
    };
  }, [slug]);
  return (
    <Art>
      <ModelField>
        <ModelStill
          model={model}
          width={112}
          height={112}
          fallback={<ShapeIcon slug={slug} size={44} />}
        />
      </ModelField>
      <FlatArt>
        <PatternDrawing
          layout={layout}
          title={`Flat pattern for a ${name.toLowerCase()}`}
        />
      </FlatArt>
    </Art>
  );
};
