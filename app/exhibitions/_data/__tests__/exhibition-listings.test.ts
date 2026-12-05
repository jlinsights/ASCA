import {
  exhibitionToday,
  getExhibitionListings,
  type ExhibitionPromotion,
} from '../exhibition-listings'

const copy = { title: 'Test exhibition', venue: 'Test venue', organizer: 'Independent organizer' }
const promotion: ExhibitionPromotion = {
  id: 'test-only',
  publication: 'approved',
  startDate: '2026-11-10',
  endDate: '2026-11-20',
  publishFrom: '2026-10-01',
  publishUntil: '2027-01-31',
  paidPromotion: true,
  href: 'https://example.com/exhibition',
  copy: { ko: copy, en: copy, ja: copy, zh: copy },
}

describe('외부 전시와 실제 연혁을 구분한 공개 목록', () => {
  it('서울 기준 자정과 날짜 경계를 사용한다', () => {
    expect(exhibitionToday(new Date('2026-11-09T15:00:00Z'))).toBe('2026-11-10')
    expect(exhibitionToday(new Date('2026-11-09T14:59:59Z'))).toBe('2026-11-09')
  })

  it.each([
    ['2026-11-09', 'upcoming'],
    ['2026-11-10', 'current'],
    ['2026-11-20', 'current'],
    ['2026-11-21', 'past'],
  ])('%s: 외부 전시의 실제 시작·종료일로 분류한다', (today, expected) => {
    const [item] = getExhibitionListings('en', today, [], [promotion])
    expect(item).toMatchObject({
      source: 'external',
      organizer: copy.organizer,
      paidPromotion: true,
      status: expected,
    })
  })

  it('미승인·잘못된 날짜·종료 역전 자료는 공개하지 않는다', () => {
    const variants: ExhibitionPromotion[] = [
      { ...promotion, publication: 'draft' },
      { ...promotion, startDate: '2026-02-30' },
      { ...promotion, endDate: '2026-11-01' },
    ]
    expect(getExhibitionListings('ko', '2026-11-15', [], variants)).toEqual([])
  })

  it('같은 외부 전시는 한 번만 표시하고 위험한 링크를 제거한다', () => {
    const unsafe = { ...promotion, href: 'javascript:alert(1)', poster: '//example.com/image.png' }
    const items = getExhibitionListings('ko', '2026-11-15', [], [unsafe, unsafe])
    expect(items).toHaveLength(1)
    expect(items[0]?.href).toBeUndefined()
    expect(items[0]?.poster).toBeUndefined()
  })

  it('계약한 공개 기간 전·후에는 외부 홍보를 노출하지 않는다', () => {
    expect(getExhibitionListings('ko', '2026-09-30', [], [promotion])).toEqual([])
    expect(getExhibitionListings('ko', '2027-02-01', [], [promotion])).toEqual([])
    expect(getExhibitionListings('ko', '2026-10-01', [], [promotion])).toHaveLength(1)
    expect(getExhibitionListings('ko', '2027-01-31', [], [promotion])).toHaveLength(1)
  })

  it('공식 공모전은 월 전체 대신 확인된 전시 기간에만 현재 전시로 분류한다', () => {
    expect(
      getExhibitionListings('ko', '2027-04-01').find(item => item.id === 'contest-23')?.status
    ).toBe('upcoming')
    expect(
      getExhibitionListings('ko', '2027-04-21').find(item => item.id === 'contest-23')?.status
    ).toBe('current')
    expect(
      getExhibitionListings('ko', '2027-05-01').find(item => item.id === 'contest-23')?.status
    ).toBe('past')
  })

  it('2026 書境 특별기획전에 포스터를 싣는다', () => {
    const item = getExhibitionListings('ko', '2026-12-04').find(entry => entry.id === '2026-4')
    expect(item).toMatchObject({
      title: '서경(書境) 새로운 지평 - 동양서예의 현재와 미래',
      status: 'past',
      poster: '/images/business-plan/poster-2026.webp',
    })
  })

  it('희랑글씨 회원전은 게시일부터 예정 전시로, 기간 중 현재 전시로 보인다', () => {
    const find = (today: string) =>
      getExhibitionListings('ko', today).find(item => item.id === 'promotion-heelang-members-2026')
    expect(find('2026-12-03')).toBeUndefined()
    expect(find('2026-12-04')).toMatchObject({
      title: '희랑글씨 회원전',
      venue: '작은미술관 보구곶',
      organizer: '희랑글씨',
      source: 'external',
      status: 'upcoming',
      paidPromotion: false,
      date: '2026-12-25 — 2026-12-31',
      poster: '/images/exhibitions/heelang-members-2026.webp',
    })
    expect(find('2026-12-25')?.status).toBe('current')
    expect(find('2027-01-01')?.status).toBe('past')
    for (const language of ['en', 'ja', 'zh'] as const)
      expect(
        getExhibitionListings(language, '2026-12-04').some(
          item => item.id === 'promotion-heelang-members-2026'
        )
      ).toBe(true)
  })

  it('동방문화대학원대학교 졸업작품전은 협회 참여 작가를 안내하고 기간에 맞춰 분류된다', () => {
    const find = (today: string) =>
      getExhibitionListings('ko', today).find(
        item => item.id === 'promotion-dongbang-graduation-2026'
      )
    expect(find('2026-12-04')).toMatchObject({
      venue: '백악미술관 1·2층',
      organizer: '동방문화대학원대학교',
      status: 'upcoming',
      date: '2026-12-10 — 2026-12-16',
    })
    expect(find('2026-12-04')?.subtitle).toMatch(/소정아.*손지영/)
    expect(find('2026-12-16')?.status).toBe('current')
    expect(find('2026-12-17')?.status).toBe('past')
  })

  it('아직 의뢰된 외부 광고가 없으며 목업은 실제 목록·통계에 들어가지 않는다', () => {
    const items = getExhibitionListings('ko', '2026-11-08')
    expect(items.some(item => item.source === 'external')).toBe(false)
    expect(items.some(item => /먹의 산책|겹쳐진 시간|획의 풍경/.test(item.title))).toBe(false)
  })
})
