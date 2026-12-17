import { render, screen, within } from '@testing-library/react'
import ArtistPage, { generateMetadata } from '../page'

const ARTIST = 'e19df5c5-0f91-431b-8891-9f79ee98f3f4'
const PHOTO = `https://caxjyimsuvjnbmjoxfad.supabase.co/storage/v1/object/public/artist-images/profiles/${ARTIST}.png`
const BASE = 'https://caxjyimsuvjnbmjoxfad.supabase.co'

const getArtist = jest.fn()
const worksQuery = jest.fn()
const loadRelated = jest.fn()
const getAccount = jest.fn()

const redirect = jest.fn()
jest.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: (url: string) => redirect(url),
}))
jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))
let mockLanguage: 'ko' | 'en' | 'ja' | 'zh' = 'ko'
jest.mock('@/contexts/language-context', () => {
  // 실제 언어별 표로 찾는다 — 키가 빠지면 키 이름이 그대로 나와 테스트가 잡는다
  const { translations } = jest.requireActual('@/lib/i18n/translations')
  return {
    useLanguage: () => ({
      language: mockLanguage,
      t: (key: string) => translations[mockLanguage][key] || key,
    }),
  }
})
jest.mock('@/lib/utils/logger', () => ({ log: { error: jest.fn() } }))
jest.mock('@/lib/api/artists', () => ({ getArtist: (key: string) => getArtist(key) }))
jest.mock('@/lib/auth/server', () => ({ getAccount: () => getAccount() }))
jest.mock('../_components/load-related-artists', () => ({
  loadRelatedArtists: (...args: unknown[]) => loadRelated(...args),
}))
jest.mock('@/lib/supabase', () => ({
  getSupabaseClient: () => ({
    from: (table: string) => {
      const filters: Array<[string, unknown]> = []
      const chain = {
        select: () => chain,
        eq: (column: string, value: unknown) => {
          filters.push([column, value])
          return filters.length === 2 ? worksQuery(table, filters) : chain
        },
      }
      return chain
    },
  }),
}))

const artistRow = {
  id: ARTIST,
  name: '김형석',
  name_en: null,
  name_ja: null,
  name_zh: '金炯石',
  bio: '고려대학교 경영대학원 수료',
  bio_en: null,
  bio_ja: null,
  bio_zh: null,
  birth_year: null,
  death_year: null,
  nationality: '韓國',
  specialties: [],
  awards: [],
  exhibitions: [],
  profile_image: PHOTO,
  membership_type: '초대작가, 심사위원',
  artist_type: null,
  title: '심사위원',
  created_at: null,
  updated_at: null,
  airtable_id: null,
  slug: 'jeongam',
}

const works = [
  {
    id: 'w1',
    title: '獨逍遙',
    title_en: null,
    year_created: 2025,
    style: '행서',
    tags: ['特選', '행서'],
    images: { main: { path: 'w1/main.webp', width: 600, height: 1800 } },
  },
  {
    id: 'w2',
    title: '제목 미상',
    title_en: null,
    year_created: 2023,
    style: null,
    tags: [],
    images: {},
  },
]

const params = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = BASE
})

beforeEach(() => {
  mockLanguage = 'ko'
  getArtist.mockReset().mockResolvedValue(artistRow)
  worksQuery.mockReset().mockResolvedValue({ data: works, error: null })
  loadRelated.mockReset().mockResolvedValue(null)
  // 기본은 로그인한 이용자 — 로그인하지 않은 방문자는 아래 '로그인 안내' 묶음에서 따로 본다
  getAccount.mockReset().mockResolvedValue({ id: 'account-1', artistIds: [] })
  redirect.mockReset()
})

async function renderPage(id = ARTIST) {
  render(await ArtistPage(params(id)))
}

