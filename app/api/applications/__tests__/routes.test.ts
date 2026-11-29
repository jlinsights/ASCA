/** @jest-environment node */
import { NextRequest } from 'next/server'
import { archiveWriter } from '@/lib/archive/writer'
import { checkOrigin } from '@/lib/security/origin-check'
import {
  PORTFOLIO_PATH,
  commissioningInput,
  entryInput,
  recommendedInput,
} from '@/lib/applications/__fixtures__/online-forms'
import { POST as recommended } from '../recommended/route'
import { POST as commissioning } from '../commissioning/route'
import { POST as entry } from '../entry/route'
import { POST as upload } from '../upload/route'

jest.mock('@/lib/archive/writer', () => ({ archiveWriter: jest.fn() }))
jest.mock('@/lib/security/origin-check', () => ({ checkOrigin: jest.fn() }))
let limited: Response | null = null
const limitKeys: string[] = []
jest.mock('@/lib/security/rate-limit', () => ({
  rateLimit: (config: { keyGenerator?: (r: unknown) => string }) => ({
    check: async (request: unknown) => {
      limitKeys.push(config.keyGenerator ? config.keyGenerator(request) : 'default')
      return limited
    },
  }),
}))
jest.mock('@/lib/utils/logger', () => ({ log: { error: jest.fn(), info: jest.fn() } }))

/** 접수된 첨부는 접수 번호로 옮긴다 — 다시 보내도 경로가 겹치지 않는다 */
const receivedFor = (applicationId: string) => `received/${applicationId}.pdf`
const RECEIVED_RE = /^received\/(web|cm)[A-Za-z0-9]{20}\.pdf$/
const receivedFiles = () => stored.filter(path => RECEIVED_RE.test(path))

/** 저장소 가짜 — 버킷의 파일 목록(올린 시각), 넣은 행, 지운 행, 서명 링크 */
let stored: string[]
let uploadedAt: Record<string, string>
let inserted: Record<string, unknown>[]
let deleted: unknown[]
let insertError: unknown
let deleteError: unknown
let signedUrlThrows = false
let listFails = false
/** received/ → applications/ 되돌리기가 실패하는 경우 */
let restoreFails = false
let insertThrows = false
/** supabase-js 의 전송 오류 모양(status 0) */
let insertLost = false
/** 응답이 유실된 뒤 접수 번호로 다시 찾은 결과 */
let lookup: 'none' | 'found' | 'error' = 'none'
function fakeDb() {
  return {
    from: (table: string) => {
      expect(table).toBe('artist_applications')
      return {
        insert: (row: Record<string, unknown>) => {
          inserted.push(row)
          return {
            select: () => ({
              single: async () =>
                insertThrows
                  ? Promise.reject(new TypeError('fetch failed'))
                  : insertLost
                    ? { data: null, error: { message: 'TypeError: fetch failed' }, status: 0 }
                    : insertError
                      ? { data: null, error: insertError }
                      : { data: { id: 7 }, error: null },
            }),
          }
        },
        select: () => ({
          eq: () => ({
            maybeSingle: async () =>
              lookup === 'error'
                ? { data: null, error: { message: 'down' } }
                : { data: lookup === 'found' ? { id: 7 } : null, error: null },
          }),
        }),
        delete: () => ({
          eq: async (_column: string, value: unknown) => {
            if (deleteError) return { error: deleteError }
            deleted.push(value)
            return { error: null }
          },
        }),
      }
    },
    storage: {
      from: (bucket: string) => {
        expect(bucket).toBe('application-files')
        return {
          list: async (folder: string, options: { search?: string } = {}) =>
            listFails
              ? { data: null, error: { message: 'storage down' } }
              : {
                  data: stored
                    .filter(path =>
                      options.search
                        ? path === `${folder}/${options.search}`
                        : path.startsWith(`${folder}/`)
                    )
                    .map(path => ({ name: path.split('/')[1], created_at: uploadedAt[path] })),
                  error: null,
                },
          move: async (from: string, to: string) => {
            if (restoreFails && from.startsWith('received/'))
              return { data: null, error: { message: 'move failed' } }
            stored = stored.map(path => (path === from ? to : path))
            return { data: { message: 'ok' }, error: null }
          },
          copy: async (from: string, to: string) => {
            if (restoreFails) return { data: null, error: { message: 'copy failed' } }
            if (stored.includes(from)) stored = [...stored, to]
            return { data: { path: to }, error: null }
          },
          remove: async (paths: string[]) => {
            stored = stored.filter(path => !paths.includes(path))
            return { data: [], error: null }
          },
          createSignedUrl: async (path: string) => {
            if (signedUrlThrows) throw new TypeError('fetch failed')
            return {
              data: { signedUrl: `https://storage.example/${path}?token=signed` },
              error: null,
            }
          },
          createSignedUploadUrl: async (path: string) => ({
            data: { path, token: 'upload-token' },
            error: null,
          }),
        }
      },
    },
  }
}

