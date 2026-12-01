/**
 * @jest-environment node
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.join(__dirname, '..', '..')
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')

// 한글 글꼴을 한 파일(굵기마다 0.5~1MB)로 실으면 화면에 한 글자만 있어도 통째로 받는다.
// 2026-12-01 Lighthouse 에서 LCP 가 5초를 넘긴 주원인이었다 — 글자 범위별 조각만 싣는다.
describe('한글 글꼴 조각', () => {
  const css = read('app/fonts/korean-slices.css')
  const faces = css.split('@font-face').slice(1)

  it('통파일(korean 서브셋)을 어디서도 싣지 않는다', () => {
    expect(read('app/globals.css')).not.toMatch(/-korean-\d+-normal\.woff2/)
    expect(css).not.toMatch(/-korean-\d+-normal\.woff2/)
  })

  it.each([
    ['Noto Sans KR', 400],
    ['Noto Sans KR', 700],
    ['Noto Serif KR', 400],
    ['Noto Serif KR', 700],
  ])('%s %i 은 unicode-range 조각으로 나뉜다', (family, weight) => {
    const matching = faces.filter(
      face => face.includes(`'${family}'`) && face.includes(`font-weight: ${weight};`)
    )
    expect(matching.length).toBeGreaterThan(80)
    for (const face of matching) {
      expect(face).toMatch(/unicode-range:/)
      expect(face).toMatch(/font-display: swap;/)
    }
  })

  // 조각 원본(Google Fonts 분할)은 라틴·일본어 가나·한자까지 덮는다. 그대로 두면 영어 글자에 한글 조각을
  // 받고, 일본어 가나·한자가 한국어 자형으로 바뀐다 — 예전 통파일과 같은 한국어 범위로 자른다
  const KOREAN_RANGES: Array<[number, number]> = [
    [0x1100, 0x11ff],
    [0x3000, 0x303f],
    [0x3130, 0x318f],
    [0x3200, 0x32ff],
    [0xa960, 0xa97f],
    [0xac00, 0xd7af],
    [0xd7b0, 0xd7ff],
    [0xf900, 0xfaff],
    [0xfe10, 0xfe1f],
    [0xfe30, 0xfe4f],
    [0xff00, 0xffef],
  ]
  const ranges = (face: string) =>
    (face.match(/unicode-range:([^;]+);/)?.[1] ?? '')
      .split(',')
      .map(part => part.trim().replace(/^U\+/i, ''))
      .filter(Boolean)
      .map(part => {
        const [from, to = from] = part.split('-')
        return [parseInt(from, 16), parseInt(to, 16)] as [number, number]
      })

  it('조각은 예전 한국어 범위 안의 글자만 맡는다', () => {
    for (const face of faces) {
      for (const [from, to] of ranges(face)) {
        expect(KOREAN_RANGES.some(([lo, hi]) => from >= lo && to <= hi)).toBe(true)
      }
    }
  })

  it.each([
    ['라틴 A', 0x41],
    ['히라가나 あ', 0x3042],
    ['한자 書', 0x66f8],
  ])('%s 는 어느 조각도 맡지 않는다', (_label, code) => {
    for (const face of faces) {
      expect(ranges(face).some(([from, to]) => code >= from && code <= to)).toBe(false)
    }
  })

  it('한글 가 는 굵기마다 맡는 조각이 있다', () => {
    const covering = faces.filter(face =>
      ranges(face).some(([from, to]) => 0xac00 >= from && 0xac00 <= to)
    )
    expect(covering.length).toBe(4)
  })

  it('가리키는 파일이 모두 public/fonts 에 있다', () => {
    const urls = [...css.matchAll(/url\('([^']+)'\)/g)].map(m => m[1])
    expect(urls.length).toBeGreaterThan(320)
    const missing = urls.filter(url => !existsSync(path.join(root, 'public', url)))
    expect(missing).toEqual([])
  })

  it('루트 레이아웃이 조각 CSS 를 불러온다', () => {
    expect(read('app/layout.tsx')).toMatch(/import '\.\/fonts\/korean-slices\.css'/)
  })
})
