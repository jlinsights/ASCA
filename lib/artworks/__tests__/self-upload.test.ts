import {
  artworkDbFields,
  artworkFieldsSchema,
  artworkSubmissionFailure,
} from '@/lib/artworks/self-upload'

const valid = {
  title: '  나는 반딧불 ',
  titleHanja: ' ',
  titleEn: null,
  style: '궁체',
  year: 2025,
  width: 70,
  height: 200,
  description: '',
}

describe('작가 작품 칸', () => {
  it('앞뒤 빈칸을 지우고 빈 선택 칸은 null 로 바꾼다', () => {
    const fields = artworkFieldsSchema.parse(valid)
    expect(artworkDbFields(fields)).toEqual({
      title: '나는 반딧불',
      title_hanja: null,
      title_en: null,
      style: '궁체',
      year_created: 2025,
      width_cm: 70,
      height_cm: 200,
      description: null,
    })
  })

  it('공개 여부 같은 다른 칸이 섞이면 거부한다', () => {
    expect(artworkFieldsSchema.safeParse({ ...valid, status: 'published' }).success).toBe(false)
    expect(artworkFieldsSchema.safeParse({ ...valid, created_by: 'admin' }).success).toBe(false)
  })

  it('제목·연도는 꼭 있어야 하고 연도·크기는 범위 안이어야 한다', () => {
    expect(artworkFieldsSchema.safeParse({ ...valid, title: '   ' }).success).toBe(false)
    expect(artworkFieldsSchema.safeParse({ ...valid, year: 2025.5 }).success).toBe(false)
    expect(artworkFieldsSchema.safeParse({ ...valid, year: 999 }).success).toBe(false)
    expect(
      artworkFieldsSchema.safeParse({ ...valid, year: new Date().getUTCFullYear() + 2 }).success
    ).toBe(false)
    expect(artworkFieldsSchema.safeParse({ ...valid, width: 0 }).success).toBe(false)
    expect(artworkFieldsSchema.safeParse({ ...valid, description: 'x'.repeat(5001) }).success).toBe(
      false
    )
  })

  it('DB 함수 오류 코드를 화면이 아는 코드로 바꾼다', () => {
    expect(artworkSubmissionFailure({ code: 'AW001' })).toEqual({
      status: 409,
      code: 'ARTIST_NOT_PUBLIC',
    })
    expect(artworkSubmissionFailure({ code: 'AW002' })?.code).toBe('TOO_MANY_OPEN')
    expect(artworkSubmissionFailure({ code: '55000' })?.code).toBe('NOT_EDITABLE')
    expect(artworkSubmissionFailure({ code: 'P0002' })?.status).toBe(404)
    expect(artworkSubmissionFailure({ code: 'XX000' })).toBeNull()
    expect(artworkSubmissionFailure(null)).toBeNull()
  })
})
