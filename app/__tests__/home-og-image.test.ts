import { LOCALE_HEADER } from '@/lib/i18n/locale-routing'
import { generateMetadata } from '../page'

let mockLang: string | null = null
jest.mock('next/headers', () => ({
  headers: async () => new Headers(mockLang ? { [LOCALE_HEADER]: mockLang } : {}),
}))

// 홈 주소가 가장 많이 공유된다 — 사이트 기본 공유 이미지(1200×630)를 써야 한다.
// 예전엔 홈만 흰 바탕 로고 PNG 를 달아 새 공유 이미지(#152)가 홈 공유에 나오지 않았다.
// 페이지가 openGraph 를 달면 루트 레이아웃의 openGraph 는 통째로 바뀌므로 이미지를 빼면 안 된다.
describe('홈 공유 이미지', () => {
  it.each([null, 'en'])('언어 %s — Open Graph 가 기본 공유 이미지를 단다', async value => {
    mockLang = value
    const metadata = await generateMetadata()
    const og = JSON.stringify(metadata.openGraph)
    expect(og).toContain('/images/og-default.jpg')
    expect(og + JSON.stringify(metadata.twitter ?? null)).not.toContain('Logo & Tagline')
  })

  it('언어 주소의 X 카드도 같은 이미지를 쓴다', async () => {
    mockLang = 'en'
    const metadata = await generateMetadata()
    expect(JSON.stringify(metadata.twitter)).toContain('/images/og-default.jpg')
  })
})
