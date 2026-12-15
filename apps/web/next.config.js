/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ['@shlenpower/contracts'],
};

module.exports = nextConfig;