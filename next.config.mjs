import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  // Allow importing shared design tokens from the repository root.
  turbopack: { root: '..' },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/getting-started/introduction',
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Signal',
            value: 'search=yes, ai-input=yes, ai-train=yes',
          },
        ],
      },
    ];
  },
};

export default withMDX(config);
