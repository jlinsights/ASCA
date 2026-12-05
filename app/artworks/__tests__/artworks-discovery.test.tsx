import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ArtworksClient } from '../artworks-client'
import type { ImageProps } from 'next/image'

jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ fill, priority: _priority, unoptimized: _unoptimized, ...props }: ImageProps) => {
    const React = jest.requireActual<typeof import('react')>('react')
    return React.createElement('img', { ...props, 'data-fill': String(fill) })
  },
}))

jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))
jest.mock('@/components/ui/toaster', () => ({ Toaster: () => null }))
jest.mock('@/contexts/language-context', () => {
  // 실제 번역 표로 찾는다 — 둘러보기 문구는 언어별 표(discovery*)에 있다
  const { translations } = jest.requireActual('@/lib/i18n/translations')
  return {
    useLanguage: () => ({ language: 'ko', t: (key: string) => translations.ko[key] || key }),
  }
})

const fetchMock = jest.fn()
const originalFetch = global.fetch
const artworks = [
  {
    id: '1',
    title: '산수',
    artist: { name: '김작가' },
    description: '산과 물',
    materials: ['먹'],
    category: 'painting',
    style: 'traditional',
    availability: 'available',
    orientation: 'landscape',
    year: 2025,
    image_url: '/images/programs/calligraphy-scene-1.jpg',
  },
  {
    id: '2',
    title: '묵향',
    artist: { name: '박작가' },
    description: '붓과 먹',
    materials: ['종이'],
    category: 'calligraphy',
    style: 'modern',
    availability: 'sold',
    orientation: 'portrait',
    year: 2024,
    image_url: '/images/programs/calligraphy-scene-2.jpg',
  },
]

beforeEach(() => {
  fetchMock.mockReset()
  global.fetch = fetchMock
})
afterAll(() => {
  global.fetch = originalFetch
})

describe('Artworks discovery states', () => {
  // 히어로는 화면 너비 12~33vw 로만 보이는데 2400px 원본 5장(약 733KB)을 먼저 받았다 — /artworks 2026-12-05
  it('히어로는 썸네일이 있으면 썸네일을, 없으면 원본을 쓴다', async () => {
    const withThumb = [{ ...artworks[0], thumb_url: '/thumbs/1.webp' }, artworks[1]]
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ artworks: withThumb }) })
    render(<ArtworksClient />)
    expect(await screen.findByRole('img', { name: '산수 — 김작가' })).toHaveAttribute(
      'src',
      '/thumbs/1.webp'
    )
    expect(screen.getByRole('img', { name: '묵향 — 박작가' })).toHaveAttribute(
      'src',
      '/images/programs/calligraphy-scene-2.jpg'
    )
  })

  it('검색·구매 가능 조건과 개별 해제 후 결과 수 및 상세 링크가 일치한다', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ artworks }) })
    const user = userEvent.setup()
    render(<ArtworksClient />)
    await screen.findByRole('link', { name: '작품 보기: 산수' })
    expect(screen.getByRole('img', { name: '산수' })).toHaveAttribute('data-fill', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('작품 2점')
    await user.click(screen.getByRole('checkbox', { name: '구매 가능한 작품만' }))
    expect(screen.getByRole('status')).toHaveTextContent('작품 1점')
    expect(screen.queryByRole('link', { name: '작품 보기: 묵향' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '조건 해제: 구매 가능한 작품만' }))
    expect(screen.getByRole('status')).toHaveTextContent('작품 2점')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '  산수  ' } })
    expect(screen.getByRole('link', { name: '작품 보기: 산수' })).toHaveAttribute(
      'href',
      '/artworks/1'
    )
    expect(screen.getByRole('status')).toHaveTextContent('작품 1점')
  })

  it('조회 실패 후 재시도는 검색어를 유지하고 빈 결과는 초기화로 복구한다', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ artworks }) })
    const user = userEvent.setup()
    render(<ArtworksClient />)
    await screen.findByRole('alert')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '없는작품' } })
    await user.click(screen.getByRole('button', { name: '다시 시도' }))
    expect(await screen.findByText('조건에 맞는 결과가 없습니다')).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('없는작품')
    await user.click(screen.getAllByRole('button', { name: '전체 초기화' }).at(-1)!)
    expect(screen.getByRole('link', { name: '작품 보기: 산수' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('500점이어도 24점씩 그리고, 더 보기·조건 변경에 맞춰 보이는 수가 바뀐다', async () => {
    const many = Array.from({ length: 500 }, (_, index) => ({
      ...artworks[index % 2],
      id: String(index + 1),
      title: `작품${index + 1}`,
    }))
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ artworks: many }) })
    const user = userEvent.setup()
    render(<ArtworksClient />)
    await screen.findByRole('link', { name: '작품 보기: 작품1' })

    const cards = () => screen.getAllByRole('link', { name: /^작품 보기: / })
    expect(cards()).toHaveLength(24)
    expect(screen.getByText('500점 중 24점을 보고 있습니다')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('작품 500점')

    await user.click(screen.getByRole('button', { name: '작품 더 보기' }))
    expect(cards()).toHaveLength(48)
    expect(screen.getByText('500점 중 48점을 보고 있습니다')).toBeInTheDocument()
    // 키보드 초점은 새로 나온 첫 작품으로
    expect(screen.getByRole('link', { name: '작품 보기: 작품25' })).toHaveFocus()

    // 조건이 바뀌면 처음 24점으로 — 구매 가능 250점 중 24점
    await user.click(screen.getByRole('checkbox', { name: '구매 가능한 작품만' }))
    expect(cards()).toHaveLength(24)
    expect(screen.getByText('250점 중 24점을 보고 있습니다')).toBeInTheDocument()

    // 조건을 되돌려도 예전 48점이 되살아나지 않는다 (Codex #214)
    await user.click(screen.getByRole('checkbox', { name: '구매 가능한 작품만' }))
    expect(cards()).toHaveLength(24)
    expect(screen.getByText('500점 중 24점을 보고 있습니다')).toBeInTheDocument()
  })

  it('남은 작품이 없으면 더 보기를 감춘다', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ artworks }) })
    render(<ArtworksClient />)
    await screen.findByRole('link', { name: '작품 보기: 산수' })
    expect(screen.getByText('2점 중 2점을 보고 있습니다')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '작품 더 보기' })).toBeNull()
  })
})
