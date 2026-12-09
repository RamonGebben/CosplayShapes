'use client';

import { useSearchParams } from 'next/navigation';
import { EmbedPicker } from '~/templates/EmbedPicker';

/** The picker with its query read in the browser, so the page stays static. */
export const PickerFromQuery = () => <EmbedPicker search={useSearchParams()} />;
