/** @jest-environment node */
import { commissioningInput, recommendedInput } from '../__fixtures__/online-forms'
import {
  COMMISSIONING_STEPS,
  QUALIFICATIONS,
  commissioningCrossCheck,
  commissioningSchema,
} from '../commissioning-form'
import { fieldErrors } from '../form-common'
import { buildSummary, escapeHtml, mailConfig, sendMail } from '../mail'
import { RECOMMENDED_STEPS, recommendedCrossCheck, recommendedSchema } from '../recommended-form'

const errorsOf = (
  schema: typeof recommendedSchema | typeof commissioningSchema,
  input: unknown
) => {
  const parsed = schema.safeParse(input)
  return parsed.success ? {} : fieldErrors(parsed.error)
}

describe('추천·초대작가 신청 스키마', () => {
  it('공백을 다듬고 이메일을 소문자로, 중복 분야를 하나로, 빈 선택 칸을 없음으로 바꾼다', () => {
    const app = recommendedSchema.parse(recommendedInput)
    expect(app.name).toBe('가나다')
    expect(app.email).toBe('applicant@example.com')
    expect(app.genres).toEqual(['한문서예'])
    expect(app.nameHanja).toBeUndefined()
  })

  it('일반선임은 필수 실적, 특별선임은 신청 사유가 비면 그 칸 오류다', () => {
    expect(recommendedCrossCheck({ route: '일반선임', requiredRecord: ' ' })).toEqual({
      requiredRecord: 'required',
    })
    expect(recommendedCrossCheck({ route: '특별선임', specialReason: '' })).toEqual({
      specialReason: 'required',
    })
    expect(errorsOf(recommendedSchema, { ...recommendedInput, requiredRecord: '' })).toEqual({
      requiredRecord: 'required',
    })
  })

  it('칸마다 오류 코드를 돌려준다', () => {
    expect(
      errorsOf(recommendedSchema, {
        ...recommendedInput,
        email: 'not-an-email',
        phone: 'abc',
        birthDate: '2999-01-01',
        consent: false,
        portfolioPath: '../etc/passwd',
        grade: '명예작가',
        genres: ['없는 분야'],
      })
    ).toEqual({
      email: 'email',
      phone: 'phone',
      birthDate: 'date',
      consent: 'consent',
      portfolioPath: 'file',
      grade: 'required',
      genres: 'invalid',
    })
  })

  it('달력에 없는 날짜는 생년월일로 받지 않는다', () => {
    for (const birthDate of ['2023-02-30', '1999-13-01', '1980-04-31'])
      expect(errorsOf(recommendedSchema, { ...recommendedInput, birthDate })).toEqual({
        birthDate: 'date',
      })
    expect(errorsOf(recommendedSchema, { ...recommendedInput, birthDate: '2000-02-29' })).toEqual(
      {}
    )
  })

  it('숨김 칸에 값이 있으면 bot 오류다', () => {
    expect(errorsOf(recommendedSchema, { ...recommendedInput, website: 'x' })).toEqual({
      website: 'bot',
    })
  })

  it('단계 목록이 스키마의 모든 칸을 덮는다(언어·숨김 칸·파일 이름 제외)', () => {
    const shape = Object.keys(recommendedSchema._def.schema.shape)
    const covered = new Set<string>(RECOMMENDED_STEPS.flat())
    expect(shape.filter(key => !covered.has(key))).toEqual(['portfolioName', 'language', 'website'])
  })
})

describe('위원 위촉 지원 스키마', () => {
  it('첨부 없이도 받는다 — 빈 경로는 첨부 없음이다', () => {
    const app = commissioningSchema.parse(commissioningInput)
    expect(app.attachmentPath).toBeUndefined()
    expect(app.roles).toEqual(['심사위원'])
  })

  it('고르지 않은 위원의 자격은 받지 않는다', () => {
    const other = QUALIFICATIONS.find(q => q.startsWith('모집위원:'))!
    expect(commissioningCrossCheck({ roles: ['심사위원'], qualifications: [other] })).toEqual({
      qualifications: 'invalid',
    })
    expect(
      errorsOf(commissioningSchema, { ...commissioningInput, qualifications: [other] })
    ).toEqual({ qualifications: 'invalid' })
  })

  it('고른 위원마다 자격이 하나 이상 있어야 한다', () => {
    const judge = QUALIFICATIONS.find(q => q.startsWith('심사위원:'))!
    const recruiter = QUALIFICATIONS.find(q => q.startsWith('모집위원:'))!
    const roles = ['심사위원', '모집위원']
    expect(commissioningCrossCheck({ roles, qualifications: [judge] })).toEqual({
      qualifications: 'perRole',
    })
    expect(commissioningCrossCheck({ roles, qualifications: [judge, recruiter] })).toEqual({})
    // 스키마를 거쳐도 일반 'invalid' 로 바뀌지 않고 위원별 안내가 나간다
    expect(
      errorsOf(commissioningSchema, { ...commissioningInput, roles, qualifications: [judge] })
    ).toEqual({ qualifications: 'perRole' })
  })

  it('서약과 동의가 모두 있어야 한다', () => {
    expect(
      errorsOf(commissioningSchema, { ...commissioningInput, pledge: false, consent: false })
    ).toEqual({ pledge: 'consent', consent: 'consent' })
  })

  it('잘못된 첨부 경로는 file 오류다', () => {
    expect(
      errorsOf(commissioningSchema, {
        ...commissioningInput,
        attachmentPath: 'other/file.pdf',
        attachmentName: 'a.pdf',
      })
    ).toEqual({ attachmentPath: 'file' })
  })

  it('단계 목록이 스키마의 모든 칸을 덮는다(언어·숨김 칸·파일 이름 제외)', () => {
    const shape = Object.keys(commissioningSchema._def.schema.shape)
    const covered = new Set<string>(COMMISSIONING_STEPS.flat())
    expect(shape.filter(key => !covered.has(key))).toEqual([
      'attachmentName',
      'language',
      'nickname',
    ])
  })
})

