/** @jest-environment node */
import { readJsonLimited } from '../read-json-limited'

const encoder = new TextEncoder()

/** Content-Length 없이 조각으로 흘려보내는 본문 — 헤더를 믿지 않는 경로를 시험한다 */
function streamed(chunks: string[]) {
  let pulled = 0
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = chunks[pulled++]
      if (next === undefined) controller.close()
      else controller.enqueue(encoder.encode(next))
    },
  })
  const request = new Request('https://asca.example/api', {
    method: 'POST',
    body,
    // @ts-expect-error -- Node fetch needs duplex for streamed bodies
    duplex: 'half',
  })
  return { request, pulled: () => pulled }
}

describe('readJsonLimited', () => {
  it('parses a body within the limit', async () => {
    const { request } = streamed(['{"name":', '"홍길동"}'])
    await expect(readJsonLimited(request, 1024)).resolves.toEqual({
      ok: true,
      value: { name: '홍길동' },
    })
  })

  it('rejects a streamed body that exceeds the limit even without Content-Length', async () => {
    const { request } = streamed(['{"a":"', 'x'.repeat(40), '"}'])
    expect(request.headers.get('content-length')).toBeNull()
    await expect(readJsonLimited(request, 32)).resolves.toEqual({ ok: false, reason: 'too_large' })
  })

  it('stops reading once the limit is passed', async () => {
    const chunk = 'x'.repeat(16)
    const { request, pulled } = streamed(['"', chunk, chunk, chunk, chunk, chunk, chunk, '"'])
    await readJsonLimited(request, 20)
    expect(pulled()).toBeLessThan(5)
  })

  it('counts bytes, not characters', async () => {
    // 한글 한 글자는 UTF-8 3바이트 — 10글자는 30바이트를 넘는다
    const { request } = streamed([JSON.stringify('가'.repeat(10))])
    await expect(readJsonLimited(request, 30)).resolves.toEqual({ ok: false, reason: 'too_large' })
  })

  it('reports invalid JSON', async () => {
    const { request } = streamed(['{not json'])
    await expect(readJsonLimited(request, 1024)).resolves.toEqual({ ok: false, reason: 'invalid' })
  })

  it('reports a missing body as invalid', async () => {
    const request = new Request('https://asca.example/api', { method: 'POST' })
    await expect(readJsonLimited(request, 1024)).resolves.toEqual({ ok: false, reason: 'invalid' })
  })
})
