import { getSupabaseClient } from '@/lib/supabase'
import { log } from '@/lib/utils/logger'

export interface RecordWork {
  id: string
  title: string
  titleEn: string | null
  artistName: string | null
  artistNameEn: string | null
}

const MAX_WORKS = 500

/**
 * 이 회차(artworks.exhibitions 에 연혁 id 가 들어 있는 작품)로 등록된 작품.
 * 공개 클라이언트로 읽어 RLS(게시된 작품·공개 작가만)를 그대로 따른다. 실패하면 빈 목록 — 페이지는 그대로 뜬다.
 */
export async function loadRecordWorks(recordId: string): Promise<RecordWork[]> {
  try {
    const supabase = getSupabaseClient()
    if (!supabase) return []
    const { data: works, error } = await supabase
      .from('artworks')
      .select('id,title,title_en,artist_id')
      .contains('exhibitions', [recordId])
      .order('title')
      .limit(MAX_WORKS)
    if (error || !works?.length) {
      if (error) log.warn('exhibition record works failed', { recordId, message: error.message })
      return []
    }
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
