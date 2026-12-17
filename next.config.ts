import type { NextConfig } from "next";

// Sin cacheComponents: todas las páginas dependen de la sesión y del
// vencimiento del acceso, así que se renderizan siempre en cada request.
const nextConfig: NextConfig = {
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
