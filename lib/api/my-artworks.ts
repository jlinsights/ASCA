// 작가 본인 작품 올리기 — 같은 출처의 서버 API 만 부른다(브라우저 Supabase 클라이언트로 쓰지 않는다)
import type { ArtworkFieldsInput, MyArtworkList } from '@/lib/artworks/self-upload'

export interface MyArtworksResult {
  data: MyArtworkList | null
  error: { code?: string; status?: number } | null
}

const base = (artistId: string) => `/api/profile/artists/${encodeURIComponent(artistId)}/artworks`

async function request(url: string, init?: RequestInit): Promise<MyArtworksResult> {
  try {
    const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...init })
    const result = await response.json().catch(() => null)
    if (!response.ok || !result?.data)
      return { data: null, error: { code: result?.code, status: response.status } }
    return { data: result.data as MyArtworkList, error: null }
  } catch {
    return { data: null, error: { code: 'PROFILE_UNAVAILABLE' } }
  }
}

function form(fields: ArtworkFieldsInput, file: Blob | null): FormData {
  const body = new FormData()
  body.append('data', JSON.stringify(fields))
  if (file) body.append('file', file, 'artwork')
  return body
}

export function fetchMyArtworks(artistId: string) {
  return request(base(artistId))
}

export function submitMyArtwork(artistId: string, fields: ArtworkFieldsInput, file: Blob) {
  return request(base(artistId), { method: 'POST', body: form(fields, file) })
}

export function updateMyArtwork(
  artistId: string,
  artworkId: string,
  fields: ArtworkFieldsInput,
  file: Blob | null
) {
  return request(`${base(artistId)}/${encodeURIComponent(artworkId)}`, {
    method: 'PATCH',
    body: form(fields, file),
  })
}

export function withdrawMyArtwork(artistId: string, artworkId: string) {
  return request(`${base(artistId)}/${encodeURIComponent(artworkId)}`, { method: 'DELETE' })
}
