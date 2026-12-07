/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable React Strict Mode for better development experience
  reactStrictMode: true,

  // Production optimizations
  poweredByHeader: false, // Remove X-Powered-By header for security

  // Image optimization configuration
  images: {
    // Allow images from common domains (add more as needed)
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.linkedin.com',
      },
      {
        protocol: 'https',
        hostname: '**.licdn.com',
      },
    ],
    // Optimize image loading
    formats: ['image/avif', 'image/webp'],
  },

  // Experimental features
  experimental: {
    // Server Actions are stable in Next.js 14
    serverActions: {
      bodySizeLimit: '5mb', // Allow larger payloads for CV uploads
    },
  },

  // Security headers (complementing vercel.json)
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },

  // Webpack configuration for specific package handling
  webpack: (config, { isServer }) => {
    // Handle pdf-parse canvas dependency
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        canvas: false,
      };
    }
    return config;
  },

  // Environment variable validation at build time
  env: {
    // Expose build-time info
    NEXT_PUBLIC_APP_VERSION: process.env.npm_package_version || '0.1.0',
  },

  // Logging configuration
  logging: {
    fetches: {
      fullUrl: process.env.NODE_ENV === 'development',
    },
  },
};

export default nextConfig;
