/**
 * 글꼴은 모두 같은 출처에서 싣는다(app/fonts/*.css). Pretendard 를 jsdelivr 에서 받던 시절의 CSP 허용
 * (style-src·font-src 의 cdn.jsdelivr.net)은 쓰는 곳이 없어 닫는다. Google Fonts 허용은
 * Webflow 미리보기(app/webflow/layout.tsx 의 webfont.js → Poppins)가 아직 쓴다.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'

const nextConfig = require('../../next.config.js')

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

describe('글꼴 CSP', () => {
  it('style-src·font-src 가 jsdelivr 를 열지 않는다', async () => {
    expect(await productionDirective('style-src')).not.toContain('https://cdn.jsdelivr.net')
    expect(await productionDirective('font-src')).not.toContain('https://cdn.jsdelivr.net')
  })

  it('Webflow 미리보기가 쓰는 Google Fonts 는 열려 있다', async () => {
    const layout = readFileSync(path.join(__dirname, '..', 'webflow', 'layout.tsx'), 'utf8')
    expect(layout).toMatch(/ajax\.googleapis\.com\/ajax\/libs\/webfont/)
    expect(await productionDirective('script-src')).toContain('https://ajax.googleapis.com')
    expect(await productionDirective('style-src')).toContain('https://fonts.googleapis.com')
    expect(await productionDirective('font-src')).toContain('https://fonts.gstatic.com')
  })
})
