import { render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { SectionQuickLinks } from '../section-quick-links'
import type { QuickLinkHref } from '../quick-links'
import { setTestLanguage } from '@/lib/i18n/testing'

function renderNav(lang: string, current: QuickLinkHref = '/exhibitions') {
  setTestLanguage(lang)
  return render(
    <LanguageProvider>
      <SectionQuickLinks current={current} />
    </LanguageProvider>
  )
}

afterEach(() => {
  window.localStorage.clear()
})

describe('SectionQuickLinks — 갈래 페이지 하단 둘러보기', () => {
  it('ko: 여섯 갈래를 보이고 지금 갈래만 표시한다', async () => {
    renderNav('ko', '/exhibitions')
    expect(await screen.findByRole('navigation', { name: '협회 둘러보기' })).toBeInTheDocument()
    const links = screen.getAllByRole('link')
    expect(links.map(link => link.getAttribute('href'))).toEqual([
      '/contests',
      '/exhibitions',
      '/artists',
      '/academy',
      '/introductions',
      '/regulations',
    ])
    expect(screen.getByRole('link', { name: '전시' })).toHaveAttribute('aria-current', 'page')
    expect(links.filter(link => link.hasAttribute('aria-current'))).toHaveLength(1)
    expect(screen.getByRole('link', { name: '규정' })).toBeInTheDocument()
  })

  it('en: 영어 주소와 영어 이름을 쓴다', async () => {
    renderNav('en', '/regulations')
    expect(await screen.findByRole('navigation', { name: 'Explore ASCA' })).toBeInTheDocument()
    const current = screen.getByRole('link', { name: 'Regulations' })
    expect(current).toHaveAttribute('href', '/en/regulations')
    expect(current).toHaveAttribute('aria-current', 'page')
    const labels = screen.getAllByRole('link').map(link => link.textContent ?? '')
    expect(labels.join('')).not.toMatch(/[가-힣]/)
  })

  it.each(['ja', 'zh'])('%s: 번역 키 이름이 드러나지 않는다', async lang => {
    const { container } = renderNav(lang)
    await screen.findAllByRole('link')
    expect(container.textContent).not.toMatch(/homeQuick|siteQuickNav/)
  })
})
