import 'server-only'

/** multipart 경계·필드 이름·글 칸 몫 */
const FORM_OVERHEAD = 64 * 1024

export type CappedForm =
  | { ok: true; form: FormData }
  | { ok: false; reason: 'too-large' | 'invalid' }

/**
 * 업로드 양식을 읽는다. Content-Length 는 빠지거나 틀릴 수 있어 본문을 직접 세며 읽고,
 * 파일 한도(+양식 몫)를 넘으면 그 자리에서 끊는다.
 */
export async function readCappedForm(request: Request, maxFileBytes: number): Promise<CappedForm> {
  const max = maxFileBytes + FORM_OVERHEAD
  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > max) return { ok: false, reason: 'too-large' }
  if (!request.body) return { ok: false, reason: 'invalid' }
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > max) {
      await reader.cancel().catch(() => undefined)
      return { ok: false, reason: 'too-large' }
    }
    chunks.push(value)
  }
  const body = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  const form = await new Request(request.url, {
    method: 'POST',
    headers: { 'content-type': request.headers.get('content-type') ?? '' },
    body,
  })
    .formData()
    .catch(() => null)
  return form ? { ok: true, form } : { ok: false, reason: 'invalid' }
}
