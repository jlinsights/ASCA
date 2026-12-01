/** @jest-environment node */
import { NextRequest } from 'next/server'
import { archiveWriter } from '@/lib/archive/writer'
import { checkOrigin } from '@/lib/security/origin-check'
import { POST } from '../route'

jest.mock('@/lib/archive/writer', () => ({ archiveWriter: jest.fn() }))
jest.mock('@/lib/security/origin-check', () => ({ checkOrigin: jest.fn() }))
jest.mock('@/lib/security/rate-limit', () => ({ rateLimit: () => ({ check: async () => null }) }))
jest.mock('@/lib/applications/files', () => ({ sweepStaleUploads: jest.fn(async () => undefined) }))

const createSignedUploadUrl = jest.fn()

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(checkOrigin).mockReturnValue({ ok: true })
  createSignedUploadUrl.mockResolvedValue({
    data: { path: 'applications/x.pdf', token: 't' },
    error: null,
  })
  jest.mocked(archiveWriter).mockReturnValue({
    storage: { from: () => ({ createSignedUploadUrl }) },
  } as any)
})

/** Content-Length 를 붙이지 않는 스트림 본문 */
function streamedRequest(text: string) {
  const bytes = new TextEncoder().encode(text)
  return new NextRequest('https://asca.example/api/applications/upload', {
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

describe('POST /api/applications/upload', () => {
  it('issues an upload URL for a small PDF request', async () => {
    const response = await POST(
      streamedRequest(JSON.stringify({ size: 1000, type: 'application/pdf' }))
    )
    expect(response.status).toBe(201)
  })

  it('rejects an oversized body without reading it into the schema', async () => {
    const response = await POST(
      streamedRequest(
        JSON.stringify({ size: 1000, type: 'application/pdf', pad: 'x'.repeat(4096) })
      )
    )
    expect(response.status).toBe(413)
    expect(createSignedUploadUrl).not.toHaveBeenCalled()
  })

  it('answers 400 for malformed JSON', async () => {
    const response = await POST(streamedRequest('{oops'))
    expect(response.status).toBe(400)
  })
})
