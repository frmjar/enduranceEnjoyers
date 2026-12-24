export interface YouTubeChannelLink {
  id: string
  title: string
  url: string
}

export interface YouTubeVideo {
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

export interface YouTubeData {
  videos: YouTubeVideo[]
  channels: YouTubeChannelLink[]
}

const CHANNEL_TITLES: Record<string, string> = {
  'UCDZrJbNHnj6Xea8W-feKZsw': 'Sayk',
  'UCg-65IDn5BqqR6RPPUll6Hw': 'ElJerboPA',
  'UCV0oYYJIcOyhYH2l9fctX0Q': 'Chris Torres Simracing'
}

const YOUTUBE_CACHE_TTL = 24 * 60 * 60 * 1000
let cachedYouTubeData: { data: YouTubeData; expiresAt: number } | null = null

export const getConfiguredYouTubeChannelIds = (): string[] => {
  const raw = import.meta.env.YOUTUBE_CHANNEL_IDS

  if (!raw) return []

  return String(raw)
    .split(',')
    .map((id) => id.trim().replace(/^['"]|['"]$/g, ''))
    .filter((id) => id.length > 0)
}

export const getYouTubeChannelUrl = (channelId: string, customUrl?: string): string => {
  const handle = customUrl?.trim()

  if (handle) {
    return `https://www.youtube.com/${handle.startsWith('@') ? handle : `@${handle}`}`
  }

  return `https://www.youtube.com/channel/${channelId}`
}

export const getConfiguredYouTubeChannels = (): YouTubeChannelLink[] => {
  return getConfiguredYouTubeChannelIds().map((id, index) => ({
    id,
    title: CHANNEL_TITLES[id] || `Canal de YouTube ${index + 1}`,
    url: getYouTubeChannelUrl(id)
  }))
}

export const getYouTubeData = async (): Promise<YouTubeData> => {
  if (cachedYouTubeData && cachedYouTubeData.expiresAt > Date.now()) {
    return cachedYouTubeData.data
  }

  const YOUTUBE_API_KEY: string = import.meta.env.YOUTUBE_API_KEY
  const channelIds = getConfiguredYouTubeChannelIds()
  const fallbackChannels = getConfiguredYouTubeChannels()

  if (channelIds.length === 0) {
    return { videos: [], channels: [] }
  }

  if (!YOUTUBE_API_KEY) {
    return { videos: [], channels: fallbackChannels }
  }

  let channels: YouTubeChannelLink[] = fallbackChannels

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

  for (const channelId of channelIds) {
    try {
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

  allVideos.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())

  const result = { videos: allVideos, channels }
  cachedYouTubeData = { data: result, expiresAt: Date.now() + YOUTUBE_CACHE_TTL }
  return result
}
