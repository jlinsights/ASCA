/**
 * /brand 색 견본의 글자(이름·HEX)가 견본 바탕 위에서 WCAG AA(4.5:1)를 넘는지 확인한다.
 * 글자 크기가 12px 라 큰 글자 기준(3:1)은 쓰지 않는다. 글자색은 brand.css 의
 * `.brand-step--*`·`.brand-chip__fill--*` 와 같아야 한다.
 */
import { COLOR_LADDERS, CORE_SWATCHES, type Swatch } from '../_components/brand-data'

const TEXT_ON: Record<Swatch['on'], string> = {
  light: '#fbf8ef', // paper
  dark: '#0b1733', // navy-900
  white: '#ffffff',
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const swatches: Swatch[] = [...CORE_SWATCHES, ...COLOR_LADDERS.flatMap(l => l.steps)]

describe('brand swatch text contrast', () => {
  it.each(swatches.map(s => [s.name, s.hex, s.on] as const))(
    '%s %s with %s text reaches 4.5:1',
    (_name, hex, on) => {
      expect(contrast(TEXT_ON[on], hex)).toBeGreaterThanOrEqual(4.5)
    }
  )
})
