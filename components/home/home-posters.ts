import type { HistoryEvent } from '@/app/history/_data/history-events'
import { EXHIBITION_POSTERS } from '@/app/exhibitions/_data/exhibition-listings'
import { RECORD_POSTER_SIZES } from '@/app/exhibitions/past/_data/record-materials'
import type { HomePoster } from './home-data'

// 서버(app/page.tsx)에서만 부른다 — 연혁 전체를 끌어오므로 클라이언트 컴포넌트에서 import 하지 않는다.

export interface PosterExhibition {
  event: HistoryEvent
  poster: HomePoster
}

/** 포스터가 실제로 있는 지난 전시만, 최신순. 포스터가 없는 회차는 전체 기록 페이지가 맡는다 */
export function getPosterExhibitions(events: readonly HistoryEvent[]): PosterExhibition[] {
  return events
    .filter(event => event.type === 'exhibition')
    .toSorted((a, b) => b.year - a.year || b.month - a.month)
    .flatMap(event => {
      const src = EXHIBITION_POSTERS[event.id]
      const size = src ? RECORD_POSTER_SIZES[src] : undefined
      return src && size ? [{ event, poster: { src, ...size } }] : []
    })
}
