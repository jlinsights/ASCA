import { render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import { contestPhase } from '@/app/contests/_components/contest-23-data'
import { HomeNextContest } from '../home-next-contest'

// 컴포넌트가 열릴 때 지금 시각으로 단계를 다시 본다 — 시계를 고정한다(타이머는 진짜로 둔다)
function at(iso: string) {
  jest.useFakeTimers({
    doNotFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'setImmediate',
      'queueMicrotask',
      'nextTick',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  })
  jest.setSystemTime(new Date(iso))
}

afterEach(() => {
  jest.useRealTimers()
  window.localStorage.clear()
})

describe('contestPhase — 제23회 단계', () => {
  it.each([
    ['2026-12-25T12:00:00+09:00', 'entry'],
    // 마감은 1월 31일 18:00(서울) 도착분까지 — 날짜만 보면 자정까지 '접수 중'이 남는다(Codex P2)
    ['2027-01-31T17:59:59+09:00', 'entry'],
    ['2027-01-31T18:00:00+09:00', 'judging'],
    ['2027-01-31T23:00:00+09:00', 'judging'],
    ['2027-04-20T23:59:59+09:00', 'judging'],
    // 서울 날짜로 본다 — UTC 로는 아직 4월 20일이어도 서울은 개막일
    ['2027-04-20T15:00:00Z', 'exhibition'],
    ['2027-04-30T23:59:59+09:00', 'exhibition'],
    ['2027-05-01T00:00:00+09:00', 'closed'],
  ])('%s → %s', (iso, expected) => {
    expect(contestPhase(new Date(iso))).toBe(expected)
  })
})

describe('HomeNextContest — 홈의 진행 중인 회차 한 줄', () => {
  it('접수 기간에는 제23회와 마감일을 /contests/23 링크로 보인다', async () => {
    at('2026-12-25T12:00:00+09:00')
    setTestLanguage('ko')
    render(
      <LanguageProvider>
        <HomeNextContest initialPhase='entry' />
      </LanguageProvider>
    )
    const link = await screen.findByRole('link', { name: /제23회 출품 접수 중/ })
    expect(link).toHaveAttribute('href', '/contests/23')
    expect(link).toHaveTextContent('2027년 1월 31일(일) 18:00 마감')
  })

  it('영어 화면은 서수로 적는다', async () => {
    at('2027-04-25T12:00:00+09:00')
    setTestLanguage('en')
    render(
      <LanguageProvider>
        <HomeNextContest initialPhase='exhibition' />
      </LanguageProvider>
    )
    expect(await screen.findByRole('link', { name: /23rd edition on view/ })).toBeInTheDocument()
  })

  it('서버가 만든 묵은 "접수 중"도 마감 18:00 이 지나면 브라우저에서 바로 바뀐다', async () => {
    at('2027-01-31T18:30:00+09:00')
    setTestLanguage('ko')
    render(
      <LanguageProvider>
        <HomeNextContest initialPhase='entry' />
      </LanguageProvider>
    )
    expect(await screen.findByRole('link', { name: /제23회 심사 중/ })).toBeInTheDocument()
    expect(screen.queryByText(/접수 중/)).not.toBeInTheDocument()
  })

  it('전시가 끝나면 아무것도 보이지 않는다', () => {
    at('2027-05-02T12:00:00+09:00')
    setTestLanguage('ko')
    const { container } = render(
      <LanguageProvider>
        <HomeNextContest initialPhase='closed' />
      </LanguageProvider>
    )
    expect(container).toBeEmptyDOMElement()
  })
})
