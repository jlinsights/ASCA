import { render, waitFor } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import type { ExhibitionListing } from '../_data/exhibition-listings'
import { ExhibitionRecordsPage } from '../_components/exhibition-records-page'

jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))

const listing = (i: number, id = `record-${i}`): ExhibitionListing => ({
  id,
  title: `가상 전시 ${i}`,
  date: '2026',
  year: 2026,
  source: id.startsWith('promotion-') ? 'external' : 'association',
  status: 'past',
  paidPromotion: false,
  online: false,
  sortDate: `2026-01-${String(20 - i).padStart(2, '0')}`,
})
const LISTINGS = Array.from({ length: 10 }, (_, i) =>
  i === 8 ? listing(i, 'promotion-target') : listing(i)
)

jest.mock('../_data/exhibition-listings', () => ({
  ...jest.requireActual('../_data/exhibition-listings'),
  getExhibitionListings: () => LISTINGS,
}))

const scrollIntoView = jest.fn()
beforeAll(() => {
  Element.prototype.scrollIntoView = scrollIntoView
})
afterEach(() => {
  window.history.replaceState(null, '', '/')
  scrollIntoView.mockClear()
})

function renderAll(hash = '') {
  setTestLanguage('ko') // URL 을 '/' 로 되돌리므로 앵커는 그 뒤에 단다
  if (hash) window.history.replaceState(null, '', `/exhibitions${hash}`)
  return render(
    <LanguageProvider>
      <ExhibitionRecordsPage variant='all' today='2026-12-06' />
    </LanguageProvider>
  )
}

describe('공지·행사에서 온 전시 앵커', () => {
  it('첫 쪽(6개) 밖의 홍보 카드도 보이게 쪽을 늘리고 그 카드로 스크롤한다', async () => {
    const { container } = renderAll('#promotion-target')
    await waitFor(() => expect(container.querySelector('#promotion-target')).not.toBeNull())
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled())
  })

  it('앵커가 없으면 예전처럼 첫 쪽만 보인다', () => {
    const { container } = renderAll()
    expect(container.querySelector('#promotion-target')).toBeNull()
    const titles = [...container.querySelectorAll('article h3')].map(h => h.textContent)
    expect(titles.filter(t => t?.startsWith('가상 전시'))).toHaveLength(6)
  })
})
