import { render, screen } from '@testing-library/react'
import { HomePromotions } from '../home-promotions'

jest.mock('@/contexts/language-context', () => ({
  useLanguage: () => ({ language: 'ko', t: (key: string) => key }),
}))

describe('홈 주요 소식', () => {
  afterEach(() => jest.useRealTimers())

  // 요청: 히어로 주요 소식에 2027 캘린더 증정 행사가 없었다
  it('신청 기간에는 캘린더 행사를 맨 앞에 둔다', () => {
    jest.useFakeTimers({ now: new Date('2026-10-25T12:00:00+09:00') })
    render(<HomePromotions />)
    const links = screen.getAllByRole('link')
    expect(links[0]).toHaveAttribute('href', '/events/calendar-2027')
    expect(links[0]).toHaveTextContent('calendarFlipbookTitle')
    expect(links).toHaveLength(2)
  })

  it('캘린더 신청 마감 뒤에는 의견 조사만 남긴다', () => {
    jest.useFakeTimers({ now: new Date('2026-12-15T18:00:00+09:00') })
    render(<HomePromotions />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/programs/cultural-exchange#exchange-survey')
    expect(link).toHaveTextContent('homeTripSurveyTitle')
    expect(link).toHaveTextContent('의견 보내기')
  })

  it('의견 조사는 마감일 끝까지 보인다', () => {
    jest.useFakeTimers({ now: new Date('2027-02-15T23:59:59+09:00') })
    render(<HomePromotions />)
    expect(screen.getByRole('link')).toBeInTheDocument()
  })

  it('모두 마감되면 칸도 두지 않는다', () => {
    jest.useFakeTimers({ now: new Date('2027-02-16T00:00:00+09:00') })
    const { container } = render(<HomePromotions />)
    expect(container).toBeEmptyDOMElement()
  })
})
