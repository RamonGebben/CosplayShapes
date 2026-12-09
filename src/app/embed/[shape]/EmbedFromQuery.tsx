'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Embed } from '~/templates/Embed';
import type { ShapeSlug } from '~/utils/shapes';

/**
 * The embed filled in from its address, read in the browser so the page
 * stays prerendered. Taken once, as opened: later settings come from the
 * host's messages.
 */
export const EmbedFromQuery = ({ slug }: { slug: ShapeSlug }) => {
  const params = useSearchParams();
  const [search] = useState(() => new URLSearchParams(params));
  return <Embed slug={slug} search={search} />;
};
