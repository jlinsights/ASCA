import { render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import type { ContestPhase } from '@/app/contests/_components/contest-23-data'
import { HomeContest } from '../home-contest'

function renderAt(iso: string, phase: ContestPhase, lang = 'ko') {
  jest.useFakeTimers({ advanceTimers: true, now: new Date(iso) })
  setTestLanguage(lang)
  return render(
    <LanguageProvider>
      <HomeContest initialPhase={phase} />
    </LanguageProvider>
  )
}

afterEach(() => jest.useRealTimers())

describe('HomeContest — 진행 중인 회차', () => {
  it('접수 기간에는 포스터·제목·영문 부제·마감·전시 기간과 두 링크를 보인다', async () => {
    renderAt('2026-12-26T12:00:00+09:00', 'entry')
    expect(
      await screen.findByRole('heading', { name: '제23회 대한민국 동양서예대전' })
    ).toBeInTheDocument()
    expect(screen.getByText('23rd Korea Oriental Calligraphy Exhibition')).toBeInTheDocument()
    expect(screen.getByText(/2027년 1월 31일\(일\) 18:00/)).toBeInTheDocument()
    expect(screen.getByText(/2027년 4월 21일\(수\)/)).toBeInTheDocument()
    expect(screen.getByRole('img')).toHaveAttribute(
      'src',
      expect.stringContaining('poster-2027.webp')
    )
    expect(screen.getAllByRole('link').map(link => link.getAttribute('href'))).toEqual([
      '/contests/23',
      '/contests#contest-flipbook',
    ])
  })

  it('마감이 지나면 마감 줄을 내리고 전시 기간은 남긴다', async () => {
    renderAt('2027-02-10T12:00:00+09:00', 'entry')
    expect(await screen.findByText(/2027년 4월 21일\(수\)/)).toBeInTheDocument()
    expect(screen.queryByText(/2027년 1월 31일/)).not.toBeInTheDocument()
  })

  it('전시가 끝나면 섹션째 내린다', () => {
    const { container } = renderAt('2027-05-02T12:00:00+09:00', 'closed')
    expect(container).toBeEmptyDOMElement()
  })

  it('en: 영문 제목 아래 같은 영문 부제를 되풀이하지 않고 한글이 없다', async () => {
    const { container } = renderAt('2026-12-26T12:00:00+09:00', 'entry', 'en')
    await screen.findByRole('heading', { name: '23rd Korea Oriental Calligraphy Exhibition' })
    expect(screen.getAllByText('23rd Korea Oriental Calligraphy Exhibition')).toHaveLength(1)
    expect(container.textContent).not.toMatch(/[가-힣]/)
  })
})
