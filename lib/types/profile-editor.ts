/** The self-service editor supports real artist columns only. */
export interface ArtistProfileUpdates {
  slug?: string | null
  name?: string
  nameEn?: string | null
  nameHanja?: string | null
  artName?: string | null
  artistMessage?: string | null
  featuredArtworkId?: string | null
  bio?: string | null
  bioEn?: string | null
  birthYear?: number | null
  specialization?: string[]
  careerEntries?: CareerEntry[]
  socialLinks?: SocialLinks
  removePhoto?: boolean
  expectedUpdatedAt?: string | null
}

export interface CareerEntry {
  year: number | null
  text: string
}
export const SOCIAL_PLATFORMS = ['instagram', 'youtube', 'facebook', 'naver', 'website'] as const
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]
export type SocialLinks = Partial<Record<SocialPlatform, string>>

export interface ArtistProfileEditorData {
  slug: string | null
  id: string
  name: string
  nameEn: string | null
  nameHanja: string | null
  artName: string | null
  artistMessage: string | null
  featuredArtworkId: string | null
  publishedWorks?: { id: string; title: string; imageUrl: string | null }[]
  bio: string | null
  bioEn: string | null
  birthYear: number | null
  specialization: string[]
  profileImage: string | null
  careerEntries: CareerEntry[]
  socialLinks: SocialLinks
  updatedAt: string | null
  publicUrl: string
  /** Membership/dues policy controls this value; it is never an editable field. */
  readonly visibility: 'public' | 'members' | 'hidden'
}