let brevoStatus: number
/** Brevo 응답이 오지 않는 경우(시간 초과·연결 끊김) */
let brevoLost = false
let mails: { subject: string; htmlContent: string; replyTo: unknown; tags: string[] }[]
const realFetch = global.fetch

function post(handler: (r: NextRequest) => Promise<Response>, url: string, body: unknown) {
  const text = JSON.stringify(body)
  return handler(
    new NextRequest(`https://orientalcalligraphy.org${url}`, {
      method: 'POST',
      body: text,
      headers: {
        'content-type': 'application/json',
        'content-length': String(Buffer.byteLength(text)),
        'x-forwarded-for': '203.0.113.9',
      },
    })
  )
}

const sendRecommended = (body: unknown = recommendedInput) =>
  post(recommended, '/api/applications/recommended', body)
const sendCommissioning = (body: unknown = commissioningInput) =>
  post(commissioning, '/api/applications/commissioning', body)
const withFile = { ...commissioningInput, attachmentPath: PORTFOLIO_PATH, attachmentName: 'c.pdf' }

beforeEach(() => {
  jest.clearAllMocks()
  limited = null
  limitKeys.length = 0
  stored = [PORTFOLIO_PATH]
  uploadedAt = {}
  inserted = []
  deleted = []
  insertError = null
  deleteError = null
  signedUrlThrows = false
  listFails = false
  restoreFails = false
  insertThrows = false
  insertLost = false
  lookup = 'none'
  brevoStatus = 201
  brevoLost = false
  mails = []
  process.env.BREVO_API_KEY = 'test-key'
  jest.mocked(checkOrigin).mockReturnValue({ ok: true })
  jest.mocked(archiveWriter).mockReturnValue(fakeDb() as never)
  global.fetch = jest.fn(async (_url: unknown, init?: RequestInit) => {
    mails.push(JSON.parse(String(init?.body)))
    if (brevoLost) throw new DOMException('The operation timed out.', 'TimeoutError')
    return new Response(JSON.stringify({ messageId: '<m@brevo>' }), { status: brevoStatus })
  }) as typeof fetch
})

afterAll(() => {
  global.fetch = realFetch
  delete process.env.BREVO_API_KEY
})

