import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PickerFromQuery } from './PickerFromQuery';

export const metadata: Metadata = { title: 'New pattern' };

const EmbedPickerPage = () => (
  <Suspense>
    <PickerFromQuery />
  </Suspense>
);

export default EmbedPickerPage;
