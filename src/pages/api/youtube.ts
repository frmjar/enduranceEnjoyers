import type { APIRoute } from 'astro'
import { getYouTubeData } from '../../libs/youtube'

export const prerender = false

export const GET: APIRoute = async (): Promise<Response> => {
  try {
    const data = await getYouTubeData()

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=0, s-maxage=86400, stale-while-revalidate=86400'
      }
    })
  } catch (error) {
    console.error('Error fetching YouTube videos:', error)

    return new Response(JSON.stringify({
      error: 'Error fetching videos',
      videos: [],
      channels: []
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json'
      }
    })
  }
}
