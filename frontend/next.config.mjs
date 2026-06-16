/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: '**.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'mohamedelsawy.com',
      },
      {
        protocol: 'https',
        hostname: 'www.mohamedelsawy.com',
      },
    ],
  },
}

export default nextConfig;
