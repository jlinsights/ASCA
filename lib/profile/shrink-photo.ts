// 브라우저에서 사진을 줄여 보낸다 — 휴대전화 원본(5~10MB)은 서버 요청 한도(4MB)를 넘는다.
// 서버가 다시 인코딩하므로 여기서는 크기만 줄인다. 실패하면 원본을 그대로 돌려주고, 서버가 크기를 다시 본다.

/** 서버 저장 크기(1200px)보다 넉넉하게 — 서버가 한 번 더 줄인다 */
const MAX_EDGE = 2000
const QUALITY = 0.9

export async function shrinkPhoto(file: File): Promise<Blob> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file
  try {
    // imageOrientation 으로 카메라 방향을 픽셀에 반영한다
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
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
    const blob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(resolve, 'image/jpeg', QUALITY)
    )
    return blob ?? file
  } catch {
    return file
  }
}
