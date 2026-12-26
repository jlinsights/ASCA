import { Metadata } from 'next'
import { LayoutFooter } from '@/components/layout/layout-footer'
import { historyEvents } from '@/app/history/_data/history-events'
import blogPosts from '@/lib/data/blog-posts.json'
import { getHomeStats, getLatestPosts } from '@/components/home/home-data'
import { getPosterExhibitions } from '@/components/home/home-posters'
import { HomeHero } from '@/components/home/home-hero'
import { HomeContest } from '@/components/home/home-contest'
import { HomeIntro } from '@/components/home/home-intro'
import { HomeQuickLinks } from '@/components/home/home-quick-links'
import { HomeExhibitions } from '@/components/home/home-exhibitions'
import { HomeJournal } from '@/components/home/home-journal'
import { HomeJoin } from '@/components/home/home-join'
import { contestPhase } from '@/app/contests/_components/contest-23-data'
import { localizedPageMetadata } from '@/lib/seo/localized-metadata'
import { defaultSEO } from '@/lib/seo-constants'
import '@/components/home/home.css'
import '@/components/home/home-sections.css'

const HOME_DESCRIPTION =
  '사단법인 동양서예협회(ASCA)는 한국·중국·일본을 잇는 동양 서예의 전통을 이어 가는 예술문화단체입니다. 대한민국 동양서예대전 공모와 전시, 추천·초대작가 선정, 서예 강좌를 안내합니다.'

const metadata: Metadata = {
  // 협회명만 두면 대전 이름으로 찾는 사람에게 홈이 걸리지 않는다
  title: '사단법인 동양서예협회 | 대한민국 동양서예대전',
  // 검색 결과 요약에 쓰인다 — 협회가 무엇이고 무엇을 하는지(대전·작가·강좌)를 한 번에 알 수 있게
  description: HOME_DESCRIPTION,
  // 홈에만 단다(레이아웃에 두면 모든 페이지가 홈의 사본이라고 알린다 — lib/seo.ts 주석).
  // 옛 Webflow 홈도 canonical 이 https://orientalcalligraphy.org/ 였다
  alternates: { canonical: '/' },
  openGraph: {
    title: '사단법인 동양서예협회 | 대한민국 동양서예대전',
    description: HOME_DESCRIPTION,
    url: '/',
    // openGraph 를 달면 루트 레이아웃의 공유 이미지까지 통째로 바뀐다 — 사이트 기본 이미지를 직접 단다
    images: [{ url: defaultSEO.image, width: 1200, height: 630, alt: defaultSEO.siteName }],
  },
}

// 홈 콘텐츠는 저장소의 연혁·블로그 기록에서 서버에서 계산해 넘긴다.
// (Supabase CMS 프로젝트가 복구 불가 상태라 CMS 의존 섹션은 두지 않는다.)
// '제23회 접수 중·심사 중·전시 중' 줄이 날짜에 따라 바뀌므로 한 시간마다 다시 만든다
export const revalidate = 3600

const LATEST_POSTS = 4

export default function Home() {
  const stats = getHomeStats(historyEvents)
  const exhibitions = getPosterExhibitions(historyEvents)
  const posts = getLatestPosts(blogPosts, LATEST_POSTS)
  const phase = contestPhase(new Date())

  return (
    <div className='asca-home min-h-screen'>
      {/* 밝은 한지색과 짙은 남색을 섹션마다 번갈아 둔다 */}
      <HomeHero contestPhase={phase} />
      <HomeContest initialPhase={phase} />
      <HomeIntro stats={stats} />
      <HomeQuickLinks />
      <HomeExhibitions exhibitions={exhibitions} />
      <HomeJournal posts={posts} />
      <HomeJoin />
      <LayoutFooter />
    </div>
  )
}

// 언어 주소(/en·/ja·/zh)는 제목·설명·canonical·hreflang 을 그 언어로 바꾼다
export const generateMetadata = localizedPageMetadata('/', metadata)
