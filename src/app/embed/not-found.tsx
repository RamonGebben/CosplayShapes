'use client';

import { useEffect } from 'react';
import { Body } from '~/atoms/Typography';
import { Section } from '~/atoms/Section';
import { embedMessage } from '~/utils/embedProtocol';
import { SITE } from '~/utils/seo';

/** An embed for a shape that doesn't exist: say so, here and to the host. */
const EmbedNotFound = () => {
  useEffect(() => {
    if (window.parent !== window)
      window.parent.postMessage(
        embedMessage({ type: 'error', reason: 'unknown-shape' }),
        '*',
      );
  }, []);
  return (
    <Section $inset="panel" $justify="center">
      <Body>
        There’s no such pattern on{' '}
        <a href={SITE.url} target="_blank" rel="noopener">
          CosplayShapes ↗
        </a>
        .
      </Body>
    </Section>
  );
};

export default EmbedNotFound;
