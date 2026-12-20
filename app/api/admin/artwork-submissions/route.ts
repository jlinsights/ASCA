import { NextResponse } from 'next/server'
import { archiveIdentity, archiveWriter } from '@/lib/archive/writer'
import { previewUrls } from '@/lib/artworks/self-upload-server'
import { SUBMISSION_BUCKET } from '@/lib/artworks/self-upload-image'
import { log } from '@/lib/utils/logger'

export const dynamic = 'force-dynamic'
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' }
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })

const QUEUE_LIMIT = 100
const ARTWORK_COLUMNS =
  'id,artist_id,title,title_hanja,title_en,style,year_created,width_cm,height_cm,description,images,artist:artists(id,name,name_zh,visibility)'

function privatePaths(images: unknown): { main: string | null; thumb: string | null } {
  const main = (images as { main?: Record<string, unknown> } | null)?.main
  if (!main || main.bucket !== SUBMISSION_BUCKET) return { main: null, thumb: null }
  const pick = (value: unknown) => (typeof value === 'string' && value ? value : null)
  return { main: pick(main.path), thumb: pick(main.thumbnailPath) }
}

// 검토를 기다리는 작가 작품 — 관리자(MFA 완료)만, 먼저 올린 순
export async function GET() {
  const identity = await archiveIdentity()
  if (!identity) return json({ error: 'Authentication required', code: 'UNAUTHORIZED' }, 401)
  if (!identity.admin) return json({ error: 'Admin only', code: 'FORBIDDEN' }, 403)
  try {
    const db = archiveWriter()
    const { data: queue, error } = await db
      .from('artwork_submissions')
      .select('artwork_id,account_id,submitted_at')
      .eq('state', 'pending')
      .order('submitted_at', { ascending: true })
      .limit(QUEUE_LIMIT)
    if (error) throw error
    const ids = (queue ?? []).map(row => row.artwork_id)
    if (!ids.length) return json({ data: [] })
    const { data: artworks, error: artworkError } = await db
      .from('artworks')
      .select(ARTWORK_COLUMNS)
      .in('id', ids)
    if (artworkError) throw artworkError
    const byId = new Map((artworks ?? []).map(row => [row.id, row]))

    const paths = (artworks ?? []).flatMap(row => {
      const { main, thumb } = privatePaths(row.images)
      return [main, thumb].filter((value): value is string => !!value)
    })
    const urls = await previewUrls(db, paths)
    // 누가 올렸는지 — 계정 이메일을 관리자 응답에만 붙인다
    const emails = new Map<string, string | null>()
    await Promise.all(
      [...new Set((queue ?? []).map(row => row.account_id).filter((v): v is string => !!v))].map(
        async accountId => {
          const { data: user } = await db.auth.admin.getUserById(accountId)
          emails.set(accountId, user?.user?.email ?? null)
        }
      )
    )

    const data = (queue ?? []).flatMap(row => {
      const artwork = byId.get(row.artwork_id)
      if (!artwork) return []
      const { main, thumb } = privatePaths(artwork.images)
      return [
        {
          id: artwork.id,
          submittedAt: row.submitted_at,
          submitterEmail: row.account_id ? (emails.get(row.account_id) ?? null) : null,
          title: artwork.title,
          titleHanja: artwork.title_hanja,
          titleEn: artwork.title_en,
          style: artwork.style,
          year: artwork.year_created,
          width: artwork.width_cm,
          height: artwork.height_cm,
          description: artwork.description || null,
          imageUrl: main ? (urls.get(main) ?? null) : null,
          thumbUrl: thumb ? (urls.get(thumb) ?? null) : null,
          artist: artwork.artist,
        },
      ]
    })
    return json({ data })
  } catch (error) {
    log.error('admin artwork submissions list failed', error)
    return json({ error: 'Submission list unavailable', code: 'SUBMISSIONS_UNAVAILABLE' }, 500)
  }
}
