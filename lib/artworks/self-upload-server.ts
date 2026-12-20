import 'server-only'
import type { archiveWriter } from '@/lib/archive/writer'
import { artworkThumbUrl } from '@/lib/api/artwork-image'
import {
  artworkFieldsSchema,
  type ArtworkFields,
  type MyArtwork,
  type MyArtworkList,
} from '@/lib/artworks/self-upload'
import { SUBMISSION_BUCKET } from '@/lib/artworks/self-upload-image'
import { log } from '@/lib/utils/logger'

type Db = ReturnType<typeof archiveWriter>

/** 계정마다 — 그림이 저장소에 쌓이므로 시간·하루 두 단계로 막는다(새로 올리기·그림 바꾸기 합산) */
export const ARTWORK_UPLOAD_RATE_LIMITS = [
  { prefix: 'artist-artwork', maxRequests: 15, windowMs: 60 * 60_000 },
  { prefix: 'artist-artwork-day', maxRequests: 40, windowMs: 24 * 60 * 60_000 },
] as const

/** 이 계정에 연결된 작가 행 — 공개 여부만. 없으면 null */
export async function ownedArtist(db: Db, id: string, accountId: string) {
  const { data, error } = await db
    .from('artists')
    .select('id,visibility')
    .eq('id', id)
    .eq('claimed_by_user_id', accountId)
    .maybeSingle()
  if (error) throw error
  return data
}

/** 비공개 버킷의 그림을 지운다. 실패해도 요청은 그대로 끝낸다(개수만 기록) */
export async function removeSubmissionImages(db: Db, paths: string[]) {
  if (!paths.length) return
  // 호출한 쪽이 목록을 비워도 지울 경로가 남도록 복사해서 넘긴다
  const removed = await db.storage.from(SUBMISSION_BUCKET).remove([...paths])
  if (removed.error) log.error('artist artwork image cleanup failed', { count: paths.length })
}

/** 검토 중 그림 미리 보기 주소가 열려 있는 시간(초) */
export const PREVIEW_SECONDS = 10 * 60
const LIST_LIMIT = 300
const ARTWORK_COLUMNS =
  'id,title,title_hanja,title_en,style,medium,year_created,width_cm,height_cm,description,status,images,created_by'

/** 양식의 data(JSON 글) 칸을 검사한다. 맞지 않으면 null */
export function parseArtworkFields(form: FormData): ArtworkFields | null {
  const raw = form.get('data')
  if (typeof raw !== 'string') return null
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  const parsed = artworkFieldsSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

/** images.main 의 썸네일(없으면 원본) 경로 — 비공개 버킷 그림일 때만 */
function privatePreviewPath(images: unknown): string | null {
  const main = (images as { main?: Record<string, unknown> } | null)?.main
  if (!main || main.bucket !== SUBMISSION_BUCKET) return null
  const path = main.thumbnailPath ?? main.path
  return typeof path === 'string' && path ? path : null
}

/** 몇 분 동안만 열리는 주소들. 실패하면 비어 있는 Map(그림 없이 목록은 보인다) */
export async function previewUrls(db: Db, paths: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  if (!paths.length) return out
  const { data, error } = await db.storage
    .from(SUBMISSION_BUCKET)
    .createSignedUrls(paths, PREVIEW_SECONDS)
  if (error || !data) return out
  for (const item of data) if (item.path && item.signedUrl) out.set(item.path, item.signedUrl)
  return out
}

/**
 * 작가 화면 목록 — 공개된 작품 전부(사무국이 넣은 작품 포함) + 작가가 올려 검토 중·돌려받은 작품.
 * 사무국이 넣고 아직 공개하지 않은 작품(draft·created_by admin)은 보이지 않는다.
 */
export async function listMyArtworks(
  db: Db,
  artistId: string,
  canUpload: boolean
): Promise<MyArtworkList> {
  const { data: rows, error } = await db
    .from('artworks')
    .select(ARTWORK_COLUMNS)
    .eq('artist_id', artistId)
    .or('status.eq.published,created_by.eq.artist')
    .order('updated_at', { ascending: false })
    .limit(LIST_LIMIT)
  if (error) throw error
  const uploads = (rows ?? []).filter(row => row.created_by === 'artist').map(row => row.id)
  const submissions = new Map<string, { state: string; review_note: string | null }>()
  if (uploads.length) {
    const { data, error: submissionError } = await db
      .from('artwork_submissions')
      .select('artwork_id,state,review_note')
      .in('artwork_id', uploads)
    if (submissionError) throw submissionError
    for (const row of data ?? []) submissions.set(row.artwork_id, row)
  }

  const artworks: MyArtwork[] = []
  const previews: string[] = []
  for (const row of rows ?? []) {
    const submission = submissions.get(row.id)
    const review = submission?.state
    const state: MyArtwork['state'] | null =
      row.status === 'published'
        ? 'published'
        : review === 'pending' || review === 'returned'
          ? review
          : null
    if (!state) continue
    const preview = state === 'published' ? null : privatePreviewPath(row.images)
    if (preview) previews.push(preview)
    artworks.push({
      id: row.id,
      title: row.title,
      titleHanja: row.title_hanja,
      titleEn: row.title_en,
      style: row.style ?? (row.medium || null),
      year: row.year_created,
      width: row.width_cm,
      height: row.height_cm,
      description: row.description || null,
      state,
      reviewNote: state === 'returned' ? (submission?.review_note ?? null) : null,
      imageUrl: state === 'published' ? artworkThumbUrl(row.images) : preview,
      ownUpload: row.created_by === 'artist',
    })
  }
  const urls = await previewUrls(db, previews)
  for (const artwork of artworks)
    if (artwork.state !== 'published')
      artwork.imageUrl = artwork.imageUrl ? (urls.get(artwork.imageUrl) ?? null) : null
  // 검토 중 → 돌려받음 → 공개됨 순서
  const order = { pending: 0, returned: 1, published: 2 } as const
  artworks.sort((a, b) => order[a.state] - order[b.state])
  return {
    artworks,
    canUpload,
    openCount: artworks.filter(artwork => artwork.state !== 'published').length,
  }
}
