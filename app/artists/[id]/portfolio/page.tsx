import { Suspense } from 'react'
import { notFound, redirect } from 'next/navigation'
import { getArtist, parseArtistKey } from '@/lib/api/artists'
import { PortfolioClient } from './portfolio-client'
import { signedIn } from '../_components/signed-in'

export default async function ArtistPortfolioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const key = parseArtistKey(id)
  if (key.kind === 'invalid') notFound()
  // 포트폴리오는 작품 모음이라 로그인한 이용자에게만 — 로그인 뒤 이 주소로 돌아온다(작가 상세의 로그인 안내와 같은 정책).
  // 없는 작가 주소면 로그인을 권하지 않고 바로 404
  if (!(await signedIn())) {
    if (!(await getArtist(key.value))) notFound()
    redirect(`/sign-in?next=${encodeURIComponent(`/artists/${id}/portfolio`)}`)
  }
  // /artists/<slug>/portfolio 도 받는다 — 포트폴리오 조회는 uuid 로만 하므로 slug 면 먼저 id 로 바꾼다
  let artistId = key.kind === 'id' ? key.value : null
  if (key.kind === 'slug') artistId = (await getArtist(key.value))?.id ?? null
  if (!artistId) notFound()

  return (
    <Suspense
      fallback={<div className='min-h-screen flex items-center justify-center'>Loading...</div>}
    >
      <PortfolioClient artistId={artistId} />
    </Suspense>
  )
}
