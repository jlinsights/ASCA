/**
 * @jest-environment node
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.join(__dirname, '..', '..')
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')

// 번체 한자 글꼴(Noto Serif TC)을 Google Fonts 스타일시트로 실으면 첫 화면 전에 fonts.googleapis.com 연결과
// 스타일시트를 기다린다(렌더링 차단). next/font/google 은 이 글꼴에서 Vercel 빌드가 죽었다(#53) —
// Google 과 같은 조각(@fontsource)을 public/fonts 에 두고 같은 출처에서 싣는다.
describe('Noto Serif TC 자체 호스팅', () => {
  const css = read('app/fonts/noto-serif-tc.css')
  const faces = css.split('@font-face').slice(1)

  it('루트 레이아웃이 Google Fonts 스타일시트를 싣지 않고 자체 CSS 를 불러온다', () => {
    const layout = read('app/layout.tsx')
    expect(layout).not.toMatch(/fonts\.googleapis\.com/)
    expect(layout).not.toMatch(/fonts\.gstatic\.com/)
    expect(layout).toMatch(/import '\.\/fonts\/noto-serif-tc\.css'/)
  })

  it.each([600, 700])('굵기 %i 은 unicode-range 조각으로 나뉜다', weight => {
    const matching = faces.filter(
      face => face.includes("'Noto Serif TC'") && face.includes(`font-weight: ${weight};`)
    )
    expect(matching.length).toBeGreaterThan(100)
    for (const face of matching) {
      expect(face).toMatch(/unicode-range:/)
      expect(face).toMatch(/font-display: swap;/)
    }
  })

  it('통파일(chinese-traditional 서브셋)을 싣지 않는다', () => {
    expect(css).not.toMatch(/chinese-traditional/)
  })

  it('가리키는 파일이 모두 public/fonts 에 있다', () => {
    const urls = [...css.matchAll(/url\('([^']+)'\)/g)].map(m => m[1])
    expect(urls.length).toBeGreaterThan(200)
    expect(urls.filter(url => !existsSync(path.join(root, 'public', url)))).toEqual([])
  })
})
