import { getSupabaseClient } from '@/lib/supabase'
import { log } from '@/lib/utils/logger'

export interface RecordWork {
  id: string
  title: string
  titleEn: string | null
  artistName: string | null
  artistNameEn: string | null
}

// 한 번에 읽는 쪽 크기. 끝 쪽까지 이어 읽어 작품을 빠뜨리지 않는다(Codex #385 P2)
export const RECORD_WORKS_PAGE = 500
// 쪽 수 상한 — 쿼리가 끝없이 돌지 않게 한다(500 × 40 = 2만 점)
const MAX_PAGES = 40

/**
 * 이 회차(artworks.exhibitions 에 연혁 id 가 들어 있는 작품)로 등록된 작품.
 * 공개 클라이언트로 읽어 RLS(게시된 작품·공개 작가만)를 그대로 따른다. 실패하면 빈 목록 — 페이지는 그대로 뜬다.
 */
export async function loadRecordWorks(recordId: string): Promise<RecordWork[]> {
  try {
    const supabase = getSupabaseClient()
    if (!supabase) return []
    type Row = { id: string; title: string; title_en: string | null; artist_id: string | null }
    const works: Row[] = []
    for (let page = 0; page < MAX_PAGES; page++) {
      const from = page * RECORD_WORKS_PAGE
      const { data, error } = await supabase
        .from('artworks')
        .select('id,title,title_en,artist_id')
        .contains('exhibitions', [recordId])
        .order('title')
        .order('id')
        .range(from, from + RECORD_WORKS_PAGE - 1)
      if (error) {
        log.warn('exhibition record works failed', { recordId, message: error.message })
        return []
      }
      works.push(...((data ?? []) as Row[]))
      if (!data || data.length < RECORD_WORKS_PAGE) break
    }
    if (!works.length) return []
    const artistIds = [...new Set(works.map(work => work.artist_id).filter(Boolean))]
    const { data: artists } = artistIds.length
      ? await supabase.from('artists').select('id,name,name_en').in('id', artistIds)
      : { data: [] }
    const byId = new Map((artists ?? []).map(artist => [artist.id, artist]))
    return works.map(work => {
      const artist = work.artist_id ? byId.get(work.artist_id) : undefined
      return {
        id: work.id,
        title: work.title,
        titleEn: work.title_en ?? null,
        artistName: artist?.name ?? null,
        artistNameEn: artist?.name_en ?? null,
      }
    })
  } catch (error) {
    log.warn('exhibition record works failed', { recordId, message: String(error) })
    return []
  }
}
