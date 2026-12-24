import type { APIRoute } from 'astro'
import { getResistencias } from '../../libs/resistencias'

export const prerender = false

const cacheHeaders = {
  'Content-Type': 'application/json',
  'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
}

export const GET: APIRoute = async (): Promise<Response> => {
  try {
    const data = await getResistencias()

    return new Response(JSON.stringify(data), {
      headers: cacheHeaders
    })
  } catch (error) {
    console.error('Error fetching resistencias from Sheets:', error)
    return new Response(JSON.stringify([]), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    })
  }
}