describe('POST /api/applications/recommended', () => {
  it('첨부를 received/ 로 옮기고 신청함에 넣은 뒤 요약 메일을 보낸다', async () => {
    const response = await sendRecommended()
    expect(response.status).toBe(201)
    const { data } = await response.json()
    expect(data.applicationId).toMatch(/^web[A-Za-z0-9]{20}$/)
    const received = receivedFor(data.applicationId)

    expect(stored).toEqual([received])
    expect(inserted).toHaveLength(1)
    expect(inserted[0]).toMatchObject({
      tally_response_id: data.applicationId,
      tally_form_id: 'asca-web',
      applicant_name: '가나다',
      applicant_email: 'applicant@example.com',
      requested_grade: 'recommended',
      route: 'regular',
      track: 'traditional',
      genres: ['한문서예'],
      attachment_path: received,
    })
    expect(inserted[0]!.awards_text).toContain('[일반선임 필수 실적]\n3년 연속 출품')
    // 전화·주소는 신청함에 넣지 않는다(메일에만)
    expect(JSON.stringify(inserted[0])).not.toContain('+81 90-0000-0000')

    expect(mails).toHaveLength(1)
    expect(mails[0]!.subject).toContain(data.applicationId)
    expect(mails[0]!.replyTo).toEqual({ email: 'applicant@example.com', name: '가나다' })
    expect(mails[0]!.htmlContent).toContain(`https://storage.example/${received}`)
    // 링크가 만료돼도 사무국이 새 링크를 만들 수 있게 저장소 경로를 싣는다
    expect(mails[0]!.htmlContent).toContain(`application-files/${received}`)
    expect(mails[0]!.htmlContent).toContain('일본어')
    expect(limitKeys).toEqual(['application:recommended:203.0.113.9'])
  })

  it('메일이 실패하면 넣은 행을 지우고 첨부를 되돌린 뒤 502 를 돌려준다', async () => {
    brevoStatus = 401
    const response = await sendRecommended()
    expect(response.status).toBe(502)
    expect((await response.json()).code).toBe('MAIL_FAILED')
    expect(deleted).toEqual([7])
    expect(stored).toEqual([PORTFOLIO_PATH])
  })

  it('메일 결과가 불확실하면 행과 받은 첨부를 남기고, 다시 보낼 수 있게 사본을 되돌린다', async () => {
    brevoLost = true
    const response = await sendRecommended()
    expect(response.status).toBe(502)
    expect((await response.json()).code).toBe('MAIL_UNCERTAIN')
    expect(deleted).toEqual([])
    expect(stored).toContain(PORTFOLIO_PATH)
    expect(receivedFiles()).toHaveLength(1)
    expect(inserted[0]!.attachment_path).toBe(receivedFiles()[0])
  })

  it('불확실한 뒤 다시 보내면 새 접수 번호의 경로로 옮겨 먼저 받은 첨부를 덮지 않는다', async () => {
    brevoLost = true
    expect((await sendRecommended()).status).toBe(502)
    const first = receivedFiles()[0]!

    brevoLost = false
    const again = await sendRecommended()
    expect(again.status).toBe(201)
    const second = receivedFor((await again.json()).data.applicationId)
    expect(second).not.toBe(first)
    expect(stored.sort()).toEqual([first, second].sort())
    expect(inserted[1]!.attachment_path).toBe(second)
  })

  it('Brevo 가 5xx 로 답하면 보냈을 수 있어 행과 받은 첨부를 남긴다', async () => {
    brevoStatus = 503
    const response = await sendRecommended()
    expect(response.status).toBe(502)
    expect((await response.json()).code).toBe('MAIL_UNCERTAIN')
    expect(deleted).toEqual([])
    expect(receivedFiles()).toHaveLength(1)
  })

  it('메일을 보내기 전에 실패하면 불확실로 남기지 않고 접수를 되돌린다', async () => {
    signedUrlThrows = true
    const response = await sendRecommended()
    expect(response.status).toBe(502)
    expect((await response.json()).code).toBe('MAIL_FAILED')
    expect(mails).toHaveLength(0)
    expect(deleted).toEqual([7])
    expect(stored).toEqual([PORTFOLIO_PATH])
  })

  it('거절 뒤 행을 못 지우면 행이 가리키는 받은 첨부를 그대로 둔다', async () => {
    brevoStatus = 400
    deleteError = { message: 'denied' }
    const response = await sendRecommended()
    expect((await response.json()).code).toBe('MAIL_FAILED')
    expect(receivedFiles()).toEqual([inserted[0]!.attachment_path])
  })

  it('수상 실적과 필수 실적이 모두 최대 길이여도 자르지 않고 저장한다', async () => {
    const awards = '가'.repeat(4000)
    const requiredRecord = `${'나'.repeat(3999)}끝`
    expect((await sendRecommended({ ...recommendedInput, awards, requiredRecord })).status).toBe(
      201
    )
    expect(String(inserted[0]!.awards_text)).toContain(awards)
    expect(String(inserted[0]!.awards_text).endsWith('끝')).toBe(true)
  })

  it('저장소 조회가 실패하면 첨부 없음이 아니라 503 이다', async () => {
    listFails = true
    const response = await sendRecommended()
    expect(response.status).toBe(503)
    expect(inserted).toHaveLength(0)
  })

  it('첨부를 되돌리지 못하면 바로 다시 올리도록 그 칸 오류로 답한다', async () => {
    brevoStatus = 400
    restoreFails = true
    const rejected = await sendRecommended()
    expect(rejected.status).toBe(422)
    expect((await rejected.json()).fields).toEqual({ portfolioPath: 'file' })

    stored = [PORTFOLIO_PATH]
    brevoLost = true
    const uncertain = await sendRecommended()
    expect(uncertain.status).toBe(422)
    expect(await uncertain.json()).toMatchObject({
      code: 'MAIL_UNCERTAIN',
      applicationId: expect.stringMatching(/^web[A-Za-z0-9]+$/),
      fields: { portfolioPath: 'file' },
    })
  })

  it('저장 응답이 유실되면 접수 번호로 다시 찾아 결과에 맞게 처리한다', async () => {
    insertThrows = true
    // 저장되지 않았다고 확인 — 첨부를 되돌린다
    expect((await sendRecommended()).status).toBe(502)
    expect(stored).toEqual([PORTFOLIO_PATH])
    expect(mails).toHaveLength(0)

    // 실제로는 저장됐다 — 이어서 메일을 보낸다
    lookup = 'found'
    expect((await sendRecommended()).status).toBe(201)
    expect(mails).toHaveLength(1)

    // 확인도 못 한다 — 행이 가리킬 받은 첨부를 두고 사본만 되돌린다
    stored = [PORTFOLIO_PATH]
    lookup = 'error'
    const unknown = await sendRecommended()
    expect(unknown.status).toBe(502)
    expect((await unknown.json()).code).toBe('STORE_FAILED')
    expect(stored).toContain(PORTFOLIO_PATH)
    expect(receivedFiles()).toHaveLength(1)
  })

  it('supabase-js 가 전송 오류(status 0)로 답해도 거절로 보지 않고 다시 찾는다', async () => {
    insertLost = true
    lookup = 'found'
    expect((await sendRecommended()).status).toBe(201)
    expect(mails).toHaveLength(1)
  })

  it('거절 뒤 행을 못 지우면 받은 첨부를 두고 다시 보낼 사본을 되돌린다', async () => {
    brevoStatus = 400
    deleteError = { message: 'denied' }
    expect((await sendRecommended()).status).toBe(502)
    expect(stored).toContain(PORTFOLIO_PATH)
    expect(receivedFiles()).toHaveLength(1)
  })

  it('저장이 실패해도 첨부를 되돌린다', async () => {
    insertError = { message: 'denied' }
    expect((await sendRecommended()).status).toBe(502)
    expect(stored).toEqual([PORTFOLIO_PATH])
    expect(mails).toHaveLength(0)
  })

  it('올리지 않은 포트폴리오는 그 칸 오류다', async () => {
    stored = []
    const response = await sendRecommended()
    expect(response.status).toBe(422)
    expect((await response.json()).fields).toEqual({ portfolioPath: 'file' })
    expect(inserted).toHaveLength(0)
    expect(mails).toHaveLength(0)
  })

  it('칸 오류는 422 와 칸별 코드다', async () => {
    const response = await sendRecommended({ ...recommendedInput, email: 'x' })
    expect(response.status).toBe(422)
    expect((await response.json()).fields).toEqual({ email: 'email' })
  })

  it('숨김 칸이 채워지면 성공처럼 답하고 아무것도 하지 않는다', async () => {
    const response = await sendRecommended({ ...recommendedInput, website: 'https://spam.example' })
    expect(response.status).toBe(201)
    expect((await response.json()).data.applicationId).toBeNull()
    expect(inserted).toHaveLength(0)
    expect(mails).toHaveLength(0)
    expect(stored).toEqual([PORTFOLIO_PATH])
  })

  it('메일 키가 없으면 503, Origin 이 다르면 403, 횟수 제한이면 그 응답이다', async () => {
    delete process.env.BREVO_API_KEY
    expect((await sendRecommended()).status).toBe(503)
    process.env.BREVO_API_KEY = 'test-key'

    jest.mocked(checkOrigin).mockReturnValueOnce({ ok: false } as never)
    expect((await sendRecommended()).status).toBe(403)

    limited = new Response(null, { status: 429 })
    expect((await sendRecommended()).status).toBe(429)
    expect(inserted).toHaveLength(0)
  })
})

