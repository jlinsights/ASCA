/**
 * @jest-environment node
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const root = path.join(__dirname, '..', '..')
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')

// 번체 한자 Noto Serif TC 조각은 자주 쓰는 순서로 나뉘어, 협회명·슬로건 몇 글자를 그리려고 홈에서만 조각 15개
// (600·700 합 615KB)를 받았다(2026-12-02 모바일 Lighthouse). 사이트가 늘 쓰는 글자만 담은 작은 파일을
// 조각 뒤에 선언해 그 글자들은 이 파일에서 받는다 — 같은 범위가 겹치면 나중에 선언한 @font-face 가 먼저다.
// 목록 밖 글자는 지금처럼 조각에서 받는다.
describe('Noto Serif TC 브랜드 서브셋', () => {
  const chars: Record<'600' | '700', string> = JSON.parse(read('scripts/fonts/tc-brand-chars.json'))
  const css = read('app/fonts/noto-serif-tc-brand.css')
  const faces = css.split('@font-face').slice(1)

  it('루트 레이아웃이 조각 CSS 다음에 서브셋 CSS 를 불러온다', () => {
    const layout = read('app/layout.tsx')
    const slices = layout.indexOf("import './fonts/noto-serif-tc.css'")
    const brand = layout.indexOf("import './fonts/noto-serif-tc-brand.css'")
    expect(slices).toBeGreaterThan(-1)
    expect(brand).toBeGreaterThan(slices)
  })

  it.each(['600', '700'] as const)('굵기 %s 는 목록의 글자만 정확히 덮는다', weight => {
    const face = faces.find(f => f.includes(`font-weight: ${weight};`))
    expect(face).toBeDefined()
    expect(face).toMatch(/font-family: 'Noto Serif TC';/)
    expect(face).toMatch(/font-display: swap;/)
    const range = face!.match(/unicode-range:\s*([^;]+);/)![1]
    const covered = range
      .split(',')
      .map(part => String.fromCodePoint(parseInt(part.trim().replace(/^U\+/i, ''), 16)))
      .sort()
      .join('')
    expect(covered).toBe([...chars[weight]].sort().join(''))
  })

  it.each(['600', '700'] as const)('굵기 %s 파일이 있고 작다', weight => {
    const face = faces.find(f => f.includes(`font-weight: ${weight};`))!
    const url = face.match(/url\('([^']+)'\)/)![1]
    const file = path.join(root, 'public', url)
    expect(existsSync(file)).toBe(true)
    expect(statSync(file).size).toBeLessThan(120_000)
  })
})
