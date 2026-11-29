/** Public display only; never rewrites the artist's registered name. */
type ArtistNames = {
  name: string
  nationality?: string | null
  nameJa?: string | null
  nameZh?: string | null
}

const JAPAN = new Set(['日本', '일본', 'japan', 'jp', 'jpn'])
const CHINA = new Set(['中國', '中国', '중국', 'china', 'cn', 'chn'])
const HAN = /\p{Script=Han}/u
const HANGUL = /\p{Script=Hangul}/u

export function artistNativeCountry(nationality: string | null | undefined): 'ja' | 'zh' | null {
  const country = nationality?.trim().toLowerCase() ?? ''
  return JAPAN.has(country) ? 'ja' : CHINA.has(country) ? 'zh' : null
}

/** A recorded native Han name for Japan/China; null when no suitable name is stored. */
export function artistNativeHanName(artist: ArtistNames): string | null {
  const country = artistNativeCountry(artist.nationality)
  const candidates =
    country === 'ja' ? [artist.nameJa, artist.nameZh] : country === 'zh' ? [artist.nameZh] : []
  return (
    candidates
      .map(value => value?.trim())
      .find(value => value && HAN.test(value) && !HANGUL.test(value)) || null
  )
}

export function artistNativeName(artist: ArtistNames): string {
  return artistNativeHanName(artist) ?? artist.name
}
