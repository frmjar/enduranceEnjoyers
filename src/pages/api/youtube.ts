import type { APIRoute } from 'astro'
import { getYouTubeVideos } from '../../libs/youtube'

export const prerender = false

export const GET: APIRoute = async (): Promise<Response> => {
  try {
    const videos = await getYouTubeVideos()

    return new Response(JSON.stringify({ videos }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400'
      }
    })
  } catch (error) {
    console.error('Error fetching YouTube videos:', error)

    return new Response(JSON.stringify({
      error: 'Error fetching videos',
      videos: []
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
