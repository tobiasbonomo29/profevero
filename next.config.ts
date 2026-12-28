import type { NextConfig } from "next";

// Sin cacheComponents: todas las páginas dependen de la sesión y del
// vencimiento del acceso, así que se renderizan siempre en cada request.
const nextConfig: NextConfig = {
  // Direcciones de la versión anterior.
  async redirects() {
    return [
      { source: "/capsula/:id", destination: "/pausas/:id", permanent: true },
      { source: "/profe/empresas", destination: "/profe/clientes", permanent: true },
      { source: "/profe/empresas/:path*", destination: "/profe/clientes", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
