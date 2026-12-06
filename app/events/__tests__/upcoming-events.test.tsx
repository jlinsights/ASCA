import { render, screen } from '@testing-library/react'
import type { EventRow } from '../_components/event-rows'
import { UpcomingEvents } from '../_components/upcoming-events'

jest.mock('@/contexts/language-context', () => ({
  useLanguage: () => ({
    language: 'ko',
    t: (key: string) => (key === 'evPosterAlt' ? '{title} 포스터' : key),
  }),
}))

const base: EventRow = {
  id: 'exhibition-x',
  href: '/exhibitions#promotion-x',
  title: '가상 회원전',
  summary: '협회 정회원 이사 전시',
  type: 'exhibition',
  typeLabel: '전시',
  phase: 'upcoming',
  year: 2026,
  monthDay: '12.10',
  month: 12,
  day: 10,
  period: '2026년 12월 10일(목) – 12월 16일(수)',
  place: '가상 미술관',
  organizer: '가상 주최',
  link: null,
  poster: '/images/x.webp',
}

describe('다가오는 행사 포스터', () => {
  it('포스터가 있으면 제목을 대체 글로 단 포스터가 전시 카드로 이어진다', () => {
    render(<UpcomingEvents rows={[base]} />)
    const img = screen.getByRole('img', { name: '가상 회원전 포스터' })
    expect(img).toHaveAttribute('src', '/images/x.webp')
    expect(img.closest('a')).toHaveAttribute('href', '/exhibitions#promotion-x')
  })

  it('포스터가 없는 행사는 예전처럼 그림 없이 그린다', () => {
    render(<UpcomingEvents rows={[{ ...base, poster: undefined }]} />)
    expect(screen.queryByRole('img')).toBeNull()
  })
})
