/**
 * @jest-environment node
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.join(__dirname, '..', '..')
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')

// 본문 글꼴 Pretendard 를 jsdelivr CDN 스타일시트로 실으면 첫 화면 전에 외부 연결과 스타일시트를 기다린다
// (렌더링 차단). 같은 dynamic-subset 조각(pretendard 1.3.9)을 public/fonts 에 두고 같은 출처에서 싣는다.
describe('Pretendard 자체 호스팅', () => {
  const css = read('app/fonts/pretendard.css')
  const faces = css.split('@font-face').slice(1)

  it('루트 레이아웃이 CDN 스타일시트를 싣지 않고 자체 CSS 를 불러온다', () => {
    const layout = read('app/layout.tsx')
    expect(layout).not.toMatch(/cdn\.jsdelivr\.net/)
    expect(layout).toMatch(/import '\.\/fonts\/pretendard\.css'/)
  })

  it.each([100, 200, 300, 400, 500, 600, 700, 800, 900])(
    '굵기 %i 은 unicode-range 조각으로 나뉜다',
    weight => {
      const matching = faces.filter(face => face.includes(`font-weight: ${weight};`))
      expect(matching.length).toBeGreaterThan(80)
      for (const face of matching) {
        expect(face).toMatch(/font-family: 'Pretendard';/)
        expect(face).toMatch(/unicode-range:/)
        expect(face).toMatch(/font-display: swap;/)
      }
    }
  )

  it('가리키는 파일이 모두 public/fonts 에 있다', () => {
    const urls = [...css.matchAll(/url\('([^']+)'\)/g)].map(m => m[1])
    expect(urls.length).toBeGreaterThan(800)
    expect(urls.filter(url => !existsSync(path.join(root, 'public', url)))).toEqual([])
  })
})
