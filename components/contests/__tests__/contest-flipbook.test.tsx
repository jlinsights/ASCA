import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import {
  CONTEST_FLIPBOOK_URL,
  CONTEST_FLIPBOOK_URLS,
  ContestFlipbook,
  contestFlipbookUrl,
} from '../contest-flipbook'
import { setTestLanguage } from '@/lib/i18n/testing'

function renderFlipbook(lang = 'ko') {
  setTestLanguage(lang)
  return render(
    <LanguageProvider>
      <ContestFlipbook />
    </LanguageProvider>
  )
}

afterEach(() => {
  window.localStorage.clear()
})

describe('ContestFlipbook', () => {
  it('제23회 공모 요강 플립북을 펼치기를 누르면 제목 있는 iframe 으로 싣는다', async () => {
    renderFlipbook()
    expect(
      await screen.findByRole('heading', { level: 2, name: '제23회 대한민국 동양서예대전' })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '여기서 펼쳐 보기' }))
    const frame = screen.getByTitle('제23회 대한민국 동양서예대전 공모 요강 플립북')
    expect(frame.tagName).toBe('IFRAME')
    expect(frame).toHaveAttribute('src', CONTEST_FLIPBOOK_URL)
    expect(frame).toHaveAttribute('allowfullscreen')
  })

  it('새 창 링크는 같은 플립북을 안전하게 연다', async () => {
    renderFlipbook()
    const link = await screen.findByRole('link', { name: /새 창에서 크게 보기/ })
    expect(link).toHaveAttribute('href', CONTEST_FLIPBOOK_URL)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it.each(['en', 'ja', 'zh'])('%s: 한글이 남지 않는다', async lang => {
    const { container } = renderFlipbook(lang)
    await waitFor(() => expect(container.textContent).not.toMatch(/[가-힣]/))
  })

  it('언어별 책이 없으면 한국어 책을 보여 주고, 있으면 그 책을 보여 준다', () => {
    for (const lang of ['ko', 'en', 'ja', 'zh'] as const) {
      expect(contestFlipbookUrl(lang)).toBe(CONTEST_FLIPBOOK_URLS[lang] ?? CONTEST_FLIPBOOK_URL)
    }
    for (const url of Object.values(CONTEST_FLIPBOOK_URLS)) {
      expect(url.startsWith('https://online.fliphtml5.com/')).toBe(true)
    }
  })

  it.each(['en', 'ja', 'zh'] as const)('%s: 그 언어의 공모요강 플립북을 싣는다', async lang => {
    const url = `https://online.fliphtml5.com/orientalcalligraphy/asca-23rd-call-for-entries-${lang}/`
    expect(contestFlipbookUrl(lang)).toBe(url)
    renderFlipbook(lang)
    await waitFor(() => expect(document.querySelector(`a[href="${url}"]`)).not.toBeNull())
  })
})
