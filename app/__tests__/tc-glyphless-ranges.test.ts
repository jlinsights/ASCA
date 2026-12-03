/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.join(__dirname, '..', '..')
const css = readFileSync(path.join(root, 'app/fonts/noto-serif-tc.css'), 'utf8')

const HANGUL_BLOCKS: Array<[number, number]> = [
  [0x1100, 0x11ff],
  [0x3130, 0x318f],
  [0xa960, 0xa97f],
  [0xac00, 0xd7ff],
]
const isHangul = (cp: number) => HANGUL_BLOCKS.some(([a, b]) => a <= cp && cp <= b)

function declaredHangul(face: string): number[] {
  const range = face.match(/unicode-range:\s*([^;]+);/)
  if (!range) return []
  const out: number[] = []
  for (const part of range[1].split(',')) {
    const [a, b] = part.trim().replace(/^U\+/i, '').split('-')
    const start = parseInt(a, 16)
    const end = b ? parseInt(b, 16) : start
    for (let cp = start; cp <= end; cp++) if (isHangul(cp)) out.push(cp)
  }
  return out
}

// Noto Serif TC 조각 몇 개(23·96·104·105·114·115)는 Google Fonts 의 unicode-range 에 한글 음절을 선언하지만
// 그 글자 모양은 들어 있지 않다. 제목에 '경·과·것' 같은 글자가 있으면 브라우저는 이 조각(23번 23KB 등)을 받은 뒤
// 글자가 없어 결국 KR 글꼴로 그린다 — 받기만 하는 낭비(2026-12-03 운영 확인). 글자 모양이 없는 한글은 선언에서 뺀다.
// 실제로 있는 것은 89번 조각의 호환 자모(ㄱ·ㅏ 등)뿐이다. scripts/fonts/trim-tc-glyphless-ranges.py 가 글꼴 cmap 을
// 직접 읽어 정리한다.
function declares(face: string, cp: number): boolean {
  const range = face.match(/unicode-range:\s*([^;]+);/)
  if (!range) return false
  return range[1].split(',').some(part => {
    const [a, b] = part.trim().replace(/^U\+/i, '').split('-')
    const start = parseInt(a, 16)
    return start <= cp && cp <= (b ? parseInt(b, 16) : start)
  })
}

// 같은 문제가 한자에도 있다. 畵(U+7575)·査(U+67FB)는 TC 글꼴에 없는 이체자인데 56번·다른 조각이 선언해,
// /application 의 '畵' 하나 때문에 56번 조각(29KB)을 받은 뒤 다음 글꼴로 그렸다(2026-12-03 운영 확인).
// 스크립트가 번호 조각의 한자 블록에서도 글자 모양 없는 글자를 뺀다. Jest 는 woff2 를 못 읽어 대표 두 글자만 고정한다.
describe('Noto Serif TC 조각의 한자 선언', () => {
  it.each([
    ['畵', 0x7575],
    ['査', 0x67fb],
  ])('TC 에 없는 %s 를 선언한 조각이 없다', (_ch, cp) => {
    const faces = css.split('@font-face').slice(1)
    expect(faces.filter(f => declares(f, cp))).toEqual([])
  })
})

describe('Noto Serif TC 조각의 한글 선언', () => {
  const faces = css.split('@font-face').slice(1)

  it('한글 음절을 선언한 조각이 없다', () => {
    const syllables = faces.flatMap(f =>
      declaredHangul(f).filter(cp => cp >= 0xac00 && cp <= 0xd7a3)
    )
    expect(syllables).toEqual([])
  })

  it('남은 한글은 글자 모양이 있는 89번 조각의 호환 자모뿐이다', () => {
    const jamo = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅋㅍㅎㅏㅓㅜㅠㅡㅣㆁㆍ']
      .map(ch => ch.codePointAt(0)!)
      .sort((a, b) => a - b)
    for (const face of faces) {
      const hangul = declaredHangul(face)
      if (hangul.length === 0) continue
      expect(face).toMatch(/noto-serif-tc-89-(600|700)-normal\.woff2/)
      expect(hangul.sort((a, b) => a - b)).toEqual(jamo)
    }
  })
})
