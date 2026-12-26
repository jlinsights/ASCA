import { fireEvent, render, screen, within } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { historyEvents } from '@/app/history/_data/history-events'
import { setTestLanguage } from '@/lib/i18n/testing'
import { getPosterExhibitions } from '../home-posters'
import { HomeExhibitions } from '../home-exhibitions'

function renderSection(lang: string) {
  setTestLanguage(lang)
  return render(
    <LanguageProvider>
      <HomeExhibitions exhibitions={getPosterExhibitions(historyEvents)} />
    </LanguageProvider>
  )
}

/** jsdom 에는 배치가 없다 — 스크롤 폭·위치를 직접 준다 */
function setScroll(track: HTMLElement, scrollLeft: number) {
  Object.defineProperties(track, {
    scrollWidth: { configurable: true, value: 2000 },
    clientWidth: { configurable: true, value: 1000 },
    scrollLeft: { configurable: true, writable: true, value: scrollLeft },
  })
  fireEvent.scroll(track)
}

describe('HomeExhibitions — 포스터가 있는 역대 전시', () => {
  it('ko: 카드마다 포스터·제목·날짜·영문 부제만 두고 회차 기록으로 잇는다', async () => {
    const { container } = renderSection('ko')
    expect(await screen.findByText(/2025년 6월 18일/)).toBeInTheDocument()
    const cards = container.querySelectorAll<HTMLElement>('.asca-poster')
    expect(cards).toHaveLength(8)
    const card = within(cards[1]!)
    expect(card.getByRole('link')).toHaveAttribute('href', '/exhibitions/past/2025-6')
    expect(card.getByText('22nd Korea Oriental Calligraphy Exhibition')).toBeInTheDocument()
    expect(cards[0]).toHaveTextContent('New Horizons in East Asian Calligraphy')
    for (const each of cards) expect(each.querySelector('.asca-title-en')).not.toBeNull()
    // 부제·장소·배지는 싣지 않는다
    expect(cards[1]).not.toHaveTextContent('招待作家展')
    expect(cards[1]).not.toHaveTextContent('한국미술관')
  })

  // 회귀: 홈 '최근 전시' 의 날짜가 언어와 무관하게 한국어로 나왔다
  it('en: 날짜·제목에 한글이 없다', async () => {
    const { container } = renderSection('en')
    expect(await screen.findByText(/Jun 18, 2025 \(Wed\) – Jun 24 \(Tue\)/)).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/[가-힣]/)
  })

  it('전체 기록은 지난 전시 페이지로 간다', async () => {
    renderSection('ko')
    expect(await screen.findByRole('link', { name: /전체 보기/ })).toHaveAttribute(
      'href',
      '/exhibitions/past'
    )
  })

  it('화살표 단추는 끝에 닿으면 멈추고, 누르면 그 방향으로 민다', async () => {
    renderSection('ko')
    const track = await screen.findByRole('list', { name: '역대 전시' })
    const scrollBy = jest.fn()
    track.scrollBy = scrollBy
    const previous = screen.getByRole('button', { name: '이전 전시' })
    const next = screen.getByRole('button', { name: '다음 전시' })
    setScroll(track, 0)
    expect(previous).toBeDisabled()
    expect(next).toBeEnabled()
    fireEvent.click(next)
    expect(scrollBy.mock.calls[0][0].left).toBeGreaterThan(0)
    setScroll(track, 1000)
    expect(previous).toBeEnabled()
    expect(next).toBeDisabled()
    fireEvent.click(previous)
    expect(scrollBy.mock.calls[1][0].left).toBeLessThan(0)
  })
})