describe('POST /api/applications/commissioning', () => {
  it('첨부 없이 요약 메일 한 통으로 접수한다(저장하지 않는다)', async () => {
    const response = await sendCommissioning()
    expect(response.status).toBe(201)
    const { data } = await response.json()
    expect(data.applicationId).toMatch(/^cm[A-Za-z0-9]{20}$/)
    expect(inserted).toHaveLength(0)
    expect(mails).toHaveLength(1)
    expect(mails[0]!.tags).toEqual(['committee-application'])
    expect(mails[0]!.htmlContent).toContain('심사위원')
    expect(stored).toEqual([PORTFOLIO_PATH])
  })

  it('첨부가 있으면 received/ 로 옮겨 링크를 싣고, 올리지 않은 첨부는 그 칸 오류다', async () => {
    const response = await sendCommissioning(withFile)
    expect(response.status).toBe(201)
    const received = receivedFor((await response.json()).data.applicationId)
    expect(received).toMatch(RECEIVED_RE)
    expect(mails[0]!.htmlContent).toContain(`https://storage.example/${received}`)
    expect(stored).toEqual([received])

    stored = []
    const missing = await sendCommissioning(withFile)
    expect(missing.status).toBe(422)
    expect((await missing.json()).fields).toEqual({ attachmentPath: 'file' })
  })

  it('메일 결과가 불확실하면 받은 첨부를 남기고 사본을 되돌린다', async () => {
    brevoLost = true
    const response = await sendCommissioning(withFile)
    expect(response.status).toBe(502)
    expect((await response.json()).code).toBe('MAIL_UNCERTAIN')
    expect(stored).toContain(PORTFOLIO_PATH)
    expect(receivedFiles()).toHaveLength(1)
  })

  it('메일이 거절되면 502 이고 첨부를 되돌린다', async () => {
    brevoStatus = 400
    expect((await sendCommissioning(withFile)).status).toBe(502)
    expect(stored).toEqual([PORTFOLIO_PATH])
  })
})

