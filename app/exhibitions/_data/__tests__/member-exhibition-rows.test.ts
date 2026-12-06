import type { ExhibitionPromotion } from '../exhibition-listings'
import { memberExhibitionEventRows, memberExhibitionNoticeRows } from '../member-exhibition-rows'

const copy = { title: '가상 회원전', venue: '가상 미술관', organizer: '가상 주최' }
const member: ExhibitionPromotion = {
  id: 'member-test',
  publication: 'approved',
  publishFrom: '2026-12-01',
  publishUntil: '2026-12-20',
  startDate: '2026-12-10',
  endDate: '2026-12-20',
  paidPromotion: false,
  memberExhibition: true,
  poster: '/images/test.webp',
  copy: { ko: copy, en: copy, ja: copy, zh: copy },
}

describe('정회원 이사 전시 → 공지·행사 줄', () => {
  it('행사 줄은 전시 기간·장소·포스터를 담고 전시 목록의 카드로 간다', () => {
    expect(memberExhibitionEventRows('2026-12-05', [member])).toEqual([
      expect.objectContaining({
        id: 'exhibition-member-test',
        href: '/exhibitions#promotion-member-test',
        title: '가상 회원전',
        type: 'exhibition',
        phase: 'upcoming',
        year: 2026,
        month: 12,
        day: 10,
        monthDay: '12.10',
        period: '2026년 12월 10일(목) – 12월 20일(일)',
        place: '가상 미술관',
        organizer: '가상 주최',
        poster: '/images/test.webp',
      }),
    ])
    expect(memberExhibitionEventRows('2026-12-10', [member])[0]!.phase).toBe('ongoing')
  })

  it('게재 기간 밖·정회원 전시가 아닌 홍보·초안·외부 포스터 주소는 싣지 않는다', () => {
    expect(memberExhibitionEventRows('2026-11-30', [member])).toEqual([])
    expect(memberExhibitionNoticeRows('2026-12-21', [member])).toEqual([])
    expect(
      memberExhibitionNoticeRows('2026-12-05', [{ ...member, memberExhibition: false }])
    ).toEqual([])
    expect(memberExhibitionNoticeRows('2026-12-05', [{ ...member, publication: 'draft' }])).toEqual(
      []
    )
    const [row] = memberExhibitionNoticeRows('2026-12-05', [
      { ...member, poster: '//example.com/x.png' },
    ])
    expect(row!.poster).toBeUndefined()
  })
})
