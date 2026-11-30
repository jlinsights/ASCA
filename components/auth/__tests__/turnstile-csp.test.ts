/**
 * Turnstile 스크립트는 challenges.cloudflare.com 에서 오고 위젯은 같은 오리진의 iframe 이다.
 * 프로덕션 CSP 의 script-src·frame-src 에 없으면 위젯이 그려지지 않아 CAPTCHA 를 켠 뒤 가입·로그인이 막힌다.
 */
import { TURNSTILE_SCRIPT } from '../turnstile'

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

describe('Turnstile CSP', () => {
  const origin = new URL(TURNSTILE_SCRIPT).origin

  it('allows the Turnstile script', async () => {
    expect(await productionDirective('script-src')).toContain(origin)
  })

  it('allows the Turnstile frame', async () => {
    expect(await productionDirective('frame-src')).toContain(origin)
  })
})
