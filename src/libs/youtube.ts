export interface YouTubeChannelLink {
  id: string
  title: string
  url: string
}

const CHANNEL_TITLES: Record<string, string> = {
  'UCDZrJbNHnj6Xea8W-feKZsw': 'Sayk',
  'UCg-65IDn5BqqR6RPPUll6Hw': 'ElJerboPA',
  'UCV0oYYJIcOyhYH2l9fctX0Q': 'Chris Torres Simracing'
}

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
