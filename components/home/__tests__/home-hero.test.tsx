import { render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import { HomeHero } from '../home-hero'

function renderHero(lang: string) {
  setTestLanguage(lang)
  return render(
    <LanguageProvider>
      <HomeHero contestPhase='entry' />
    </LanguageProvider>
  )
}

describe('HomeHero — 작품과 협회명만 두는 첫 화면', () => {
  beforeEach(() => {
    jest.useFakeTimers({ advanceTimers: true, now: new Date('2026-12-26T12:00:00+09:00') })
  })
  afterEach(() => jest.useRealTimers())

  it.each([
    ['ko', '동양서예협회'],
    ['en', 'The Asian Society of Calligraphic Arts'],
    ['ja', '東洋書道協会'],
    ['zh', '東洋書藝協會'],
  ])('%s: 제목은 협회 공식 명칭이다', async (lang, name) => {
    renderHero(lang)
    expect(await screen.findByRole('heading', { level: 1, name })).toBeInTheDocument()
  })

  it('출품 마감 안내가 첫 화면에 있고 제23회 안내로 간다', async () => {
    renderHero('ko')
    const link = await screen.findByRole('link', { name: /제23회 출품 접수 중/ })
    expect(link).toHaveAttribute('href', '/contests/23')
  })

  it('마감 안내 말고는 버튼·카드를 얹지 않는다', async () => {
    renderHero('ko')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('작품 그림은 하나만 받고, 먼저 받으며, 크기를 미리 밝힌다', () => {
    const { container } = renderHero('ko')
    const images = container.querySelectorAll('img')
    expect(images).toHaveLength(1)
    expect(images[0]).toHaveAttribute('width')
    expect(images[0]).toHaveAttribute('height')
    expect(images[0]).toHaveAttribute('fetchpriority', 'high')
    expect(images[0]).not.toHaveAttribute('loading', 'lazy')
    expect(images[0]?.getAttribute('alt')).toMatch(/임현기/)
  })

  it('두 작품을 문서 머리에서 먼저 알리되, 화면 방향마다 한 점만 받게 한다', () => {
    renderHero('ko')
    const links = [
      ...document.head.querySelectorAll<HTMLLinkElement>("link[rel='preload'][as='image']"),
    ]
    expect(links.map(l => l.media)).toEqual([
      '(max-aspect-ratio: 1/1)',
      'not all and (max-aspect-ratio: 1/1)',
    ])
    expect(links[0]?.getAttribute('imagesrcset')).toContain('muae-720.avif')
    expect(links[1]?.getAttribute('imagesrcset')).toContain('beopgo-changsin-1440.avif')
  })
})
