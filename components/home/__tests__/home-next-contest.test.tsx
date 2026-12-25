import { render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import { contestPhase } from '@/app/contests/_components/contest-23-data'
import { HomeNextContest } from '../home-next-contest'

afterEach(() => {
  window.localStorage.clear()
})

describe('contestPhase — 제23회 단계', () => {
  it.each([
    ['2026-12-25', 'entry'],
    ['2027-01-31', 'entry'],
    ['2027-02-01', 'judging'],
    ['2027-04-20', 'judging'],
    ['2027-04-21', 'exhibition'],
    ['2027-04-30', 'exhibition'],
    ['2027-05-01', 'closed'],
  ])('%s → %s', (today, expected) => {
    expect(contestPhase(today)).toBe(expected)
  })
})

describe('HomeNextContest — 홈의 진행 중인 회차 한 줄', () => {
  it('접수 기간에는 제23회와 마감일을 /contests/23 링크로 보인다', async () => {
    setTestLanguage('ko')
    render(
      <LanguageProvider>
        <HomeNextContest phase='entry' />
      </LanguageProvider>
    )
    const link = await screen.findByRole('link', { name: /제23회 출품 접수 중/ })
    expect(link).toHaveAttribute('href', '/contests/23')
    expect(link).toHaveTextContent('2027년 1월 31일')
  })

  it('영어 화면은 서수로 적는다', async () => {
    setTestLanguage('en')
    render(
      <LanguageProvider>
        <HomeNextContest phase='exhibition' />
      </LanguageProvider>
    )
    expect(await screen.findByRole('link', { name: /23rd edition on view/ })).toBeInTheDocument()
  })

  it('전시가 끝나면 아무것도 보이지 않는다', () => {
    setTestLanguage('ko')
    const { container } = render(
      <LanguageProvider>
        <HomeNextContest phase='closed' />
      </LanguageProvider>
    )
    expect(container).toBeEmptyDOMElement()
  })
})
