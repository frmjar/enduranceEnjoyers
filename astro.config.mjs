import vercel from '@astrojs/vercel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://enduenjoyers.es',
  output: 'server',

  vite: {
    plugins: [tailwindcss()],
    build: {
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true
        }
      }
    },
    optimizeDeps: {
      exclude: ['@vercel/analytics', '@vercel/speed-insights']
    }
  },

  adapter: vercel({
    imageService: true,
    isr: {
      // Las páginas se regeneran cada 10 minutos para mantener el calendario al día
      expiration: 600,
      // Las rutas de API se sirven como funciones independientes con su propia caché
      exclude: [/^\/api\//]
    }
  }),

  image: {
    format: ['webp', 'avif'],
    fallbackFormat: 'png',
    domains: ['res.cloudinary.com']
  },

  build: {
    inlineStylesheets: 'auto'
  },

  compressHTML: true,
  trailingSlash: 'never',

  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover'
  }
})
