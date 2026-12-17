import type { ArtistDbRow } from '@/lib/api/artist-mapper'
import { isFounder } from '@/lib/content/founder'
import { isCareerItem, parseArtistCareer } from './artist-career'
import type { ArtistRail } from '../../_components/load-artist-rails'
import type { ArtistWork } from './artist-works'

/** 로그인하지 않은 방문자에게 가린 것 — 화면은 개수만 보여 주고 내용은 보내지 않는다 */
export interface ArtistLocked {
  works: number
  career: number
  portrait: boolean
  /** 소개가 첫 문단 뒤로 더 있다(어느 언어든) */
  bio: boolean
}

export interface ArtistTeaser {
  artist: ArtistDbRow
  works: ArtistWork[]
  /** 가릴 것이 없으면 null — 안내 구역을 띄우지 않는다 */
  locked: ArtistLocked | null
}

/**
 * 문단의 줄에서 경력 항목을 뺀다 — 아래 줄부터 판정해, 학력·직함 끝말로 끝난 줄이 소개 문장으로
 * 이어지는지(다음 줄이 남는지)를 넘긴다. 여러 줄로 나뉜 한 문장이 중간부터 시작하지 않게.
 */
function withoutCareerItems(lines: string[]): string[] {
  return lines.reduceRight<{ kept: string[]; nextIsCareer: boolean }>(
    ({ kept, nextIsCareer }, line) => {
      const career = isCareerItem(line, nextIsCareer)
      return { kept: career ? kept : [line, ...kept], nextIsCareer: career }
    },
    { kept: [], nextIsCareer: true }
  ).kept
}

/**
 * 소개 문단 — 경력 줄은 한 줄씩 뺀다. 소개 바로 아래 빈 줄 없이 붙은 경력도, 경력 한 줄을
 * 문단으로 되돌린 것(parseArtistCareer)도 남기지 않는다.
 */
function introParagraphs(bio: string | null | undefined): string[] {
  return parseArtistCareer(bio)
    .paragraphs.map(paragraph =>
      withoutCareerItems(
        paragraph
          .split('\n')
          .map(line => line.trim())
          .filter(Boolean)
      ).join('\n')
    )
    .filter(Boolean)
}

/** 소개 글의 첫 문단만 — 경력 연보 줄은 넣지 않는다 */
export function artistIntro(bio: string | null | undefined): string | null {
  return introParagraphs(bio)[0] || null
}

/**
 * 공개용 첫 문단 말고 남는 글이 있는가 — 둘째 문단이나 경력 한 줄.
 * 번역 소개는 경력 건수에 들어가지 않으므로(건수는 한국어 bio 로 센다) 연보 줄도 가린 글로 본다.
 */
function bioCut(bio: string | null | undefined, countEntries: boolean): boolean {
  const parsed = parseArtistCareer(bio)
  const lines = parsed.paragraphs
    .flatMap(paragraph => paragraph.split('\n'))
    .filter(line => line.trim()).length
  const entries = countEntries ? parsed.entries.length : 0
  const shown = artistIntro(bio)?.split('\n').length ?? 0
  return lines + entries > shown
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
    // 창립자는 프로필 사진 대신 작업실 사진을 띠에 쓴다 — 그것도 사진이다
    portrait: Boolean(artist.profile_image) || isFounder(artist.slug),
    bio:
      bioCut(artist.bio, false) ||
      [artist.bio_en, artist.bio_ja, artist.bio_zh].some(text => bioCut(text, true)),
  }
  const hidden = locked.works > 0 || locked.career > 0 || locked.portrait || locked.bio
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

/** 로그인하지 않은 방문자에게 보내는 함께 보는 작가 — 카드에 쓰지 않는 소개·수상은 비운다 */
export function toTeaserRail(rail: ArtistRail | null): ArtistRail | null {
  if (!rail) return null
  return {
    ...rail,
    items: rail.items.map(item => ({ ...item, artist: { ...item.artist, bio: null, awards: [] } })),
  }
}
