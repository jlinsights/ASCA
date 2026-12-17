import { z } from 'zod'
import type { Database } from '@/lib/types/database.generated'
import type { ArtistProfileEditorData } from '@/lib/types/profile-editor'

export const ARTIST_PROFILE_COLUMNS =
  'id,name,membership_type,name_en,art_name_ko,art_name_hanja,bio,bio_en,bio_ja,bio_zh,birth_year,specialties,awards,exhibitions,profile_image,visibility'

const text = (max: number) => z.string().trim().max(max).nullable().optional()
const bioText = z.string().max(10000).nullable().optional()
/** 경력 한 줄 — "제10회(2013) 대한민국 동양서예대전 특선" */
const careerLines = z.array(z.string().trim().min(1).max(300)).max(200).optional()

// profileImage 는 받지 않는다 — 사진은 /portrait 라우트가 서버가 만든 주소로만 넣는다
export const artistProfileUpdateSchema = z
  .object({
    nameEn: text(200),
    artNameKo: text(50),
    artNameHanja: text(50),
    bio: bioText,
    bioEn: bioText,
    bioJa: bioText,
    bioZh: bioText,
    birthYear: z.number().int().min(1000).max(new Date().getUTCFullYear()).nullable().optional(),
    specialization: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
    awards: careerLines,
    exhibitions: careerLines,
  })
  .strict()
  .refine(value => Object.keys(value).length > 0)

type ArtistUpdate = Database['public']['Tables']['artists']['Update']

/** 빈 글은 값을 지운다(null) — 빈 칸을 저장해 화면에 빈 줄이 남지 않게 */
const blankToNull = (value: string | null) => (value?.trim() ? value : null)

export function artistProfilePatch(input: z.infer<typeof artistProfileUpdateSchema>) {
  const patch: ArtistUpdate = {}
  if (input.nameEn !== undefined) patch.name_en = input.nameEn
  if (input.artNameKo !== undefined) patch.art_name_ko = blankToNull(input.artNameKo)
  if (input.artNameHanja !== undefined) patch.art_name_hanja = blankToNull(input.artNameHanja)
  if (input.bio !== undefined) patch.bio = input.bio
  if (input.bioEn !== undefined) patch.bio_en = input.bioEn
  if (input.bioJa !== undefined) patch.bio_ja = blankToNull(input.bioJa)
  if (input.bioZh !== undefined) patch.bio_zh = blankToNull(input.bioZh)
  if (input.birthYear !== undefined) patch.birth_year = input.birthYear
  if (input.specialization !== undefined) patch.specialties = input.specialization
  if (input.awards !== undefined) patch.awards = input.awards
  if (input.exhibitions !== undefined) patch.exhibitions = input.exhibitions
  return patch
}

type ArtistRow = Pick<
  Database['public']['Tables']['artists']['Row'],
  | 'id'
  | 'name'
  | 'membership_type'
  | 'name_en'
  | 'art_name_ko'
  | 'art_name_hanja'
  | 'bio'
  | 'bio_en'
  | 'bio_ja'
  | 'bio_zh'
  | 'birth_year'
  | 'specialties'
  | 'awards'
  | 'exhibitions'
  | 'profile_image'
  | 'visibility'
>

export function artistProfileResponse(row: ArtistRow): ArtistProfileEditorData {
  return {
    id: row.id,
    name: row.name,
    membershipType: row.membership_type,
    nameEn: row.name_en,
    artNameKo: row.art_name_ko,
    artNameHanja: row.art_name_hanja,
    bio: row.bio,
    bioEn: row.bio_en,
    bioJa: row.bio_ja,
    bioZh: row.bio_zh,
    birthYear: row.birth_year,
    specialization: row.specialties ?? [],
    awards: row.awards ?? [],
    exhibitions: row.exhibitions ?? [],
    profileImage: row.profile_image,
    visibility:
      row.visibility === 'public' || row.visibility === 'members' ? row.visibility : 'hidden',
  }
}
