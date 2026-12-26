import { render, screen, within } from '@testing-library/react'
import { LanguageProvider } from '@/contexts/language-context'
import { setTestLanguage } from '@/lib/i18n/testing'
import { HomeJournal } from '../home-journal'

const posts = [
  {
    id: 'a',
    title: '첫 글',
    date: '2026.12.02',
    isoDate: '2026-12-01T15:00:00.000Z',
    href: '/blog/a',
  },
  {
    id: 'b',
    title: '둘째 글',
    date: '2025.12.14',
    isoDate: '2025-12-13T15:00:00.000Z',
    href: '/blog/b',
  },
]

describe('HomeJournal — 글자만 있는 목록', () => {
  it('구분·제목·날짜만 두고 그림을 싣지 않는다', async () => {
    setTestLanguage('ko')
    render(
      <LanguageProvider>
        <HomeJournal posts={posts} />
      </LanguageProvider>
    )
    expect(await screen.findAllByRole('listitem')).toHaveLength(2)
    const row = screen.getAllByRole('listitem')[0]!
    expect(row).toHaveTextContent('칼럼')
    expect(row).toHaveTextContent('2026.12.02')
    expect(within(row).getByRole('link', { name: '첫 글' })).toHaveAttribute('href', '/blog/a')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
