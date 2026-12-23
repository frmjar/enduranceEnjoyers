import type { APIRoute } from 'astro'
import { getRaces } from '../../libs/schedule'

export const prerender = false

export const GET: APIRoute = async (): Promise<Response> => {
  const data = await getRaces()

  return new Response(JSON.stringify(data), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
    }
  })
}
