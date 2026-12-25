import { historyEvents } from '@/app/history/_data/history-events'
import { localizedPaths, localizePath } from '@/lib/i18n/locale-routing'
import { EXHIBITION_RECORD_IDS, exhibitionRecordHref, exhibitionRecordPaths } from '../record-ids'

describe('회차 기록 주소 목록', () => {
  it('id 가 겹치지 않는다 — 공개 주소라서 한 번 정하면 바뀌지 않아야 한다', () => {
    expect(new Set(EXHIBITION_RECORD_IDS).size).toBe(EXHIBITION_RECORD_IDS.length)
  })

  it('연혁의 전시 id 와 정확히 같다', () => {
    const fromHistory = historyEvents.filter(e => e.type === 'exhibition').map(e => e.id)
    expect([...EXHIBITION_RECORD_IDS].sort()).toEqual([...fromHistory].sort())
  })

  it('네 언어 주소로 열린다', () => {
    const paths = new Set(localizedPaths())
    for (const path of exhibitionRecordPaths()) expect(paths.has(path)).toBe(true)
    expect(localizePath(exhibitionRecordHref('2025-6'), 'en')).toBe('/en/exhibitions/past/2025-6')
    expect(localizePath(exhibitionRecordHref('2025-6'), 'zh')).toBe('/zh/exhibitions/past/2025-6')
  })
})