describe('요약 메일', () => {
  const summary = () =>
    buildSummary({
      form: '테스트 신청',
      tag: '테스트',
      heading: '<b>제목</b>',
      subjectParts: ['이름\r\nBcc: x@example.com', '등급'],
      sections: [{ title: '내용', rows: [['글', '<script>alert(1)</script>\n둘째 줄']] }],
      applicantEmail: 'a@example.com',
    })

  it('제목에 줄바꿈이 남지 않는다', () => {
    expect(summary().subject).toBe('[테스트] 이름 Bcc: x@example.com · 등급')
  })

  it('사용자 글을 HTML 이스케이프하고 줄바꿈만 <br> 로 바꾼다', () => {
    const { html, text } = summary()
    expect(html).not.toContain('<script>')
    expect(html).toContain(`${escapeHtml('<script>alert(1)</script>')}<br>둘째 줄`)
    expect(html).toContain('&lt;b&gt;제목&lt;/b&gt;')
    expect(text).toContain('- 글: <script>alert(1)</script>\n둘째 줄')
  })

  it('키가 없으면 설정이 없고, 받는·보내는 주소 기본값은 info@ 다', () => {
    expect(mailConfig({} as NodeJS.ProcessEnv)).toBeNull()
    expect(mailConfig({ BREVO_API_KEY: 'k' } as unknown as NodeJS.ProcessEnv)).toEqual({
      apiKey: 'k',
      to: 'info@orientalcalligraphy.org',
      from: 'info@orientalcalligraphy.org',
      fromName: '동양서예협회',
    })
  })

  it('Brevo 가 201 이 아니면 실패로 던지고, 회신 이름의 줄바꿈을 없앤다', async () => {
    const config = mailConfig({ BREVO_API_KEY: 'k' } as unknown as NodeJS.ProcessEnv)!
    const fetchImpl = jest.fn(async () => new Response('{}', { status: 400 }))
    await expect(
      sendMail(config, summary(), { email: 'a@example.com', name: 'A\nB' }, 't', fetchImpl)
    ).rejects.toMatchObject({ name: 'MailError', status: 400 })
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    const body = JSON.parse(String(init.body))
    expect(body.replyTo).toEqual({ email: 'a@example.com', name: 'A B' })
    expect(body.to).toEqual([
      { email: 'info@orientalcalligraphy.org', name: '동양서예협회 사무국' },
    ])
  })

  it('Brevo 가 거절하면 상태·code·message 를 로그에 남기되 주소와 키는 가린다', async () => {
    const config = mailConfig({ BREVO_API_KEY: 'xkeysib-secret' } as unknown as NodeJS.ProcessEnv)!
    const error = jest.spyOn(process.stderr, 'write').mockImplementation(() => true)
    const fetchImpl = jest.fn(
      async () =>
        new Response(
          JSON.stringify({
            code: 'invalid_parameter',
            message: 'replyTo email a@example.com is not valid\nsecond line',
          }),
          { status: 400 }
        )
    )
    await expect(
      sendMail(config, summary(), { email: 'a@example.com', name: 'A' }, 'entry', fetchImpl)
    ).rejects.toMatchObject({ name: 'MailError', status: 400, code: 'invalid_parameter' })
    expect(error).toHaveBeenCalledTimes(1)
    const logged = JSON.stringify(error.mock.calls[0])
    expect(logged).toContain('400')
    expect(logged).toContain('invalid_parameter')
    expect(logged).toContain('replyTo email [email] is not valid second line')
    expect(logged).not.toContain('a@example.com')
    expect(logged).not.toContain('xkeysib-secret')
    error.mockRestore()
  })

  it('Brevo 응답 본문이 JSON 이 아니어도 상태만으로 로그를 남긴다', async () => {
    const config = mailConfig({ BREVO_API_KEY: 'k' } as unknown as NodeJS.ProcessEnv)!
    const error = jest.spyOn(process.stderr, 'write').mockImplementation(() => true)
    const fetchImpl = jest.fn(async () => new Response('<html>bad gateway</html>', { status: 502 }))
    await expect(
      sendMail(config, summary(), { email: 'a@example.com', name: 'A' }, 'entry', fetchImpl)
    ).rejects.toMatchObject({ name: 'MailError', status: 502 })
    expect(JSON.stringify(error.mock.calls[0])).toContain('502')
    error.mockRestore()
  })
})
