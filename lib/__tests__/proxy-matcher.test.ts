/** @jest-environment node */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// proxy.ts 는 서버 모듈을 끌어오므로 matcher 문자열만 읽어 Next 와 같은 방식(정규식)으로 맞춰 본다
const source = readFileSync(join(process.cwd(), 'proxy.ts'), 'utf8')
const literal = source.match(/'\/\(\(\?!_next[^']*'/)![0]
// 소스의 '\\.' 를 정규식 '\.' 로
const pattern = new RegExp(`^${literal.slice(1, -1).replace(/\\\\/g, '\\')}$`)

describe('proxy matcher', () => {
  it.each([
    '/logo/asca-hanja-white.avif',
    '/sponsor/footer-kta.avif',
    '/images/a.webp',
    '/robots.txt',
    '/sitemap.xml',
    '/docs/guide.pdf',
  ])('정적 파일 %s 은 미들웨어를 거치지 않는다', path => {
    expect(pattern.test(path)).toBe(false)
  })

  it.each(['/', '/artists/jeongam', '/en/contests', '/profile/edit', '/regulations/branches'])(
    '페이지 %s 는 미들웨어를 거친다',
    path => {
      expect(pattern.test(path)).toBe(true)
    }
  )
})
