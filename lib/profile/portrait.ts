/** Only paths created by the self-service uploader use the protected image route. */
export const PORTRAIT_BUCKET = 'artist-profile-images'
export function isMemberPortrait(id: string, path: string | null | undefined): path is string {
  return !!path && new RegExp(`^member-portraits/${id}/[a-f0-9-]{36}\\.webp$`).test(path)
}
export function artistPortrait(
  row: { id: string; profile_image?: string | null; profile_image_path?: string | null },
  privateView = false
): string | null {
  if (isMemberPortrait(row.id, row.profile_image_path)) {
    const base = privateView ? '/api/profile/artists' : '/api/artists'
    return `${base}/${row.id}/portrait?v=${row.profile_image_path.split('/').pop()}`
  }
  return row.profile_image ?? null
}

/** The Next image cache must never retain a portrait after its artist is hidden. */
export function isProtectedPortraitUrl(value: string): boolean {
  try {
    let path = new URL(value, 'https://local.invalid').pathname
    for (let i = 0; i < 4; i++) {
      const decoded = decodeURIComponent(path)
      if (decoded === path) break
      path = decoded
    }
    return /^\/api\/(?:profile\/)?artists\/[^/]+\/portrait(?:\/|$)/i.test(path.replace(/\\/g, '/'))
  } catch {
    return true
  }
}
