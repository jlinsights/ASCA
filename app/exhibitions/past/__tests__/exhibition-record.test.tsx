import { render, screen } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import { EXHIBITION_RECORD_IDS } from '@/lib/exhibitions/record-ids'
import { findRegulation } from '@/lib/regulations/catalog'
import { loadRegulation } from '@/lib/regulations/load'
import { getExhibitionListings } from '../../_data/exhibition-listings'
import { ExhibitionRecordDetail } from '../_components/exhibition-record-detail'
import { CATALOG_REGULATION_HREF } from '../_components/catalog-guide'
import { recordPageCopy } from '../_data/record-page-copy'

jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean }) => {
    const { priority: _priority, ...rest } = props
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...rest} />
  },
}))
jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))

function renderIn(lang: string, ui: React.ReactElement) {
  setTestLanguage(lang)
  return render(<LanguageProvider>{ui}</LanguageProvider>)
}

afterEach(() => window.localStorage.clear())

describe('회차 기록 페이지', () => {
  it('기간·장소를 모르는 회차는 지어내지 않고 "확인 필요"로 적는다', () => {
    // 第15回(2018) — 기간이 비어 있다(2026-10-24 결정)
    renderIn('ko', <ExhibitionRecordDetail recordId='2018-7' works={[]} />)
    expect(screen.getAllByText('확인 필요').length).toBeGreaterThan(0)
    expect(screen.getByText('이 회차 도록의 온라인 열람본은 확인 필요입니다.')).toBeInTheDocument()
  })

  it.each([
    ['en', 'To be confirmed'],
    ['ja', '確認中'],
    ['zh', '待確認'],
  ])('%s 화면에서도 "확인 필요"를 그 언어로 적는다', async (lang, text) => {
    renderIn(lang, <ExhibitionRecordDetail recordId='2018-7' works={[]} />)
    expect((await screen.findAllByText(text)).length).toBeGreaterThan(0)
  })

  it('기간이 있는 회차는 연혁의 기간과 포스터를 싣는다', () => {
    renderIn('ko', <ExhibitionRecordDetail recordId='2025-6' works={[]} />)
    expect(screen.getByText('2025년 6월 18일(수) ~ 6월 24일(화)')).toBeInTheDocument()
    expect(screen.getByAltText(/포스터$/)).toHaveAttribute(
      'src',
      '/images/business-plan/poster-2025.webp'
    )
  })

  it('등록된 작품이 있으면 전체 출품 목록이 아니라고 밝히고 작품 페이지로 잇는다', () => {
    const works = [
      { id: 'w1', title: '작품 하나', titleEn: null, artistName: '작가', artistNameEn: null },
    ]
    renderIn('ko', <ExhibitionRecordDetail recordId='2022-7' works={works} />)
    expect(screen.getByText(/전체 출품 목록이 아닙니다/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /작품 하나/ })).toHaveAttribute('href', '/artworks/w1')
  })

  it('작품이 없으면 작품 칸을 숨긴다', () => {
    renderIn('ko', <ExhibitionRecordDetail recordId='2018-7' works={[]} />)
    expect(screen.queryByText('사이트에 등록된 작품')).not.toBeInTheDocument()
  })

  it('도록 안내는 가격 없이 회비 규정 제9조로 잇는다', () => {
    const { container } = renderIn('ko', <ExhibitionRecordDetail recordId='2018-7' works={[]} />)
    expect(screen.getByRole('link', { name: /회비 규정 제9조/ })).toHaveAttribute(
      'href',
      '/regulations/membership-dues#a9'
    )
    expect(container.textContent).not.toMatch(/\d+\s*만\s*원|₩/)
  })
})

describe('회비 규정 제9조 앵커', () => {
  it('규정 화면의 제9조(도록비) 조문 id 와 같다', () => {
    const doc = loadRegulation(findRegulation('membership-dues')!)
    const article = doc.sections.flatMap(s => s.articles).find(a => a.id === 'a9')
    expect(article?.title).toBe('도록비')
    expect(CATALOG_REGULATION_HREF).toBe('/regulations/membership-dues#a9')
  })
})

describe('언어별 제목·설명', () => {
  it.each(['en', 'ja', 'zh'] as const)('%s 설명에 한글이 남지 않는다', lang => {
    for (const id of EXHIBITION_RECORD_IDS) {
      const copy = recordPageCopy(id, lang)
      expect(copy).toBeDefined()
      expect(`${copy!.title} ${copy!.description}`).not.toMatch(/[가-힣]/)
    }
  })
})

describe('전시 목록 카드 링크', () => {
  const listings = getExhibitionListings('ko', '2026-12-25')

  it('따로 안내 페이지가 없는 협회 전시는 회차 기록으로 간다', () => {
    expect(listings.find(item => item.id === '2025-6')?.href).toBe('/exhibitions/past/2025-6')
    expect(listings.find(item => item.id === '2005-7')?.href).toBe('/exhibitions/past/2005-7')
  })

  it('제23회는 원래 안내 페이지를 유지한다', () => {
    const contest = listings.find(item => item.id === 'contest-23')
    expect(contest?.href).not.toMatch(/^\/exhibitions\/past\//)
  })
})
