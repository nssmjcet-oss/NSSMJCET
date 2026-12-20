/** @type {import('next').NextConfig} */
const nextConfig = {
    // Keep local recovery builds separate from the existing production preview.
    distDir: process.env.NSS_RECOVERY_PREVIEW === '1' ? '.next-nss-preview' : '.next',
    reactStrictMode: true,
    compiler: {
        // Remove console.logs automatically in production builds
        removeConsole: process.env.NODE_ENV === 'production' ? {
            exclude: ['error'],
        } : false,
    },
    images: {
        formats: ['image/avif', 'image/webp'],
        minimumCacheTTL: 86400,
        remotePatterns: [
            {
                protocol: 'https',
                hostname: '**',
            },
        ],
    },
    async redirects() {
        return [
            {
                source: '/:path*',
                has: [{ type: 'host', value: 'nssmjcet.vercel.app' }],
                destination: 'https://www.nssmjcet.in/:path*',
                permanent: true,
            },
            {
                source: '/:path*',
                has: [{ type: 'host', value: 'nssmjcet.in' }],
                destination: 'https://www.nssmjcet.in/:path*',
                permanent: true,
            }
        ];
    },
}


module.exports = nextConfig
