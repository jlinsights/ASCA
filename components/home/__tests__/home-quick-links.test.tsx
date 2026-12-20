import { render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { HomeQuickLinks } from '../home-quick-links'
import { setTestLanguage } from '@/lib/i18n/testing'

function renderLinks(lang: string) {
  setTestLanguage(lang)
  return render(
    <LanguageProvider>
      <HomeQuickLinks />
    </LanguageProvider>
  )
}

afterEach(() => {
  window.localStorage.clear()
})

describe('HomeQuickLinks — 홈 바로가기 여섯 갈래', () => {
  it('ko: 여섯 갈래가 각 페이지로 이어진다', async () => {
    renderLinks('ko')
    expect(await screen.findByRole('navigation', { name: '바로가기' })).toBeInTheDocument()
    const hrefs = screen.getAllByRole('link').map(link => link.getAttribute('href'))
    expect(hrefs).toEqual([
      '/contests',
      '/exhibitions',
      '/artists',
      '/academy',
      '/introductions',
      '/regulations',
    ])
    // 한자 표지는 읽지 않고 이름만 읽힌다
    expect(screen.getByRole('link', { name: '공모' })).toBeInTheDocument()
  })

  it('en: 링크가 영어 주소(/en/...)로 간다', async () => {
    renderLinks('en')
    expect(await screen.findByRole('link', { name: 'Regulations' })).toHaveAttribute(
      'href',
      '/en/regulations'
    )
  })

  it.each(['en', 'ja', 'zh'])('%s: 번역 키 이름이 드러나지 않는다', async lang => {
    const { container } = renderLinks(lang)
    await screen.findAllByRole('link')
    expect(container.textContent).not.toMatch(/homeQuick/)
  })

  it('en: 이름에 한글이 없다', async () => {
    renderLinks('en')
    expect(await screen.findByRole('link', { name: 'Open Call' })).toBeInTheDocument()
    const labels = screen.getAllByRole('link').map(link => link.textContent ?? '')
    expect(labels.join('')).not.toMatch(/[가-힣]/)
  })
})
