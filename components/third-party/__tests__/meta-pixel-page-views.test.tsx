/**
 * Next.js 링크 이동마다 Meta PageView 를 한 번 보내고, 첫 페이지는 초기화 스크립트가 보냈으므로 다시 보내지 않는다.
 */
import { render } from '@testing-library/react'
import { usePathname } from 'next/navigation'
import { MetaPixelPageViews } from '../meta-pixel-page-views'
import { metaPixelInitScript } from '../analytics-tags'

jest.mock('next/navigation', () => ({ usePathname: jest.fn() }))

const fbq = jest.fn()

beforeEach(() => {
  fbq.mockReset()
  window.fbq = fbq
})

afterEach(() => {
  delete window.fbq
})

it('sends one PageView per client navigation and none for the first page', () => {
  jest.mocked(usePathname).mockReturnValue('/')
  const { rerender } = render(<MetaPixelPageViews />)
  expect(fbq).not.toHaveBeenCalled()

  jest.mocked(usePathname).mockReturnValue('/exhibitions')
  rerender(<MetaPixelPageViews />)
  expect(fbq).toHaveBeenCalledTimes(1)
  expect(fbq).toHaveBeenLastCalledWith('track', 'PageView')

  rerender(<MetaPixelPageViews />)
  expect(fbq).toHaveBeenCalledTimes(1)

  jest.mocked(usePathname).mockReturnValue('/contests')
  rerender(<MetaPixelPageViews />)
  expect(fbq).toHaveBeenCalledTimes(2)
})

it('turns off the pixel history auto-tracking so a navigation is not counted twice', () => {
  const snippet = metaPixelInitScript('42424242')
  expect(snippet.indexOf('fbq.disablePushState = true')).toBeGreaterThan(-1)
  expect(snippet.indexOf('fbq.disablePushState = true')).toBeLessThan(snippet.indexOf("fbq('init'"))
})