describe('작가 상세', () => {
  it.each([
    ['日本', '書家一', '書家二', '書家一'],
    ['中國', '書家一', '書家二', '書家二'],
  ])('%s: 한국어 화면과 문서 제목에 원어 한자 이름', async (nationality, ja, zh, expected) => {
    getArtist.mockResolvedValue({
      ...artistRow,
      name: '가상 외국 작가',
      nationality,
      name_ja: ja,
      name_zh: zh,
    })
    await renderPage()
    expect(screen.getByRole('heading', { level: 1, name: expected })).toBeVisible()
    expect(document.querySelector('.ah__hanja')?.textContent).not.toBe(expected)
    expect((await generateMetadata(params(ARTIST))).title).toBe(`${expected} | 동양서예협회`)
  })
  // 회귀: snake_case 응답을 artist.profileImage 로 읽어 모든 작가가 빈 아이콘이었다
  it('profile_image 의 사진을 보여 준다', async () => {
    await renderPage()
    expect(screen.getByRole('img', { name: '김형석' })).toHaveAttribute('src', PHOTO)
  })

  it('그 작가의 공개 작품만 읽어 원래 비율·수상 표시와 함께 보여 준다', async () => {
    await renderPage()
    expect(worksQuery).toHaveBeenCalledWith('artworks', [
      ['artist_id', ARTIST],
      ['status', 'published'],
    ])
    const work = screen.getByRole('link', { name: /獨逍遙/ })
    expect(work).toHaveAttribute('href', '/artworks/w1')
    expect(within(work).getByRole('img', { name: '獨逍遙' })).toHaveAttribute(
      'src',
      `${BASE}/storage/v1/object/public/artwork-images/w1/main.webp`
    )
    expect(within(work).getByText('特選')).toBeInTheDocument()
  })

  it('이미지가 없는 작품은 다른 사진으로 채우지 않는다', async () => {
    await renderPage()
    const work = screen.getByRole('link', { name: /제목 미상/ })
    expect(within(work).queryByRole('img')).not.toBeInTheDocument()
  })

  // 회귀: 실제 등급 대신 'Member'·'Artist' 배지가 고정으로 찍혔다
  it('등급·직함을 겹치지 않게 한 줄로, 한자 이름을 題簽으로 쓴다', async () => {
    await renderPage()
    expect(screen.getByText('초대작가 · 심사위원')).toBeInTheDocument()
    expect(screen.queryByText('Member')).not.toBeInTheDocument()
    expect(screen.getAllByText('金炯石').length).toBeGreaterThan(0)
  })

  it('경력 줄은 연보로 나눠 보여 준다', async () => {
    getArtist.mockResolvedValue({
      ...artistRow,
      bio: '서예를 오래 익혔다.\n제10회(2013) 동양서예대전 특선\n제11회(2014) 동양서예대전 삼체상',
    })
    await renderPage()
    expect(screen.getByRole('heading', { name: '경력' })).toBeInTheDocument()
    expect(screen.getByText('서예를 오래 익혔다.')).toBeInTheDocument()
    expect(screen.getByText('2013')).toBeInTheDocument()
    expect(screen.getByText('제10회 동양서예대전 특선')).toBeInTheDocument()
  })

  it('작품·소개가 모두 없으면 빈 구역 대신 안내 한 줄', async () => {
    getArtist.mockResolvedValue({ ...artistRow, bio: null, profile_image: null })
    worksQuery.mockResolvedValue({ data: [], error: null })
    await renderPage()
    expect(screen.getByText('작가 소개와 작품을 준비하고 있습니다.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '작품' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '작가 소개' })).not.toBeInTheDocument()
  })

  it('작품을 못 읽어도 작가 소개는 보여 준다', async () => {
    worksQuery.mockResolvedValue({ data: null, error: { code: '42501' } })
    await renderPage()
    expect(screen.getByText('고려대학교 경영대학원 수료')).toBeInTheDocument()
    expect(screen.getByText('공개된 작품이 아직 없습니다.')).toBeInTheDocument()
  })

  it('없거나 비공개인 작가는 404', async () => {
    getArtist.mockResolvedValue(null)
    await expect(ArtistPage(params('hidden-artist'))).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it.each([
    ['한자·한글 둘 다 — 한자만', { art_name_hanja: '靑山', art_name_ko: '청산' }, '靑山'],
    ['한자만', { art_name_hanja: '靑山', art_name_ko: null }, '靑山'],
    ['순우리말 — 한글 그대로', { art_name_hanja: null, art_name_ko: '솔바람' }, '솔바람'],
  ])('아호를 이름 아래 보여 준다 — %s', async (_case, artName, label) => {
    getArtist.mockResolvedValue({ ...artistRow, ...artName })
    await renderPage()
    expect(screen.getByText('雅號')).toBeInTheDocument()
    expect(screen.getByText(label)).toBeInTheDocument()
    // 한자 아호에 한글 읽기를 덧붙이지 않는다
    expect(screen.queryByText(/·\s*청산/)).not.toBeInTheDocument()
  })

  it('아호가 없으면 아호 줄을 그리지 않는다', async () => {
    await renderPage()
    expect(screen.queryByText('雅號')).not.toBeInTheDocument()
  })

  it.each([
    [{ art_name_hanja: '靑山', art_name_ko: '청산' }, '靑山 김형석 | 동양서예협회'],
    [{ art_name_hanja: null, art_name_ko: '솔바람' }, '솔바람 김형석 | 동양서예협회'],
  ])('아호가 있으면 문서 제목에 호를 이름 앞에 둔다 %#', async (artName, title) => {
    getArtist.mockResolvedValue({ ...artistRow, ...artName })
    const meta = await generateMetadata(params(ARTIST))
    expect(meta.title).toBe(title)
  })

  it('slug 가 있으면 canonical 을 slug 주소로 둔다', async () => {
    const meta = await generateMetadata(params(ARTIST))
    expect(meta.alternates?.canonical).toBe('/artists/jeongam')
    expect(String(meta.title)).toContain('김형석')
  })
})

describe('창립자 성곡 임현기', () => {
  const founderRow = {
    ...artistRow,
    name: '임현기',
    name_zh: '林炫圻',
    slug: 'lim-hyun-ki',
    art_name_hanja: '惺谷',
    death_year: 2026,
    membership_type: '초대작가',
    title: null,
  }

  it('창립자 띠(작업실 사진·협회에서의 자리·홈페이지)와 직위를 보여 준다', async () => {
    getArtist.mockResolvedValue(founderRow)
    await renderPage()
    const band = screen.getByRole('region', { name: '협회를 세운 분' })
    expect(within(band).getByRole('img', { name: /성곡 임현기/ })).toHaveAttribute(
      'src',
      '/images/artists/lim-hyun-ki/studio.jpg'
    )
    expect(within(band).getByRole('link', { name: /성곡 홈페이지 보기/ })).toHaveAttribute(
      'href',
      'https://seonggok.com'
    )
    // DB 직위가 비어 있어도 히어로에 협회에서의 자리를 등급보다 앞에 둔다
    expect(document.querySelector('.ap-roles')?.textContent).toBe(
      '동양서예협회 창립자 · 명예이사장 · 초대작가'
    )
  })

  it('다른 작가에게는 창립자 띠가 없다 — slug 로만 가른다', async () => {
    getArtist.mockResolvedValue({ ...founderRow, slug: 'lim-hyun-ki-2' })
    await renderPage()
    expect(screen.queryByRole('region', { name: '협회를 세운 분' })).not.toBeInTheDocument()
    expect(document.querySelector('.ap-roles')?.textContent).toBe('초대작가')
  })
})

// 회귀: 고른 언어와 상관없이 '작가 목록'·'국적'·'작품' 같은 화면 글자가 한국어로 찍혔다
describe('작가 상세 화면 글자 번역', () => {
  const HANGUL = /[가-힣]/

  it.each([
    [
      'en',
      'Artists',
      'Nationality',
      'Korea',
      'Works',
      'About the artist',
      '2 works · newest first',
    ],
    ['ja', '作家一覧', '国籍', '韓国', '作品', '作家紹介', '2点 · 新しい順'],
    ['zh', '作家列表', '國籍', '韓國', '作品', '作家簡介', '2件 · 由新到舊'],
  ])('%s: 빵부스러기·사실 줄·구역 제목', async (lang, crumb, natLabel, nat, works, about, note) => {
    mockLanguage = lang as typeof mockLanguage
    await renderPage()
    expect(screen.getByRole('link', { name: crumb })).toHaveAttribute('href', '/artists')
    expect(screen.getByText(natLabel)).toBeInTheDocument()
    expect(screen.getByText(nat)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: works })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: about })).toBeInTheDocument()
    expect(screen.getByText(note)).toBeInTheDocument()
  })

  it.each(['en', 'ja', 'zh'] as const)(
    '%s: 작가가 쓴 소개·작품 제목 말고는 한글이 남지 않는다',
    async lang => {
      mockLanguage = lang
      getArtist.mockResolvedValue({ ...artistRow, bio: null, birth_year: 1950 })
      worksQuery.mockResolvedValue({ data: [works[0]], error: null })
      await renderPage()
      // 히어로·구역 글자 전체 — 이름(name_en 이 비어 한국어 이름)·행서(서체 값)는 DB 데이터라 뺀다
      const text = (document.querySelector('.ap')?.textContent ?? '')
        .replaceAll('김형석', '')
        .replace('행서', '')
      expect(text).not.toMatch(/ad[A-Z]/)
      expect(text).not.toMatch(HANGUL)
    }
  )

  it.each([
    ['en', 'Born 1950', 'Died 2026'],
    ['ja', '1950年生まれ', '2026年没'],
    ['zh', '1950年生', '2026年逝世'],
    ['ko', '1950년생', '2026년 별세'],
  ])('%s: 생몰 한 칸', async (lang, born, died) => {
    mockLanguage = lang as typeof mockLanguage
    getArtist.mockResolvedValue({ ...artistRow, birth_year: 1950 })
    const { unmount } = render(await ArtistPage(params(ARTIST)))
    expect(screen.getByText(born)).toBeInTheDocument()
    unmount()
    getArtist.mockResolvedValue({ ...artistRow, death_year: 2026 })
    await renderPage()
    expect(screen.getByText(died)).toBeInTheDocument()
  })

  // 회귀: 단위 앞 여백이 CSS 2px 뿐이라 영어가 '6works' 로 읽혔다(화면 읽기 프로그램도 한 낱말로)
  it.each([
    ['en', 'Published', '2 works'],
    ['ko', '공개 작품', '2점'],
    ['ja', '公開作品', '2点'],
  ])('%s: 숫자와 단위 띄어쓰기', async (lang, label, value) => {
    mockLanguage = lang as typeof mockLanguage
    await renderPage()
    const fact = [...document.querySelectorAll('.ah__fact')].find(
      el => el.querySelector('dt')?.textContent === label
    )
    expect(fact?.querySelector('dd')?.textContent).toBe(value)
  })

  it('en: 비어 있을 때 안내와 다른 작가 링크도 번역한다', async () => {
    mockLanguage = 'en'
    getArtist.mockResolvedValue({ ...artistRow, bio: null, profile_image: null })
    worksQuery.mockResolvedValue({ data: [], error: null })
    await renderPage()
    expect(
      screen.getByText("The artist's profile and works are being prepared.")
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See other artists' })).toHaveAttribute(
      'href',
      '/artists'
    )
  })

  it('ja·zh: 제목이 이미 한자라 곁 漢字를 겹쳐 달지 않는다', async () => {
    mockLanguage = 'ja'
    await renderPage()
    expect(document.querySelector('.ap-head__tc')).toBeNull()
  })

  it('네 언어 표가 같은 키를 갖는다', () => {
    const { artistDetailTranslations } = jest.requireActual('@/lib/i18n/translations/artist-detail')
    const keys = Object.keys(artistDetailTranslations.ko).sort()
    for (const lang of ['en', 'ja', 'zh']) {
      expect(Object.keys(artistDetailTranslations[lang]).sort()).toEqual(keys)
    }
    // 빈 값은 t() 가 키 이름으로 바꿔 화면에 새어 나온다
    for (const table of Object.values(artistDetailTranslations) as Record<string, string>[]) {
      for (const value of Object.values(table)) expect(value.trim()).not.toBe('')
    }
  })

  it('함께 보는 작가: 이 작가의 서체로 찾고, 있으면 작품 아래 줄로 건다', async () => {
    loadRelated.mockResolvedValue({
      key: 'related',
      labelKey: 'adRelatedTitle',
      href: null,
      items: [
        {
          artist: {
            id: 'other',
            name: '이웃작가',
            nameEn: null,
            nameJa: null,
            nameZh: null,
            bio: null,
            birthYear: null,
            deathYear: null,
            nationality: null,
            specialties: [],
            awards: [],
            profileImage: null,
            membershipType: '초대작가',
            artistType: null,
            title: null,
            slug: 'neighbor',
            artNameKo: null,
            artNameHanja: null,
          },
          cover: null,
        },
      ],
    })
    await renderPage()
    expect(loadRelated).toHaveBeenCalledWith(expect.objectContaining({ id: ARTIST }), ['행서'])
    const rail = screen.getByRole('region', { name: '함께 보는 작가' })
    expect(within(rail).getByRole('link', { name: /이웃작가/ })).toHaveAttribute(
      'href',
      '/artists/neighbor'
    )
  })

  it('함께 보는 작가가 없으면 줄을 걸지 않는다', async () => {
    await renderPage()
    expect(screen.queryByRole('region', { name: '함께 보는 작가' })).toBeNull()
  })
})

