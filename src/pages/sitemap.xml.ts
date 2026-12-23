import type { APIRoute } from 'astro'

export const prerender = false

const BASE_URL = 'https://enduenjoyers.es'

const ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/calendario', changefreq: 'weekly', priority: '0.8' }
]

export const GET: APIRoute = async (): Promise<Response> => {
  const lastmod = new Date().toISOString()

  const urls = ROUTES.map(route => `  <url>
    <loc>${BASE_URL}${route.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`).join('\n')

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400'
    }
  })
}
