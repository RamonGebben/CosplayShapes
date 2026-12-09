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
  // Only the embed may be framed, by anyone; the full generator only by
  // itself, which guards against clickjacking and steers framing to the
  // embed. The embed stays crawlable but unindexed: the generator page is
  // the canonical one, and the embed's attribution link carries the value.
  // A later rule overrides an earlier one for the same header.
  headers: async () => {
    const embed = [
      { key: 'Content-Security-Policy', value: 'frame-ancestors *' },
      { key: 'X-Robots-Tag', value: 'noindex' },
    ];
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
        ],
      },
      // `:path*` matches no segments too, so this covers `/embed` itself.
      { source: '/embed/:path*', headers: embed },
    ];
  },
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
