// 새 Storage 경로와 기존 images.main.url을 화면용 URL로 통일한다.
// 비공개 Google Drive 링크는 로그인 페이지이므로 이미지로 사용하지 않는다.
const UNSERVABLE_HOSTS = ['drive.google.com', 'docs.google.com']

function mainOf(images: unknown): Record<string, unknown> | null {
  if (!images || typeof images !== 'object') return null
  const main = (images as { main?: unknown }).main
  return main && typeof main === 'object' ? (main as Record<string, unknown>) : null
}

/** artwork-images 버킷의 객체 경로를 공개 주소로 바꾼다. 다른 버킷·이상한 경로면 null */
function storageUrl(path: unknown, bucket: unknown): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (
    !base ||
    typeof path !== 'string' ||
    (bucket !== undefined && bucket !== 'artwork-images') ||
    !path.split('/').every(part => part && part !== '.' && part !== '..')
  ) {
    return null
  }
  return `${base.replace(/\/$/, '')}/storage/v1/object/public/artwork-images/${path.split('/').map(encodeURIComponent).join('/')}`
}

export function artworkImageUrl(images: unknown): string | null {
  const main = mainOf(images)
  if (main) {
    const stored = storageUrl(main.path, main.bucket)
    if (stored) return stored
  }
  const url = main?.url
  if (typeof url === 'string' && (url.startsWith('/images/') || url === '/placeholder.svg')) {
    return url.split('/').includes('..') ? null : url
  }
  if (typeof url !== 'string' || !/^https?:\/\//.test(url)) return null
  try {
    const host = new URL(url).hostname
    return UNSERVABLE_HOSTS.includes(host) ? null : url
  } catch {
    return null
  }
}

/**
 * 카드·목록용 작은 이미지. images.main.thumbnailPath 가 있으면 그 주소, 없으면 원본(artworkImageUrl).
 * 이미지 최적화가 꺼져 있어(next.config.js images.unoptimized) 원본(최대 2400px)이 카드에 그대로 나갔다.
 * 썸네일은 scripts/make-artwork-thumbnails.mjs 가 만든다. 상세·라이트박스는 계속 원본을 쓴다.
 */
export function artworkThumbUrl(images: unknown): string | null {
  const main = mainOf(images)
  if (main && main.thumbnailPath !== undefined) {
    const thumb = storageUrl(main.thumbnailPath, main.bucket)
    if (thumb) return thumb
  }
  return artworkImageUrl(images)
}
