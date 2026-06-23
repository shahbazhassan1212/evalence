/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enforce linting and TypeScript build errors so issues are visible in CI
  eslint: {},
  typescript: {},
  images: {
    unoptimized: true,
  },
  // Enable standalone output for Docker
  output: 'standalone',
  // API Routes configuration for large video uploads
  experimental: {
    workerThreads: true,
    serverActions: {
      bodySizeLimit: '500mb', // Increased for large videos
    },
  },
  // Note: maxDuration is configured per route in route.ts files
  // This allows different timeouts for different endpoints
}

export default nextConfig
