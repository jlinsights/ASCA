import { SOCIAL_PLATFORMS, type SocialLinks, type SocialPlatform } from '@/lib/types/profile-editor'

export function safeSocialLinks(value: unknown): SocialLinks {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result: SocialLinks = {}
  for (const platform of SOCIAL_PLATFORMS) {
    const raw = (value as Record<string, unknown>)[platform]
    if (typeof raw !== 'string') continue
    try {
      const url = normalizeSocialLink(platform, raw)
      if (url) result[platform] = url
    } catch {
      /* Invalid legacy/admin-entered addresses are not rendered as links. */
    }
  }
  return result
}

/** Normalize handles without fetching user-controlled URLs. */
export function normalizeSocialLink(platform: SocialPlatform, input: string): string {
  const text = input.trim()
  if (!text) return ''
  let value = text
  if (!/^https?:\/\//i.test(value)) {
    if (/^[\w.-]+\.[a-z]{2,}(?:\/|$)/i.test(value)) value = `https://${value}`
    else {
      const handle = value.replace(/^@/, '')
      if (!/^[\p{L}\p{N}_.-]{1,100}$/u.test(handle) || platform === 'website')
        throw new Error('INVALID_SOCIAL_LINK')
      const bases = {
        instagram: 'https://www.instagram.com/',
        youtube: 'https://www.youtube.com/@',
        facebook: 'https://www.facebook.com/',
        naver: 'https://blog.naver.com/',
      }
      value = `${bases[platform]}${encodeURIComponent(handle)}`
    }
  }
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password || url.port || value.length > 500)
    throw new Error('INVALID_SOCIAL_LINK')
  const hosts: Record<SocialPlatform, string[]> = {
    instagram: ['instagram.com', 'www.instagram.com'],
    youtube: ['youtube.com', 'www.youtube.com', 'youtu.be'],
    facebook: ['facebook.com', 'www.facebook.com'],
    naver: ['blog.naver.com'],
    website: [],
  }
  if (platform !== 'website' && !hosts[platform].includes(url.hostname))
    throw new Error('INVALID_SOCIAL_LINK')
  url.hash = ''
  return url.href
}
