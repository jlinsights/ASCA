import { join } from 'path'
import sharp from 'sharp'
import { historyEvents } from '@/app/history/_data/history-events'
import { EXHIBITION_POSTERS } from '@/app/exhibitions/_data/exhibition-listings'
import { CONTEST_POSTER } from '../home-data'
import { getPosterExhibitions } from '../home-posters'

describe('홈 역대 전시 포스터', () => {
  const exhibitions = getPosterExhibitions(historyEvents)

  it('포스터가 있는 지난 전시를 빠짐없이 최신순으로 담는다', () => {
    const expected = Object.keys(EXHIBITION_POSTERS).filter(id => !id.startsWith('contest-'))
    expect(exhibitions.map(e => e.event.id).toSorted()).toEqual(expected.toSorted())
    const order = exhibitions.map(e => e.event.year * 100 + e.event.month)
    expect(order).toEqual(order.toSorted((a, b) => b - a))
  })

  // 크기가 파일과 어긋나면 그림이 눌리거나 화면이 밀린다
  it('적어 둔 크기가 실제 파일과 같다', async () => {
    for (const poster of [CONTEST_POSTER, ...exhibitions.map(e => e.poster)]) {
      const { width, height } = await sharp(join(process.cwd(), 'public', poster.src)).metadata()
      expect({ src: poster.src, width, height }).toEqual(poster)
    }
  })
})
