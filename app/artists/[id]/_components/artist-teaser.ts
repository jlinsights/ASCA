import type { ArtistDbRow } from '@/lib/api/artist-mapper'
import { parseArtistCareer } from './artist-career'
import type { ArtistWork } from './artist-works'

/** 로그인하지 않은 방문자에게 가린 것 — 화면은 개수만 보여 주고 내용은 보내지 않는다 */
export interface ArtistLocked {
  works: number
  career: number
  portrait: boolean
}

export interface ArtistTeaser {
  artist: ArtistDbRow
  works: ArtistWork[]
  /** 가릴 것이 없으면 null — 안내 구역을 띄우지 않는다 */
  locked: ArtistLocked | null
}

/** 소개 글의 첫 문단만 — 경력 연보 줄은 넣지 않는다 */
export function artistIntro(bio: string | null | undefined): string | null {
  return parseArtistCareer(bio).paragraphs[0]?.trim() || null
}

/**
 * 로그인하지 않은 방문자용 작가 — 이름·아호·등급·소개 첫 문단만 남긴다.
 * 사진·경력 연보·수상·전시·작품은 클라이언트로 보내지 않는다(화면에서 숨기는 것만으로는 HTML 에 남는다).
 */
export function toArtistTeaser(artist: ArtistDbRow, works: ArtistWork[]): ArtistTeaser {
  const career = parseArtistCareer(artist.bio, {
    awards: artist.awards,
    exhibitions: artist.exhibitions,
  })
  const locked: ArtistLocked = {
    works: works.length,
    career: career.entries.length,
    portrait: Boolean(artist.profile_image),
  }
  const hidden = locked.works > 0 || locked.career > 0 || locked.portrait
  return {
    artist: {
      ...artist,
      bio: artistIntro(artist.bio),
      bio_en: artistIntro(artist.bio_en),
      bio_ja: artistIntro(artist.bio_ja),
      bio_zh: artistIntro(artist.bio_zh),
      awards: [],
      exhibitions: [],
      profile_image: null,
    },
    works: [],
    locked: hidden ? locked : null,
  }
}
