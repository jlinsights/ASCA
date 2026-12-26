import { render, screen } from '@testing-library/react'
import CulturalExchangePage from '../page'

jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))
jest.mock('@/components/layout/page-hero', () => ({
  PageHero: ({ title }: { title: string }) => <h1>{title}</h1>,
}))

describe('문화교류 페이지', () => {
  it('지난 교류 기록으로 안내한다', () => {
    render(<CulturalExchangePage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('문화교류')
    expect(screen.getByRole('link', { name: '연혁' })).toHaveAttribute('href', '/history')
    expect(screen.getByRole('link', { name: '지난 전시' })).toHaveAttribute(
      'href',
      '/exhibitions/past'
    )
    expect(screen.getByRole('link', { name: '유관단체' })).toHaveAttribute('href', '/partners')
  })

  it('내린 대만 기행 안내를 싣지 않는다', () => {
    const { container } = render(<CulturalExchangePage />)
    expect(container).not.toHaveTextContent('대만')
    expect(container.querySelector('iframe')).toBeNull()
  })
})
