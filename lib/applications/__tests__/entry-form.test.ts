/** @jest-environment node */
import { entryInput } from '../__fixtures__/online-forms'
import {
  ENTRY_STEPS,
  FIRST_ENTRY,
  MAX_WORKS,
  entryCrossCheck,
  entryFee,
  entrySchema,
  workField,
} from '../entry-form'
import { entrySummary, feeLine } from '../entry-mail'
import { INVITED_GRADE, mountsOwnWork } from '../entry-form'
import { fieldErrors } from '../form-common'

const errorsOf = (input: unknown) => {
  const parsed = entrySchema.safeParse(input)
  return parsed.success ? {} : fieldErrors(parsed.error)
}
const withWork = (patch: Record<string, string>, index = 0) => ({
  ...entryInput,
  works: entryInput.works.map((work, i) => (i === index ? { ...work, ...patch } : work)),
})

describe('출품원서 스키마', () => {
  it('받는다 — 이메일은 소문자, 정해진 규격의 기타 규격 설명은 버린다', () => {
    const parsed = entrySchema.parse(entryInput)
    expect(parsed.email).toBe('entrant@example.com')
    expect(parsed.works[0]!.sizeNote).toBe('')
    expect(parsed.works[1]!.sizeNote).toBe('60×40cm')
    expect(parsed.career).toBeUndefined()
  })

  it('작품 칸 오류는 works.<번호>.<칸> 이름으로 낸다', () => {
    expect(errorsOf(withWork({ title: '  ' }))).toEqual({ [workField(0, 'title')]: 'required' })
    expect(errorsOf(withWork({ size: '' }, 1))).toEqual({ [workField(1, 'size')]: 'required' })
    expect(errorsOf(withWork({ size: '두루마리' }))).toEqual({ [workField(0, 'size')]: 'invalid' })
    expect(errorsOf(withWork({ sizeNote: '' }, 1))).toEqual({
      [workField(1, 'sizeNote')]: 'required',
    })
  })

  it('두 부문 이상이면 작품마다 고른 부문 중 하나를 받는다', () => {
    expect(errorsOf(withWork({ division: '' }))).toEqual({ [workField(0, 'division')]: 'required' })
    expect(errorsOf(withWork({ division: '문인화' }, 1))).toEqual({
      [workField(1, 'division')]: 'invalid',
    })
  })

  it('한 부문이면 작품 부문은 그 부문으로 채운다', () => {
    const parsed = entrySchema.parse({
      ...entryInput,
      divisions: ['한문'],
      works: entryInput.works.map(work => ({ ...work, division: '' })),
    })
    expect(parsed.works.map(work => work.division)).toEqual(['한문', '한문'])
  })

  it('길이를 넘긴 작품 칸은 그 칸 오류다', () => {
    expect(errorsOf(withWork({ source: 'x'.repeat(1001) }))).toEqual({
      [workField(0, 'source')]: 'invalid',
    })
  })

  it('숨겨진 기타 규격 설명(정해진 규격)은 길이를 보지 않고 버린다', () => {
    const hidden = withWork({ size: '전지', sizeNote: 'x'.repeat(500) })
    expect(errorsOf(hidden)).toEqual({})
    expect(entryCrossCheck(hidden)).toEqual({})
    expect(entrySchema.parse(hidden).works[0]!.sizeNote).toBe('')
  })

  it('작품은 1~9점이다', () => {
    expect(errorsOf({ ...entryInput, works: [] })).toEqual({ works: 'required' })
    const many = Array.from({ length: MAX_WORKS + 1 }, () => entryInput.works[0]!)
    expect(errorsOf({ ...entryInput, works: many })).toEqual({ works: 'invalid' })
  })

  it('부문·구분·서약·동의가 없으면 그 칸 오류다', () => {
    expect(
      errorsOf({
        ...entryInput,
        divisions: ['서양화'],
        grade: '명예작가',
        pledge: false,
        consent: false,
      })
    ).toEqual({
      divisions: 'invalid',
      grade: 'required',
      pledge: 'consent',
      consent: 'consent',
    })
  })

  it('화면 검사(crossCheck)와 서버 검사가 같은 작품 오류를 낸다', () => {
    const bad = withWork({ title: '', size: '' })
    expect(entryCrossCheck(bad)).toEqual(errorsOf(bad))
  })

  it('단계 목록이 스키마의 모든 칸을 덮는다(언어·숨김 칸 제외)', () => {
    const shape = Object.keys(entrySchema._def.schema._def.schema.shape)
    const covered = new Set<string>(ENTRY_STEPS.flat())
    expect(shape.filter(key => !covered.has(key))).toEqual(['language', 'nickname'])
    expect(covered.has(workField(MAX_WORKS - 1, 'division'))).toBe(true)
  })
})

