import { render } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import { ExhibitionRecordsPage } from '../_components/exhibition-records-page'

jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))

function renderVariant(variant: 'upcoming' | 'all') {
  setTestLanguage('ko')
  return render(
    <LanguageProvider>
      <ExhibitionRecordsPage variant={variant} today='2026-12-06' />
    </LanguageProvider>
  )
}

describe('예정 전시 배치', () => {
  it('가까운 두 전시를 같은 크기 카드로 나란히, 날짜 순으로 보이고 나머지는 아래 목록에 둔다', () => {
    const { container } = renderVariant('upcoming')
    const spotlight = container.querySelector('[data-layout="spotlight"]')
    const titles = [...(spotlight?.querySelectorAll('article h3') ?? [])].map(h =>
      h.textContent?.trim()
    )
    expect(titles).toEqual(['제17기 졸업작품전', '한획의 거리 展'])
    expect(spotlight?.querySelectorAll('article img')).toHaveLength(2)
    const listedTitles = [...container.querySelectorAll('article h3')]
      .filter(h => !spotlight?.contains(h))
      .map(h => h.textContent?.trim())
    expect(listedTitles[0]).toBe('第23回 大韓民國 東洋書藝大展')
  })

  it('전체 목록은 예전처럼 한 전시를 크게 보인다', () => {
    const { container } = renderVariant('all')
    expect(container.querySelector('[data-layout="spotlight"]')).toBeNull()
  })
})
