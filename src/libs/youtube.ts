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

interface YouTubeThumbnail {
  url?: string
}

interface YouTubeChannelResponse {
  items?: Array<{
    contentDetails?: {
      relatedPlaylists?: {
        uploads?: string
      }
    }
  }>
}

interface YouTubePlaylistResponse {
  items?: Array<{
    contentDetails?: {
      videoId?: string
    }
  }>
}

interface YouTubeVideoResource {
  id: string
  snippet: {
    title: string
    description: string
    publishedAt: string
    channelTitle: string
    thumbnails: Record<string, YouTubeThumbnail | undefined>
  }
  contentDetails?: {
    duration?: string
  }
  statistics?: {
    viewCount?: string
  }
}

interface YouTubeVideosResponse {
  items?: YouTubeVideoResource[]
}

const API_BASE = 'https://www.googleapis.com/youtube/v3'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000
const MAX_RESULTS_PER_CHANNEL = 4

let cachedVideos: { data: YouTubeVideo[], expiresAt: number } | null = null

const fetchApi = async <T>(url: URL): Promise<T> => {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`YouTube API respondió ${response.status}`)
  }
  return await response.json() as T
}

const bestThumbnail = (thumbnails: Record<string, YouTubeThumbnail | undefined>): string | undefined => {
  return thumbnails.maxres?.url ??
    thumbnails.standard?.url ??
    thumbnails.high?.url ??
    thumbnails.medium?.url ??
    thumbnails.default?.url
}

const getChannelVideos = async (apiKey: string, channelId: string): Promise<YouTubeVideo[]> => {
  const channelUrl = new URL(`${API_BASE}/channels`)
  channelUrl.searchParams.set('key', apiKey)
  channelUrl.searchParams.set('part', 'contentDetails')
  channelUrl.searchParams.set('id', channelId)

  const channelData = await fetchApi<YouTubeChannelResponse>(channelUrl)
  const uploadsPlaylistId = channelData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads
  if (!uploadsPlaylistId) return []

  const playlistUrl = new URL(`${API_BASE}/playlistItems`)
  playlistUrl.searchParams.set('key', apiKey)
  playlistUrl.searchParams.set('part', 'snippet,contentDetails')
  playlistUrl.searchParams.set('playlistId', uploadsPlaylistId)
  playlistUrl.searchParams.set('maxResults', String(MAX_RESULTS_PER_CHANNEL))

  const playlistData = await fetchApi<YouTubePlaylistResponse>(playlistUrl)
  const videoIds = (playlistData.items ?? [])
    .map(item => item.contentDetails?.videoId)
    .filter((id): id is string => typeof id === 'string' && id.length > 0)

  if (videoIds.length === 0) return []

  const videosUrl = new URL(`${API_BASE}/videos`)
  videosUrl.searchParams.set('key', apiKey)
  videosUrl.searchParams.set('part', 'snippet,contentDetails,statistics')
  videosUrl.searchParams.set('id', videoIds.join(','))

  const videosData = await fetchApi<YouTubeVideosResponse>(videosUrl)
  const videosById = new Map((videosData.items ?? []).map(video => [video.id, video]))

  return videoIds
    .map(id => videosById.get(id))
    .filter((video): video is YouTubeVideoResource => video !== undefined)
    .map(video => ({
      id: video.id,
      title: video.snippet.title,
      description: video.snippet.description,
      thumbnail: bestThumbnail(video.snippet.thumbnails) ?? `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`,
      publishedAt: video.snippet.publishedAt,
      duration: video.contentDetails?.duration ?? 'PT0S',
      viewCount: video.statistics?.viewCount ?? '0',
      channelId,
      channelTitle: video.snippet.channelTitle
    }))
}

export const getYouTubeVideos = async (): Promise<YouTubeVideo[]> => {
  if (cachedVideos && cachedVideos.expiresAt > Date.now()) {
    return cachedVideos.data
  }

  const apiKey = import.meta.env.YOUTUBE_API_KEY
  const channelIdsRaw = import.meta.env.YOUTUBE_CHANNEL_IDS

  if (typeof apiKey !== 'string' || !apiKey || typeof channelIdsRaw !== 'string' || !channelIdsRaw) {
    return []
  }

  const channelIds = channelIdsRaw
    .split(',')
    .map(id => id.trim())
    .filter(id => id.length > 0)

  if (channelIds.length === 0) return []

  const allVideos: YouTubeVideo[] = []

  for (const channelId of channelIds) {
    try {
      const channelVideos = await getChannelVideos(apiKey, channelId)
      allVideos.push(...channelVideos)
    } catch (error) {
      console.error(`Error procesando canal de YouTube ${channelId}:`, error)
    }
  }

  allVideos.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())

  if (allVideos.length > 0) {
    cachedVideos = { data: allVideos, expiresAt: Date.now() + CACHE_TTL_MS }
  }

  return allVideos
}
