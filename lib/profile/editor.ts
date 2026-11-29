import { z } from 'zod'
import type { Database } from '@/lib/types/database.generated'
import type { ArtistProfileEditorData } from '@/lib/types/profile-editor'
import { SOCIAL_PLATFORMS } from '@/lib/types/profile-editor'
import { normalizeSocialLink } from './social-links'
import { artistPortrait } from './portrait'
import { artistSlugSchema } from './slug'
import { artistNativeCountry, artistNativeHanName } from '@/lib/api/artist-name'
import { parseArtistCareer } from '@/app/artists/[id]/_components/artist-career'

export const ARTIST_PROFILE_COLUMNS =
  'id,name,name_en,name_ja,name_zh,nationality,art_name_ko,art_name_hanja,bio,bio_en,birth_year,specialties,awards,exhibitions,profile_image,profile_image_path,visibility,career_entries,social_links,updated_at,slug,artist_message,featured_artwork_id'

export const careerEntrySchema = z
  .object({
    year: z.number().int().min(1000).max(2999).nullable(),
    text: z.string().trim().min(1).max(500),
  })
  .strict()
const socialValue = (platform: (typeof SOCIAL_PLATFORMS)[number]) =>
  z
    .string()
    .max(500)
    .transform((value, ctx) => {
      try {
        return normalizeSocialLink(platform, value)
      } catch {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'INVALID_SOCIAL_LINK' })
        return z.NEVER
      }
    })
export const socialLinksSchema = z
  .object({
    instagram: socialValue('instagram').optional(),
    youtube: socialValue('youtube').optional(),
    facebook: socialValue('facebook').optional(),
    naver: socialValue('naver').optional(),
    website: socialValue('website').optional(),
  })
  .strict()

/** Browser drafts may contain unfinished fields; only shape and size are checked here. */
export const artistProfileDraftSchema = z
  .object({
    slug: z.string().max(512).nullable(),
    artistMessage: z.string().max(1000).nullable(),
    featuredArtworkId: z.string().nullable(),
    name: z.string().max(200),
    nameEn: z.string().max(200).nullable(),
    nameHanja: z.string().max(200).nullable(),
    artName: z.string().max(100).nullable(),
    bio: z.string().max(10000).nullable(),
    bioEn: z.string().max(10000).nullable(),
    birthYear: z.number().finite().nullable(),
    specialization: z.array(z.string().max(100)).max(20),
    careerEntries: z
      .array(z.object({ year: z.number().finite().nullable(), text: z.string().max(500) }).strict())
      .max(50),
    socialLinks: z
      .object({
        instagram: z.string().max(500).optional(),
        youtube: z.string().max(500).optional(),
        facebook: z.string().max(500).optional(),
        naver: z.string().max(500).optional(),
        website: z.string().max(500).optional(),
      })
      .strict(),
  })
  .strict()

export const artistProfileUpdateSchema = z
  .object({
    slug: z
      .union([artistSlugSchema, z.literal('')])
      .nullable()
      .optional()
      .transform(value => (value === '' ? null : value)),
    name: z.string().trim().min(1).max(200).optional(),
    nameEn: z.string().trim().max(200).nullable().optional(),
    nameHanja: z.string().trim().max(200).nullable().optional(),
    artName: z.string().trim().max(100).nullable().optional(),
    artistMessage: z.string().trim().max(1000).nullable().optional(),
    featuredArtworkId: z.string().uuid().nullable().optional(),
    bio: z.string().max(10000).nullable().optional(),
    bioEn: z.string().max(10000).nullable().optional(),
    birthYear: z.number().int().min(1000).max(new Date().getUTCFullYear()).nullable().optional(),
    specialization: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
    careerEntries: z.array(careerEntrySchema).max(50).optional(),
    socialLinks: socialLinksSchema.optional(),
    removePhoto: z.boolean().optional(),
    expectedUpdatedAt: z.string().datetime({ offset: true }).nullable().optional(),
  })
  .strict()
  .refine(value => Object.keys(value).some(key => key !== 'expectedUpdatedAt'))

