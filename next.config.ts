import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  compiler: {
    styledComponents: true,
  },
  experimental: {
    agentFeedback: true,
    agentUpgrade: 'security',
  },
  cacheComponents: true,
  turbopack: {
    rules: {
      // Page copy is bundled as text (see utils/copy), not read from disk.
      '*.md': { condition: { query: '?raw' }, type: 'text' },
    },
  },
  partialPrefetching: true,
  // Oval dome became the Dome's stretch shape. Printed patterns carry QR
  // codes to the old page, so it moves for good and keeps its query.
  redirects: async () => [
    {
      source: '/oval-dome',
      destination: '/dome?profile=stretch',
      permanent: true,
    },
  ],
};

export default nextConfig;