describe('출품료 어림값', () => {
  it('첫 작품 + 2~9번째 작품(회원 및 회비 규정 제6조)', () => {
    expect(entryFee('청년작가', 1)).toBe(50_000)
    expect(entryFee('일반작가', 3)).toBe(60_000 + 50_000 * 2)
    expect(entryFee('초대작가', 9)).toBe(200_000 + 190_000 * 8)
  })

  it('공모작가는 표에 없어 계산하지 않는다', () => {
    expect(entryFee(FIRST_ENTRY, 2)).toBeNull()
    expect(feeLine(FIRST_ENTRY, 2)).toContain('사무국')
  })
})

describe('출품원서 요약 메일', () => {
  const content = () =>
    entrySummary(entrySchema.parse(entryInput), {
      applicationId: 'epTEST',
      receivedAt: new Date('2026-12-01T01:00:00Z'),
    })

  it('제목에 이름·부문·점수·접수 번호를 싣는다', () => {
    expect(content().subject).toBe('[출품원서] 사아자 · 한글·한문 · 2점 · epTEST')
  })

  it('작품마다 한 칸, 출품료·계좌·작성 언어를 적는다', () => {
    const { text } = content()
    expect(text).toContain('■ 출품 작품 1 — 테스트 명제 하나')
    expect(text).toContain('- 출품 부문: 한문')
    // 표구는 고르지 않는다 — 공모전은 배접 후 미표구로만 받는다(공모요강)
    expect(text).toContain('- 제출 상태: 배접 후 미표구')
    expect(text).not.toContain('- 표구:')
    // 반출은 고르지 않는다 — 전시 종료일 현장 반출뿐이다(공모요강)
    expect(text).toContain('- 작품 반출: 2027년 4월 30일')
    expect(text).not.toContain('작품 반환')
    expect(text).toContain('- 규격: 기타 규격: 60×40cm')
    expect(text).toContain('- 출품료: 110,000원')
    expect(text).toContain('100-028-611714')
    expect(text).toContain('- 작성 화면 언어: 영어')
  })
})

describe('표구 조건 — 공모전은 배접 후 미표구, 초대작가전은 직접 표구도 받는다', () => {
  it('초대작가만 초대작가전 부문이라 직접 표구를 받는다', () => {
    expect(mountsOwnWork(INVITED_GRADE)).toBe(true)
    expect(mountsOwnWork('추천작가')).toBe(false)
    expect(mountsOwnWork(FIRST_ENTRY)).toBe(false)
  })

  it('메일의 제출 상태가 출품 구분을 따른다', () => {
    const textFor = (grade: string) =>
      entrySummary(entrySchema.parse({ ...entryInput, grade }), {
        applicationId: 'epTEST',
        receivedAt: new Date('2026-12-01T01:00:00Z'),
      }).text
    expect(textFor(INVITED_GRADE)).toContain('- 제출 상태: 초대작가전 부문')
    expect(textFor(INVITED_GRADE)).not.toContain('배접 후 미표구')
    expect(textFor('추천작가')).toContain('- 제출 상태: 배접 후 미표구')
  })
})