describe('POST /api/applications/entry', () => {
  const sendEntry = (body: unknown = entryInput) => post(entry, '/api/applications/entry', body)

  it('요약 메일 한 통으로 접수한다(저장·첨부 없음)', async () => {
    const response = await sendEntry()
    expect(response.status).toBe(201)
    const { data } = await response.json()
    expect(data.applicationId).toMatch(/^ep[A-Za-z0-9]{20}$/)
    expect(inserted).toHaveLength(0)
    expect(mails).toHaveLength(1)
    expect(mails[0]!.tags).toEqual(['entry-application'])
    expect(mails[0]!.htmlContent).toContain('테스트 명제 둘')
  })

  it('메일만 보내므로 DB 키가 없어도 접수한다', async () => {
    jest.mocked(archiveWriter).mockImplementation(() => {
      throw new Error('Archive service unavailable')
    })
    const response = await sendEntry()
    expect(response.status).toBe(201)
    expect(mails).toHaveLength(1)
  })

  it('작품 칸 오류를 그 칸 이름으로 돌려준다', async () => {
    const bad = { ...entryInput, works: [{ ...entryInput.works[0], title: '' }] }
    const response = await sendEntry(bad)
    expect(response.status).toBe(422)
    expect((await response.json()).fields).toEqual({ 'works.0.title': 'required' })
    expect(mails).toHaveLength(0)
  })

  it('메일 결과가 불확실하면 MAIL_UNCERTAIN, 거절되면 MAIL_FAILED 다', async () => {
    brevoLost = true
    const lost = await sendEntry()
    expect(lost.status).toBe(502)
    // 메일이 갔을 수 있다 — 사무국에 확인할 때 댈 접수 번호를 함께 준다
    const lostBody = await lost.json()
    expect(lostBody.code).toBe('MAIL_UNCERTAIN')
    expect(lostBody.applicationId).toMatch(/^ep[A-Za-z0-9]{20}$/)
    brevoLost = false
    brevoStatus = 400
    const rejected = await sendEntry()
    expect(rejected.status).toBe(502)
    const rejectedBody = await rejected.json()
    expect(rejectedBody.code).toBe('MAIL_FAILED')
    expect(rejectedBody.applicationId).toBeUndefined()
  })
})

describe('POST /api/applications/upload', () => {
  const ask = (body: unknown) => post(upload, '/api/applications/upload', body)

  it('PDF 만, 10MB 까지 무작위 경로로 업로드 주소를 준다', async () => {
    const ok = await ask({ size: 1024, type: 'application/pdf' })
    expect(ok.status).toBe(201)
    const { data } = await ok.json()
    expect(data.path).toMatch(/^applications\/[0-9a-f-]{36}\.pdf$/)
    expect(data.token).toBe('upload-token')

    expect((await ask({ size: 10, type: 'image/png' })).status).toBe(415)
    expect((await ask({ size: 10 * 1024 * 1024 + 1, type: 'application/pdf' })).status).toBe(413)
    expect((await ask({ size: 'x' })).status).toBe(400)
    // 다른 API 의 기본 키와 섞이지 않는 업로드 전용 키
    expect(new Set(limitKeys)).toEqual(new Set(['application:upload:203.0.113.9']))
  })

  it('업로드 주소를 줄 때 하루 넘게 접수되지 않은 업로드만 지운다', async () => {
    const old = 'applications/00000000-0000-4000-8000-000000000001.pdf'
    const fresh = 'applications/00000000-0000-4000-8000-000000000002.pdf'
    const received = 'received/webAAAAAAAAAAAAAAAAAAAA.pdf'
    stored = [old, fresh, received]
    uploadedAt = {
      [old]: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
      [fresh]: new Date(Date.now() - 60 * 1000).toISOString(),
    }
    expect((await ask({ size: 1024, type: 'application/pdf' })).status).toBe(201)
    expect(stored).toEqual([fresh, received])
  })
})
