import type { ArtistDbRow } from '@/lib/api/artist-mapper'
import type { ArtistRail } from '../../../_components/load-artist-rails'
import { parseArtistCareer } from '../artist-career'
import { artistIntro, toArtistTeaser, toTeaserRail } from '../artist-teaser'

jest.mock('server-only', () => ({}))

const row = {
  id: 'a1',
  name: '작가',
  slug: 'writer',
  bio: null,
  bio_en: null,
  bio_ja: null,
  bio_zh: null,
  awards: [],
  exhibitions: [],
  profile_image: null,
} as unknown as ArtistDbRow

describe('공개 소개(artistIntro)', () => {
  it('연도 없이 한 줄로 적은 학력·경력도 소개로 쓰지 않는다', () => {
    expect(artistIntro('고려대학교 경영대학원 수료')).toBeNull()
    expect(artistIntro('대한민국 동양서예대전 초대작가')).toBeNull()
  })

  it('소개 바로 아래 빈 줄 없이 붙은 경력 줄도 뺀다', () => {
    expect(artistIntro('서예를 오래 익혔다.\n고려대학교 경영대학원 수료')).toBe(
      '서예를 오래 익혔다.'
    )
  })

  it('학력·직함 줄(연도 없음)도 소개로 쓰지 않는다', () => {
    const bio = [
      '미국 George Washington 대학 경영대학원 연수',
      '연세대학교 산업대학원 건축공학 석사',
      '톱밥건축사사무소 대표 건축사',
    ].join('\n')
    expect(artistIntro(bio)).toBeNull()
    expect(toArtistTeaser({ ...row, bio }, []).artist.bio).toBeNull()
  })

  it('학력·직함 낱말이 든 소개 문장은 마침표가 없어도 소개로 둔다', () => {
    expect(artistIntro('어릴 때 학교에서 붓글씨를 배웠습니다')).toBe(
      '어릴 때 학교에서 붓글씨를 배웠습니다'
    )
    expect(artistIntro('대학 시절부터 서예를 익혔다')).toBe('대학 시절부터 서예를 익혔다')
  })

  it('줄을 바꿔 이어 쓴 소개 문장은 두 줄 모두 남긴다', () => {
    const bio = '대학에서 처음 붓을 잡고\n지금도 매일 글씨를 씁니다.'
    expect(artistIntro(bio)).toBe(bio)
  })

  it('학력·직함 낱말 바로 뒤에서 줄을 바꾼 소개 문장도 두 줄 모두 남긴다', () => {
    const bio = '어릴 때 다니던 학교\n근처에서 처음 붓을 잡았습니다.'
    expect(artistIntro(bio)).toBe(bio)
  })

  it('세 줄 이상으로 나뉜 소개 문장도 첫 줄부터 모두 남긴다', () => {
    const bio = '어릴 때 다니던 학교\n옆에 있던 작은 서실\n덕분에 처음 붓을 잡았습니다.'
    expect(artistIntro(bio)).toBe(bio)
  })

  it('서술형으로 적은 수상 이력은 계속 소개에서 뺀다', () => {
    expect(artistIntro('대한민국 동양서예대전에서 특선했다')).toBeNull()
  })

  it('일본어·중국어 소개 문장은 학력 낱말이 있어도 남긴다', () => {
    expect(artistIntro('在大學時開始研習書法')).toBe('在大學時開始研習書法')
    expect(artistIntro('大学で教授に書を学ぶ')).toBe('大学で教授に書を学ぶ')
  })

  it('영어 경력 줄도 소개로 쓰지 않는다', () => {
    expect(artistIntro('2013 National Calligraphy Exhibition — Special Award')).toBeNull()
    expect(artistIntro('Graduated from Korea University')).toBeNull()
    expect(artistIntro('She has practised calligraphy for decades.')).toBe(
      'She has practised calligraphy for decades.'
    )
  })

  it('영어 경력 낱말이 든 산문 문장은 로그인한 화면의 연보로 옮기지 않는다', () => {
    const bio =
      'In 2013, she began experimenting with ink for a special project.\nShe now teaches in Seoul.'
    expect(parseArtistCareer(bio)).toEqual({ paragraphs: [bio], entries: [] })
  })

  it('문장으로 쓴 소개는 그대로 둔다', () => {
    expect(artistIntro('서예를 오래 익혔다.\n\n둘째 문단.')).toBe('서예를 오래 익혔다.')
  })
})

describe('로그인 안내 판정(toArtistTeaser)', () => {
  it('한국어 소개 없이 번역 소개에만 경력이 있어도 가렸다고 알린다', () => {
    const teaser = toArtistTeaser(
      { ...row, bio_ja: '2013年 第10回 東洋書芸大展 特選\n2014年 第11回 東洋書芸大展 入選' },
      []
    )
    expect(teaser.locked?.bio).toBe(true)
    expect(teaser.artist.bio_ja).toBeNull()
  })

  it('영어 경력만 있으면 보내지 않고 가렸다고 알린다', () => {
    const teaser = toArtistTeaser(
      { ...row, bio_en: '2013 National Calligraphy Exhibition — Special Award' },
      []
    )
    expect(teaser.artist.bio_en).toBeNull()
    expect(teaser.locked?.bio).toBe(true)
  })

  it('소개에 섞인 경력 줄을 빼면 가렸다고 알린다', () => {
    const teaser = toArtistTeaser(
      { ...row, bio: '서예를 오래 익혔다.\n고려대학교 경영대학원 수료' },
      []
    )
    expect(teaser.artist.bio).toBe('서예를 오래 익혔다.')
    expect(teaser.locked?.bio).toBe(true)
  })

  it('가린 것이 없으면 안내를 띄우지 않는다', () => {
    expect(toArtistTeaser({ ...row, bio: '서예를 오래 익혔다.' }, []).locked).toBeNull()
  })
})

describe('함께 보는 작가(toTeaserRail)', () => {
  it('카드에 쓰지 않는 소개·수상은 비워서 보낸다', () => {
    const rail = {
      key: 'related',
      labelKey: 'adRelatedTitle',
      href: null,
      items: [
        {
          artist: { id: 'b', name: '이웃', bio: '숨길 소개 전문', awards: ['대상'] },
          cover: null,
        },
      ],
    } as unknown as ArtistRail
    const [item] = toTeaserRail(rail)!.items
    expect(item.artist.bio).toBeNull()
    expect(item.artist.awards).toEqual([])
    expect(item.artist.name).toBe('이웃')
    expect(toTeaserRail(null)).toBeNull()
  })
})
