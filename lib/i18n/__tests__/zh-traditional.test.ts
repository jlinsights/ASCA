import { translations } from '../translations'
import { LANGUAGE_METADATA } from '../index'
import { SIMPLIFIED_ONLY_CHARS } from '../simplified-only'

describe('zh 번역은 번체다', () => {
  it('zh 로케일이 번체(zh-TW)다', () => {
    expect(LANGUAGE_METADATA.zh.locale).toBe('zh-TW')
  })

  it('zh 표에 간체 전용 글자가 없다', () => {
    const chars = SIMPLIFIED_ONLY_CHARS
    const zh = translations.zh ?? {}
    const offenders = Object.entries(zh)
      .filter(([, value]) => chars.some(c => value.includes(c)))
      .map(([key, value]) => `${key}=${value}`)
    expect(Object.keys(zh).length).toBeGreaterThan(100)
    expect(offenders).toStrictEqual([])
  })
})

describe('zh 표기 — 「東洋」을 「東方」으로 쓰지 않는다', () => {
  // 브랜드 규칙(brand.ts)을 설명하는 문장과 실제 학교 이름(東方文化大學院大學)만 예외
  it('zh 번역표에 東方 이 남지 않는다', () => {
    const zh = translations.zh ?? {}
    const offenders = Object.entries(zh)
      .filter(([, value]) => value.replace(/東方文化大學院大學/g, '').includes('東方'))
      .filter(([, value]) => !value.includes('「東方」'))
      .map(([key]) => key)
    expect(offenders).toStrictEqual([])
  })
})