describe('대표 주소로 옮기기', () => {
  it('uuid 로 오면 대표 slug 주소로 307 한다', async () => {
    await renderPage(ARTIST)
    expect(redirect).toHaveBeenCalledWith('/artists/jeongam')
  })

  it('옛 주소로 와도 대표 slug 주소로 옮긴다', async () => {
    await renderPage('old-slug')
    expect(redirect).toHaveBeenCalledWith('/artists/jeongam')
  })

  it('이미 대표 주소면 옮기지 않는다 (대소문자 무시)', async () => {
    await renderPage('JeongAm')
    expect(redirect).not.toHaveBeenCalled()
  })

  it('slug 가 없는 작가는 uuid 주소 그대로 둔다', async () => {
    getArtist.mockResolvedValue({ ...artistRow, slug: null })
    await renderPage(ARTIST)
    expect(redirect).not.toHaveBeenCalled()
  })
})

describe('로그인 안내 — 로그인하지 않은 방문자', () => {
  const careerBio =
    '서예를 오래 익혔다.\n제10회(2013) 동양서예대전 특선\n제11회(2014) 동양서예대전 삼체상'

  beforeEach(() => {
    getAccount.mockResolvedValue(null)
    getArtist.mockResolvedValue({ ...artistRow, bio: careerBio, awards: ['대상'] })
  })

  it('이름·아호·등급·소개 첫 문단은 보이고, 사진·경력·작품은 HTML 에도 없다', async () => {
    const { container } = render(await ArtistPage(params('jeongam')))
    expect(screen.getAllByText('金炯石').length).toBeGreaterThan(0)
    expect(screen.getByText('초대작가 · 심사위원')).toBeInTheDocument()
    expect(screen.getByText('서예를 오래 익혔다.')).toBeInTheDocument()
    const html = container.innerHTML
    expect(html).not.toContain(PHOTO)
    expect(html).not.toContain('동양서예대전 특선')
    expect(html).not.toContain('대상')
    expect(html).not.toContain('獨逍遙')
    expect(html).not.toContain('artwork-images')
  })

  it('가린 항목의 개수와 돌아올 주소를 단 로그인·가입 링크를 보여 준다', async () => {
    render(await ArtistPage(params('jeongam')))
    expect(
      screen.getByRole('heading', { name: '로그인하고 작가의 전체 프로필을 보세요' })
    ).toBeInTheDocument()
    expect(screen.getByText('작가 사진 · 경력 3건 · 작품 2점')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '로그인' })).toHaveAttribute(
      'href',
      '/sign-in?next=%2Fartists%2Fjeongam'
    )
    expect(screen.getByRole('link', { name: '회원가입' })).toHaveAttribute(
      'href',
      '/sign-up?next=%2Fartists%2Fjeongam'
    )
    // 비어 있다는 안내로 오해하지 않게 — 작품이 가려졌을 뿐이다
    expect(screen.queryByText('공개된 작품이 아직 없습니다.')).not.toBeInTheDocument()
  })

  it('slug 가 없으면 uuid 주소로 돌아온다', async () => {
    getArtist.mockResolvedValue({ ...artistRow, slug: null })
    render(await ArtistPage(params(ARTIST)))
    expect(screen.getByRole('link', { name: '로그인' })).toHaveAttribute(
      'href',
      `/sign-in?next=%2Fartists%2F${ARTIST}`
    )
  })

  it('가릴 것이 없으면 로그인 안내를 띄우지 않는다', async () => {
    getArtist.mockResolvedValue({ ...artistRow, bio: '서예를 오래 익혔다.', profile_image: null })
    worksQuery.mockResolvedValue({ data: [], error: null })
    render(await ArtistPage(params('jeongam')))
    expect(screen.queryByRole('link', { name: '로그인' })).not.toBeInTheDocument()
  })

  it('계정을 못 읽으면 로그인하지 않은 것으로 본다', async () => {
    getAccount.mockRejectedValue(new Error('auth down'))
    const { container } = render(await ArtistPage(params('jeongam')))
    expect(container.innerHTML).not.toContain(PHOTO)
    expect(screen.getByRole('link', { name: '로그인' })).toBeInTheDocument()
  })

  it('로그인한 이용자에게는 안내 없이 전체를 보여 준다', async () => {
    getAccount.mockResolvedValue({ id: 'account-1', artistIds: [] })
    render(await ArtistPage(params('jeongam')))
    expect(screen.getByRole('img', { name: '김형석' })).toHaveAttribute('src', PHOTO)
    expect(screen.getByText('제10회 동양서예대전 특선')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '로그인' })).not.toBeInTheDocument()
  })

  it('창립자 띠의 작업실 사진도 보내지 않고, 사진을 로그인 항목으로 센다', async () => {
    getArtist.mockResolvedValue({
      ...artistRow,
      slug: 'lim-hyun-ki',
      bio: '서예를 오래 익혔다.',
      profile_image: null,
      title: null,
    })
    worksQuery.mockResolvedValue({ data: [], error: null })
    const { container } = render(await ArtistPage(params('lim-hyun-ki')))
    expect(screen.getByRole('region', { name: '협회를 세운 분' })).toBeInTheDocument()
    expect(container.innerHTML).not.toContain('/images/artists/lim-hyun-ki/studio.jpg')
    // 사진 열이 비지 않게 글을 한 열로
    expect(container.querySelector('.ap-founder__layout--text')).not.toBeNull()
    expect(screen.getByText('작가 사진')).toBeInTheDocument()
  })

  it('소개 없이 경력 한 줄만 있으면 그 줄을 소개·검색 설명에 쓰지 않고 소개 전문으로 가린다', async () => {
    const lone = '• 제10회(2013) 동양서예대전 특선'
    getArtist.mockResolvedValue({ ...artistRow, bio: lone, profile_image: null, awards: [] })
    worksQuery.mockResolvedValue({ data: [], error: null })
    const { container } = render(await ArtistPage(params('jeongam')))
    expect(container.innerHTML).not.toContain('동양서예대전 특선')
    expect(screen.getByText('소개 전문')).toBeInTheDocument()
    const meta = await generateMetadata(params('jeongam'))
    expect(meta.description).not.toContain('동양서예대전')
  })

  it('사진·경력·작품이 없어도 소개 뒷문단이 가려지면 로그인 안내를 띄운다', async () => {
    getArtist.mockResolvedValue({
      ...artistRow,
      bio: '첫 소개 문단.\n\n둘째 소개 문단.',
      profile_image: null,
      awards: [],
    })
    worksQuery.mockResolvedValue({ data: [], error: null })
    const { container } = render(await ArtistPage(params('jeongam')))
    expect(screen.getByText('첫 소개 문단.')).toBeInTheDocument()
    expect(container.innerHTML).not.toContain('둘째 소개 문단.')
    expect(screen.getByText('소개 전문')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '로그인' })).toBeInTheDocument()
  })

  it('검색 설명에는 경력 줄 없이 소개 첫 문단만, 공유 이미지에 작가 사진을 쓰지 않는다', async () => {
    const meta = await generateMetadata(params('jeongam'))
    expect(meta.description).toBe('서예를 오래 익혔다.')
    expect(meta.openGraph).toBeUndefined()
    expect(meta.alternates?.canonical).toBe('/artists/jeongam')
  })
})