export function artistProfilePatch(
  input: z.infer<typeof artistProfileUpdateSchema>,
  storedNationality?: string | null
) {
  const patch: Database['public']['Tables']['artists']['Update'] = {}
  if (input.slug !== undefined) patch.slug = input.slug
  if (input.name !== undefined) patch.name = input.name
  if (input.nameEn !== undefined) patch.name_en = input.nameEn
  if (input.nameHanja !== undefined) {
    if (artistNativeCountry(storedNationality) === 'ja') {
      patch.name_ja = input.nameHanja
      // One logical Han-name field includes the legacy fallback when explicitly cleared.
      if (!input.nameHanja) patch.name_zh = input.nameHanja
    } else patch.name_zh = input.nameHanja
  }
  if (input.artistMessage !== undefined) patch.artist_message = input.artistMessage
  if (input.featuredArtworkId !== undefined) patch.featured_artwork_id = input.featuredArtworkId
  if (input.artName !== undefined) {
    const hanja = /[㐀-鿿豈-﫿]/.test(input.artName ?? '')
    patch.art_name_hanja = hanja ? input.artName : null
    patch.art_name_ko = hanja ? null : input.artName
  }
  if (input.bio !== undefined) patch.bio = input.bio
  if (input.bioEn !== undefined) patch.bio_en = input.bioEn
  if (input.birthYear !== undefined) patch.birth_year = input.birthYear
  if (input.specialization !== undefined) patch.specialties = input.specialization
  if (input.careerEntries !== undefined) patch.career_entries = input.careerEntries
  if (input.socialLinks !== undefined)
    patch.social_links = Object.fromEntries(
      Object.entries(input.socialLinks).filter(([, value]) => value)
    )
  if (input.removePhoto) {
    patch.profile_image = null
    patch.profile_image_path = null
  }
  return patch
}

type ArtistRow = Pick<
  Database['public']['Tables']['artists']['Row'],
  | 'id'
  | 'name'
  | 'name_en'
  | 'name_ja'
  | 'nationality'
  | 'artist_message'
  | 'featured_artwork_id'
  | 'name_zh'
  | 'art_name_ko'
  | 'art_name_hanja'
  | 'career_entries'
  | 'social_links'
  | 'profile_image_path'
  | 'updated_at'
  | 'slug'
  | 'awards'
  | 'exhibitions'
  | 'bio'
  | 'bio_en'
  | 'birth_year'
  | 'specialties'
  | 'profile_image'
  | 'visibility'
>

export function artistProfileResponse(row: ArtistRow): ArtistProfileEditorData {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameEn: row.name_en,
    nameHanja:
      artistNativeCountry(row.nationality) === 'ja'
        ? artistNativeHanName({
            name: row.name,
            nationality: row.nationality,
            nameJa: row.name_ja,
            nameZh: row.name_zh,
          }) ||
          row.name_ja ||
          row.name_zh
        : row.name_zh,
    artName: row.art_name_hanja || row.art_name_ko,
    artistMessage: row.artist_message,
    featuredArtworkId: row.featured_artwork_id,
    bio:
      row.career_entries == null && parseArtistCareer(row.bio, row).entries.length
        ? parseArtistCareer(row.bio, row).paragraphs.join('\n\n')
        : row.bio,
    bioEn: row.bio_en,
    birthYear: row.birth_year,
    specialization: row.specialties ?? [],
    profileImage: artistPortrait(row, true),
    careerEntries:
      row.career_entries == null
        ? parseArtistCareer(row.bio, row).entries
        : (z.array(careerEntrySchema).safeParse(row.career_entries).data ?? []),
    socialLinks: socialLinksSchema.safeParse(row.social_links).data ?? {},
    updatedAt: row.updated_at,
    publicUrl: `/artists/${row.slug || row.id}`,
    visibility:
      row.visibility === 'public' || row.visibility === 'members' ? row.visibility : 'hidden',
  }
}
