import type { NextConfig } from 'next';
const backend = process.env.ETHICODE_BACKEND_URL?.replace(/\/$/, '');
const config: NextConfig = {
  images: { unoptimized: true },
  ...(backend ? { async rewrites() { return [{ source: '/api/:path*', destination: `${backend}/api/:path*` }]; } } : {}),
};
export default config;
