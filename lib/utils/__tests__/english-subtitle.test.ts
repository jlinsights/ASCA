import { englishSubtitle } from '../english-subtitle'
import { ordinal } from '../ordinal'
import { historyEnglishTitle } from '@/app/history/_data/history-i18n'

describe('englishSubtitle — 제목 아래 영문 표기', () => {
  it('영어 표기가 있으면 그대로 단다', () => {
    expect(
      englishSubtitle(' 22nd Korea Oriental Calligraphy Exhibition ', { title: '第22回' })
    ).toBe('22nd Korea Oriental Calligraphy Exhibition')
  })

  it('영어 표기가 없거나 비어 있으면 달지 않는다(번역을 지어내지 않는다)', () => {
    expect(englishSubtitle(undefined, { title: '萬福' })).toBeUndefined()
    expect(englishSubtitle('  ', { title: '萬福' })).toBeUndefined()
  })

  it('화면 제목이 이미 그 영어면 같은 말을 두 번 보이지 않는다', () => {
    expect(englishSubtitle('Open Call', { title: 'Open Call' })).toBeUndefined()
  })

  it('부제가 이미 영어면 영문 부제를 또 달지 않는다', () => {
    expect(
      englishSubtitle('Seogyeong (書境): New Horizons', {
        title: '서경(書境) 새로운 지평',
        subtitle: 'New Horizons in East Asian Calligraphy',
      })
    ).toBeUndefined()
    // 한자 부제는 영어가 아니므로 영문 표기를 단다
    expect(
      englishSubtitle('5th Korea Oriental Calligraphy Exhibition', {
        title: '第5回 大韓民國 東洋書藝大展',
        subtitle: '第5回 韓·中·日 東洋書藝招待作家展',
      })
    ).toBe('5th Korea Oriental Calligraphy Exhibition')
  })
})

describe('ordinal', () => {
  it.each([
    [1, '1st'],
    [2, '2nd'],
    [3, '3rd'],
    [4, '4th'],
    [11, '11th'],
    [12, '12th'],
    [13, '13th'],
    [21, '21st'],
    [22, '22nd'],
    [23, '23rd'],
  ])('%i → %s', (n, expected) => {
    expect(ordinal(n)).toBe(expected)
  })
})

describe('historyEnglishTitle — 연혁 행사의 영어 이름', () => {
  it('대전은 회차로 공식 영문명을 만든다', () => {
    expect(historyEnglishTitle({ id: 'x', title: '第22回 大韓民國 東洋書藝大展' })).toBe(
      '22nd Korea Oriental Calligraphy Exhibition'
    )
    expect(historyEnglishTitle({ id: 'x', title: '第1回 大韓民國 東洋書藝大展' })).toBe(
      '1st Korea Oriental Calligraphy Exhibition'
    )
  })

  it('번역표에 있는 행사는 그 영어를 쓴다', () => {
    expect(historyEnglishTitle({ id: '2025-11', title: '2025 임시총회' })).toBe(
      '2025 Extraordinary General Meeting'
    )
  })

  it('번역표에 없는 행사는 영어를 지어내지 않는다', () => {
    expect(historyEnglishTitle({ id: '2012-4', title: '韓·日 書藝二人展' })).toBeUndefined()
  })
})
