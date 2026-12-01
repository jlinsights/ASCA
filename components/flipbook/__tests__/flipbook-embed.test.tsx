import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import { FLIPHTML5_ORIGIN, FlipbookEmbed } from '../flipbook-embed'

const URL = `${FLIPHTML5_ORIGIN}/orientalcalligraphy/ulsw/`

function renderEmbed(lang = 'ko') {
  setTestLanguage(lang)
  return render(
    <LanguageProvider>
      <FlipbookEmbed id='test-flipbook' url={URL} keyPrefix='contestFlipbook' />
    </LanguageProvider>
  )
}

afterEach(() => {
  window.localStorage.clear()
})

// FlipHTML5 iframe 은 약 2MB 에 운영사의 광고 추적(Google Ads 쿠키)까지 싣는다.
// 페이지를 여는 것만으로 불러오면 첫 화면이 느려지고 처리방침에 없는 추적이 돈다 — 누를 때만 싣는다.
describe('FlipbookEmbed', () => {
  it('처음에는 iframe 을 싣지 않는다', async () => {
    renderEmbed()
    await screen.findByRole('heading', { level: 2 })
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('펼치기 버튼을 누르면 제목 있는 iframe 을 싣는다', async () => {
    renderEmbed()
    fireEvent.click(await screen.findByRole('button', { name: '여기서 펼쳐 보기' }))
    const frame = screen.getByTitle('제23회 대한민국 동양서예대전 공모 요강 플립북')
    expect(frame.tagName).toBe('IFRAME')
    expect(frame).toHaveAttribute('src', URL)
    expect(screen.queryByRole('button', { name: '여기서 펼쳐 보기' })).toBeNull()
  })

  // 누른 버튼이 사라지면 키보드 포커스가 문서 처음으로 돌아간다 — 새로 연 책으로 옮긴다
  it('펼친 뒤 키보드 포커스가 책(iframe)으로 옮겨 간다', async () => {
    renderEmbed()
    const button = await screen.findByRole('button', { name: '여기서 펼쳐 보기' })
    button.focus()
    fireEvent.click(button)
    expect(document.activeElement).toBe(
      screen.getByTitle('제23회 대한민국 동양서예대전 공모 요강 플립북')
    )
  })

  it('불러오기 전에 외부 서비스에서 불러온다고 알린다', async () => {
    renderEmbed()
    expect(await screen.findByText(/FlipHTML5/)).toBeInTheDocument()
  })

  it.each(['en', 'ja', 'zh'])('%s: 펼치기 전에도 한글이 남지 않는다', async lang => {
    const { container } = renderEmbed(lang)
    await waitFor(() => expect(container.textContent).not.toMatch(/[가-힣]/))
  })
})
