export type LimitedJson =
  | { ok: true; value: unknown }
  | { ok: false; reason: 'too_large' | 'invalid' }

/**
 * 요청 본문을 maxBytes 까지만 읽어 JSON 으로 푼다. Content-Length 헤더는 빠지거나 거짓일 수 있어
 * 실제로 읽은 바이트를 세고, 한도를 넘는 순간 읽기를 멈춘다(나머지는 받지 않는다).
 */
export async function readJsonLimited(request: Request, maxBytes: number): Promise<LimitedJson> {
  if (!request.body) return { ok: false, reason: 'invalid' }
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined)
        return { ok: false, reason: 'too_large' }
      }
      chunks.push(value)
    }
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(bytes)) }
  } catch {
    return { ok: false, reason: 'invalid' }
  }
}
