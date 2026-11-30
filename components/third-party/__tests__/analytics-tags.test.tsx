/**
 * GA4·Meta 픽셀 태그는 환경 변수에 ID 가 있을 때만 싣고, ID 는 형식이 맞을 때만 인라인 스크립트에 넣는다.
 * 스크립트 오리진은 프로덕션 CSP 에 있어야 한다 — 없으면 태그가 조용히 막혀 수집이 0 이 된다.
 */
import { render } from '@testing-library/react'
import {
  AnalyticsTags,
  analyticsIds,
  GA_SCRIPT_ORIGIN,
  gaInitScript,
  META_PIXEL_SCRIPT,
  metaPixelInitScript,
} from '../analytics-tags'

jest.mock('next/navigation', () => ({ usePathname: () => '/' }))
jest.mock('next/script', () => ({
  __esModule: true,
  default: ({ id, src, children }: { id: string; src?: string; children?: string }) => (
    <script data-testid={id} data-src={src}>
      {children}
    </script>
  ),
}))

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

describe('analytics tags', () => {
  it('loads nothing when no ID is set', () => {
    const { container } = render(<AnalyticsTags env={{}} />)
    expect(container.querySelectorAll('script')).toHaveLength(0)
  })

  it('loads GA4 and the Meta pixel with their IDs', () => {
    const { getByTestId } = render(
      <AnalyticsTags
        env={{ NEXT_PUBLIC_GA_ID: 'G-TEST1234', NEXT_PUBLIC_META_PIXEL_ID: '1234567890' }}
      />
    )
    expect(getByTestId('ga-loader').dataset.src).toBe(`${GA_SCRIPT_ORIGIN}/gtag/js?id=G-TEST1234`)
    expect(getByTestId('ga-init').textContent).toContain("gtag('config', 'G-TEST1234')")
    expect(getByTestId('meta-pixel').textContent).toContain("fbq('init', '1234567890')")
    expect(getByTestId('meta-pixel').textContent).toContain("fbq('track', 'PageView')")
  })

  it('ignores IDs that do not match the expected format', () => {
    expect(
      analyticsIds({ NEXT_PUBLIC_GA_ID: "G-X');alert(1);//", NEXT_PUBLIC_META_PIXEL_ID: '12ab' })
    ).toEqual({ gaId: null, metaPixelId: null })
    expect(
      analyticsIds({ NEXT_PUBLIC_GA_ID: ' G-ABCD1234 ', NEXT_PUBLIC_META_PIXEL_ID: '42424242' })
    ).toEqual({
      gaId: 'G-ABCD1234',
      metaPixelId: '42424242',
    })
  })

  it('builds the init snippets around the given ID only', () => {
    expect(gaInitScript('G-ABCD1234')).toContain("'G-ABCD1234'")
    expect(metaPixelInitScript('42424242')).toContain(META_PIXEL_SCRIPT)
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
})
