/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // M6: el PDF y el Excel se generan en el servidor con las versiones Node de estas librerías.
    serverComponentsExternalPackages: ['jspdf', 'jspdf-autotable', 'xlsx'],
    serverActions: {
      bodySizeLimit: '10mb'
    }
  }
};

export default nextConfig;
