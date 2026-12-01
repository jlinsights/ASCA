/**
 * GA4·Meta 픽셀은 ID 가 있고 형식이 맞을 때만, 그리고 이 브라우저가 수집을 거부하지 않았을 때만 싣는다.
 * 링크 이동마다 픽셀 PageView 를 한 번 보내고(첫 페이지는 초기화가 보냄), 스크립트가 받아지기 전 이동도
 * 대기열에 남는다. 스크립트 오리진은 프로덕션 CSP 에 있어야 한다 — 없으면 태그가 조용히 막힌다.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { usePathname } from 'next/navigation'
import { AnalyticsTags, analyticsIds } from '../analytics-tags'
import {
  ANALYTICS_OPT_OUT_KEY,
  AnalyticsClient,
  GA_SCRIPT_ORIGIN,
  META_PIXEL_SCRIPT,
} from '../analytics-client'
import { AnalyticsOptOut } from '../analytics-opt-out'

jest.mock('next/navigation', () => ({ usePathname: jest.fn(() => '/') }))

const nextConfig = require('../../../next.config.js')

async function productionDirective(name: string): Promise<string[]> {
  const env = process.env as Record<string, string | undefined>
  const original = env.NODE_ENV
  env.NODE_ENV = 'production'
  let groups: { headers: { key: string; value: string }[] }[]
  try {
    groups = await nextConfig.headers()
  } finally {
    env.NODE_ENV = original
  }
  const value = groups.flatMap(g => g.headers).find(h => h.key === 'Content-Security-Policy')?.value
  if (!value) throw new Error('Content-Security-Policy 헤더가 없다')
  const directive = value
    .split(';')
    .map(d => d.trim().split(/\s+/))
    .find(([directiveName]) => directiveName === name)
  return directive ? directive.slice(1) : []
}

const tagSources = () => [...document.head.querySelectorAll('script')].map(s => s.src)
const pixelCalls = () => (window.fbq?.queue ?? []).map(args => [...(args as ArrayLike<unknown>)])

beforeEach(() => {
  jest.mocked(usePathname).mockReturnValue('/')
})

afterEach(() => {
  document.head.querySelectorAll('script').forEach(s => s.remove())
  delete window.fbq
  delete window._fbq
  delete window.gtag
  delete window.dataLayer
  window.localStorage.clear()
  delete (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl
})

describe('analytics IDs', () => {
  it('renders nothing without a valid ID', () => {
    const { container } = render(<AnalyticsTags env={{}} />)
    expect(container).toBeEmptyDOMElement()
    expect(tagSources()).toHaveLength(0)
  })

  it('ignores IDs that do not match the expected format', () => {
    expect(
      analyticsIds({ NEXT_PUBLIC_GA_ID: "G-X');alert(1);//", NEXT_PUBLIC_META_PIXEL_ID: '12ab' })
    ).toEqual({ gaId: null, metaPixelId: null })
    expect(
      analyticsIds({ NEXT_PUBLIC_GA_ID: ' G-ABCD1234 ', NEXT_PUBLIC_META_PIXEL_ID: '42424242' })
    ).toEqual({ gaId: 'G-ABCD1234', metaPixelId: '42424242' })
  })
})

describe('analytics client', () => {
  it('starts GA4 and the Meta pixel with their IDs', () => {
    render(
      <AnalyticsTags
        env={{ NEXT_PUBLIC_GA_ID: 'G-TEST1234', NEXT_PUBLIC_META_PIXEL_ID: '1234567890' }}
      />
    )
    expect(tagSources()).toEqual(
      expect.arrayContaining([`${GA_SCRIPT_ORIGIN}/gtag/js?id=G-TEST1234`, META_PIXEL_SCRIPT])
    )
    expect(window.dataLayer!.map(a => [...(a as ArrayLike<unknown>)])).toContainEqual([
      'config',
      'G-TEST1234',
    ])
    expect(pixelCalls()).toEqual([
      ['init', '1234567890'],
      ['track', 'PageView'],
    ])
    expect(window.fbq!.disablePushState).toBe(true)
  })

  it('queues one PageView per navigation, even before the pixel script loads', () => {
    const { rerender } = render(<AnalyticsClient gaId={null} metaPixelId='42424242' />)
    jest.mocked(usePathname).mockReturnValue('/exhibitions')
    rerender(<AnalyticsClient gaId={null} metaPixelId='42424242' />)
    rerender(<AnalyticsClient gaId={null} metaPixelId='42424242' />)
    jest.mocked(usePathname).mockReturnValue('/contests')
    rerender(<AnalyticsClient gaId={null} metaPixelId='42424242' />)
    expect(pixelCalls().filter(([, event]) => event === 'PageView')).toHaveLength(3)
  })

  it('stops an already open tab when another tab opts out', () => {
    const { rerender } = render(<AnalyticsClient gaId='G-TEST1234' metaPixelId='42424242' />)
    window.localStorage.setItem(ANALYTICS_OPT_OUT_KEY, '1')
    window.dispatchEvent(new StorageEvent('storage', { key: ANALYTICS_OPT_OUT_KEY, newValue: '1' }))
    jest.mocked(usePathname).mockReturnValue('/exhibitions')
    rerender(<AnalyticsClient gaId='G-TEST1234' metaPixelId='42424242' />)
    // 대기열의 init·첫 PageView 는 버리고, 이후 전송은 동의 철회로 막는다
    expect(pixelCalls()).toEqual([['consent', 'revoke']])
    expect((window as unknown as Record<string, unknown>)['ga-disable-G-TEST1234']).toBe(true)
    delete (window as unknown as Record<string, unknown>)['ga-disable-G-TEST1234']
  })

  it('loads nothing when this browser opted out or sends Global Privacy Control', () => {
    window.localStorage.setItem(ANALYTICS_OPT_OUT_KEY, '1')
    render(<AnalyticsClient gaId='G-TEST1234' metaPixelId='42424242' />)
    expect(tagSources()).toHaveLength(0)
    expect(window.fbq).toBeUndefined()

    window.localStorage.clear()
    ;(navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl = true
    render(<AnalyticsClient gaId='G-TEST1234' metaPixelId='42424242' />)
    expect(tagSources()).toHaveLength(0)
    expect(window.gtag).toBeUndefined()
  })
})

describe('analytics opt-out control', () => {
  it('stores the choice in this browser and reloads', async () => {
    const reload = jest.fn()
    render(<AnalyticsOptOut reload={reload} />)
    expect(await screen.findByRole('status')).toHaveTextContent('허용함')
    fireEvent.click(screen.getByRole('button', { name: '행태정보 수집 거부' }))
    expect(window.localStorage.getItem(ANALYTICS_OPT_OUT_KEY)).toBe('1')
    expect(reload).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status')).toHaveTextContent('거부함')

    fireEvent.click(screen.getByRole('button', { name: '행태정보 수집 다시 허용' }))
    expect(window.localStorage.getItem(ANALYTICS_OPT_OUT_KEY)).toBeNull()
  })

  it('tells the visitor when the choice cannot be stored', async () => {
    const reload = jest.fn()
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    try {
      render(<AnalyticsOptOut reload={reload} />)
      fireEvent.click(await screen.findByRole('button', { name: '행태정보 수집 거부' }))
      expect(screen.getByRole('alert')).toHaveTextContent('Global Privacy Control')
      expect(screen.getByRole('status')).toHaveTextContent('허용함')
      expect(reload).not.toHaveBeenCalled()
    } finally {
      setItem.mockRestore()
    }
  })
})

it('allows the tag scripts and their beacons in the production CSP', async () => {
  const scripts = await productionDirective('script-src')
  expect(scripts).toContain(GA_SCRIPT_ORIGIN)
  expect(scripts).toContain(new URL(META_PIXEL_SCRIPT).origin)
  const connect = await productionDirective('connect-src')
  expect(connect).toContain('https://*.google-analytics.com')
  expect(connect).toContain('https://www.facebook.com')
  expect(await productionDirective('img-src')).toContain('https://www.facebook.com')
})
