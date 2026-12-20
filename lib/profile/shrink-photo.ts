// 브라우저에서 사진을 줄여 보낸다 — 휴대전화 원본(5~10MB)은 서버 요청 한도(4MB)를 넘는다.
// 서버가 다시 인코딩하므로 여기서는 크기만 줄인다. 실패하면 원본을 그대로 돌려주고, 서버가 크기를 다시 본다.

/** 서버 저장 크기(1200px)보다 넉넉하게 — 서버가 한 번 더 줄인다 */
const MAX_EDGE = 2000
const QUALITY = 0.9

/** 서버가 받는 형식만 줄인다 — GIF 처럼 다른 형식을 WebP 로 바꿔 통과시키지 않는다 */
const SHRINKABLE = new Set(['image/jpeg', 'image/png', 'image/webp'])

/** maxEdge — 작품 그림은 서버 저장 크기(2400px)에 맞춰 더 크게 보낸다 */
export async function shrinkPhoto(file: File, maxEdge = MAX_EDGE): Promise<Blob> {
  if (!SHRINKABLE.has(file.type)) return file
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file
  try {
    // imageOrientation 으로 카메라 방향을 픽셀에 반영한다
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    if (scale === 1 && file.size <= 3 * 1024 * 1024) {
      bitmap.close()
      return file
    }
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const context = canvas.getContext('2d')
    if (!context) {
      bitmap.close()
      return file
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    // JPEG 이 아니면(PNG·WebP) 투명 배경이 검게 바뀌지 않게 WebP 로 — WebP 를 못 만드는 브라우저는 PNG 를 준다
    const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp'
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, QUALITY))
    return blob ?? file
  } catch {
    return file
  }
}
