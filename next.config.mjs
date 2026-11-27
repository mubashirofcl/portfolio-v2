const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com", // Vercel analytics/scripts support
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https:",
      "connect-src 'self'",
      "frame-ancestors 'self'",
    ].join('; '),
  },
];

/** @type {import('next').NextConfig} */
const ASKMYCV_API_URL = (process.env.ASKMYCV_API_URL || 'http://localhost:5000').replace(/\/$/, '');

const nextConfig = {
  // Proxy AskMyCV API calls through the portfolio origin so the CSP
  // (connect-src 'self') stays strict and no CORS setup is needed.
  async rewrites() {
    return [
      {
        source: '/api/askmycv/:path*',
        destination: `${ASKMYCV_API_URL}/api/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
