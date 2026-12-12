/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Permite compilar en otra carpeta (p. ej. NEXT_DIST_DIR=.next-dev) sin chocar con otro servidor abierto.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb'
    },
    // Librerías de reportes (M6) que se ejecutan solo en el servidor.
    serverComponentsExternalPackages: ['jspdf', 'jspdf-autotable', 'xlsx'],
  }
};

export default nextConfig;
