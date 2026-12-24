import type { APIRoute } from 'astro'
import { getConfiguredYouTubeChannelIds, getConfiguredYouTubeChannels, getYouTubeChannelUrl, type YouTubeChannelLink } from '../../libs/youtube'

export const prerender = false

interface YouTubeVideo {
  id: string
  title: string
  description: string
  thumbnail: string
  publishedAt: string
  duration: string
  viewCount: string
  channelId: string
  channelTitle: string
}

export const GET: APIRoute = async (): Promise<Response> => {
  try {
    const YOUTUBE_API_KEY: string = import.meta.env.YOUTUBE_API_KEY
    const channelIds = getConfiguredYouTubeChannelIds()
    const fallbackChannels = getConfiguredYouTubeChannels()

    if (channelIds.length === 0) {
      return new Response(JSON.stringify({ videos: [], channels: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    if (!YOUTUBE_API_KEY) {
      return new Response(JSON.stringify({ videos: [], channels: fallbackChannels }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=0, s-maxage=86400, stale-while-revalidate=86400'
        }
      })
    }

    let channels: YouTubeChannelLink[] = fallbackChannels

    // Obtener los datos de los canales (nombre y URL) aunque no haya vídeos disponibles
    try {
      const channelsResponse = await fetch(
        'https://www.googleapis.com/youtube/v3/channels?' +
        `key=${YOUTUBE_API_KEY}&` +
        `id=${channelIds.map(encodeURIComponent).join(',')}&` +
        'part=snippet'
      )

      if (channelsResponse.ok) {
        const channelsData = await channelsResponse.json()
        const channelsById = new Map<string, Record<string, any>>(
          (channelsData.items || []).map((item: Record<string, any>) => [item.id, item])
        )

        channels = channelIds.map((channelId, index) => {
          const item = channelsById.get(channelId)
          const fallback = fallbackChannels[index]

          if (!item?.snippet) return fallback

          return {
            id: channelId,
            title: item.snippet.title || fallback.title,
            url: getYouTubeChannelUrl(channelId, item.snippet.customUrl)
          }
        })
      } else {
        console.error(`Error obteniendo los canales de YouTube: ${channelsResponse.status}`)
      }
    } catch (channelsError) {
      console.error('Error procesando los canales de YouTube:', channelsError)
    }

    const allVideos: YouTubeVideo[] = []

    // Obtener videos de cada canal
    for (const channelId of channelIds) {
      try {
        // Obtener videos del canal
        const response = await fetch(
          'https://www.googleapis.com/youtube/v3/search?' +
          `key=${YOUTUBE_API_KEY}&` +
          `channelId=${channelId}&` +
          'part=snippet&' +
          'order=date&' +
          'maxResults=4&' +
          'type=video&'
        )

        if (!response.ok) {
          console.error(`Error en canal ${channelId}: ${response.status}`)
          continue
        }

        const data = await response.json()

        if (data.items && data.items.length > 0) {
          // Obtener detalles adicionales de los videos
          const videoIds: string = data.items.map((item: Record<string, any>) => item.id.videoId).join(',')
          const detailsResponse = await fetch(
            'https://www.googleapis.com/youtube/v3/videos?' +
            `key=${YOUTUBE_API_KEY}&` +
            `id=${videoIds}&` +
            'part=contentDetails,statistics'
          )

          if (detailsResponse.ok) {
            const detailsData = await detailsResponse.json()
            const detailsById = new Map<string, Record<string, any>>(
              (detailsData.items || []).map((item: Record<string, any>) => [item.id, item])
            )

            // Combinar datos de este canal
            const channelVideos = data.items.map((item: Record<string, any>) => {
              const details = detailsById.get(item.id.videoId)

              const thumbnails = item.snippet.thumbnails
              const bestThumbnail = thumbnails.maxres?.url ||
                                   thumbnails.standard?.url ||
                                   thumbnails.high?.url ||
                                   thumbnails.medium?.url ||
                                   thumbnails.default?.url

              return {
                id: item.id.videoId,
                title: item.snippet.title,
                description: item.snippet.description,
                thumbnail: bestThumbnail,
                publishedAt: item.snippet.publishedAt,
                duration: details?.contentDetails.duration || 'PT0S',
                viewCount: details?.statistics.viewCount || '0',
                channelId,
                channelTitle: item.snippet.channelTitle
              }
            })

            allVideos.push(...channelVideos)
          }
        }
      } catch (channelError) {
        console.error(`Error procesando canal ${channelId}:`, channelError)
        continue
      }
    }

    // Ordenar todos los videos por fecha de publicación (más recientes primero)
    allVideos.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())

    return new Response(JSON.stringify({ videos: allVideos, channels }), {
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
