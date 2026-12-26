import { render, screen } from '@testing-library/react'
import CulturalExchangePage from '../page'
import { EXCHANGE_TRIP_SURVEY } from '@/lib/surveys/exchange-trip-2027'

jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))
jest.mock('@/components/layout/page-hero', () => ({
  PageHero: ({ title }: { title: string }) => <h1>{title}</h1>,
}))

describe('문화교류 페이지', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date('2026-12-27T12:00:00+09:00') }))
  afterEach(() => jest.useRealTimers())

  it('지난 교류 기록으로 안내한다', () => {
    render(<CulturalExchangePage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('문화교류')
    expect(screen.getByRole('link', { name: '연혁' })).toHaveAttribute('href', '/history')
    expect(screen.getByRole('link', { name: '지난 전시' })).toHaveAttribute(
      'href',
      '/exhibitions/past'
    )
    expect(screen.getByRole('link', { name: '유관단체' })).toHaveAttribute('href', '/partners')
  })

  it('내린 대만 기행 안내를 싣지 않는다', () => {
    const { container } = render(<CulturalExchangePage />)
    expect(container).not.toHaveTextContent('대만')
  })

  it('마감 전에는 의견 조사를 싣고, 홈에서 오는 주소와 처리방침 링크를 갖춘다', () => {
    const { container } = render(<CulturalExchangePage />)
    const survey = screen.getByRole('region', { name: '2027 하반기 교류 기행 의견 조사' })
    expect(`#${survey.id}`).toBe(EXCHANGE_TRIP_SURVEY.href.split('/programs/cultural-exchange')[1])
    expect(container.querySelector('iframe')?.dataset.tallySrc).toContain('tally.so/embed/2jrbDe')
    expect(screen.getByRole('link', { name: '개인정보처리방침' })).toHaveAttribute(
      'href',
      '/privacy-policy'
    )
  })

  it('마감 뒤에는 의견 조사를 내린다', () => {
    jest.setSystemTime(new Date('2027-02-16T00:00:00+09:00'))
    const { container } = render(<CulturalExchangePage />)
    expect(screen.queryByText(/의견 조사/)).toBeNull()
    expect(container.querySelector('iframe')).toBeNull()
  })
})
