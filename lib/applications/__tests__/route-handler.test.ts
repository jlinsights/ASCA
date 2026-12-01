/** @jest-environment node */
import { NextRequest } from 'next/server'
import { z } from 'zod'
import { checkOrigin } from '@/lib/security/origin-check'
import { mailConfig } from '../mail'
import { applicationRoute } from '../route-handler'

jest.mock('server-only', () => ({}))
jest.mock('@/lib/archive/writer', () => ({ archiveWriter: jest.fn() }))
jest.mock('@/lib/security/origin-check', () => ({ checkOrigin: jest.fn() }))
jest.mock('@/lib/security/rate-limit', () => ({ rateLimit: () => ({ check: async () => null }) }))
jest.mock('../mail', () => ({ mailConfig: jest.fn() }))

const submit = jest.fn()
const POST = applicationRoute({
  name: 'test',
  schema: z.object({ name: z.string() }),
  honeypot: 'website',
  fileField: 'portfolio',
  submit,
})

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(checkOrigin).mockReturnValue({ ok: true })
  jest.mocked(mailConfig).mockReturnValue({} as any)
  submit.mockResolvedValue({ ok: true, applicationId: 'ap1' })
})

/** Content-Length 를 붙이지 않는 스트림 본문 */
function streamedRequest(text: string) {
  const bytes = new TextEncoder().encode(text)
  return new NextRequest('https://asca.example/api/applications/test', {
    method: 'POST',
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes)
        controller.close()
      },
    }),
    // @ts-expect-error -- Node fetch needs duplex for streamed bodies
    duplex: 'half',
  })
}

describe('applicationRoute body limit', () => {
  it('accepts a normal application', async () => {
    const response = await POST(streamedRequest(JSON.stringify({ name: '홍길동' })))
    expect(response.status).toBe(201)
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it('rejects an oversized body that has no Content-Length header', async () => {
    const request = streamedRequest(JSON.stringify({ name: 'x'.repeat(70 * 1024) }))
    expect(request.headers.get('content-length')).toBeNull()
    const response = await POST(request)
    expect(response.status).toBe(413)
    expect(await response.json()).toMatchObject({ code: 'TOO_LARGE' })
    expect(submit).not.toHaveBeenCalled()
  })

  it('still rejects early on a declared oversized Content-Length', async () => {
    const request = new NextRequest('https://asca.example/api/applications/test', {
      method: 'POST',
      headers: { 'content-length': String(1024 * 1024) },
      body: '{}',
    })
    const response = await POST(request)
    expect(response.status).toBe(413)
  })

  it('treats malformed JSON as an invalid application', async () => {
    const response = await POST(streamedRequest('{not json'))
    expect(response.status).toBe(422)
    expect(submit).not.toHaveBeenCalled()
  })
})
