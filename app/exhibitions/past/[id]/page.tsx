import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { defaultSEO } from '@/lib/seo-constants'
import {
  EXHIBITION_RECORD_IDS,
  exhibitionRecordHref,
  hasExhibitionRecord,
} from '@/lib/exhibitions/record-ids'
import { localizeMetadata, requestLanguage } from '@/lib/seo/localized-metadata'
import { ExhibitionRecordDetail } from '../_components/exhibition-record-detail'
import { loadRecordWorks } from '../_data/load-record-works'
import { recordPageCopy } from '../_data/record-page-copy'

// 회차 기록은 연혁 id 로만 연다. 목록에 없는 주소는 404
export const dynamicParams = false
// 사이트에 등록된 작품 목록은 하루에 한 번 다시 읽는다
export const revalidate = 86400

export function generateStaticParams(): { id: string }[] {
  return EXHIBITION_RECORD_IDS.map(id => ({ id }))
}

interface RecordPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: RecordPageProps): Promise<Metadata> {
  const { id } = await params
  const ko = recordPageCopy(id, 'ko')
  if (!ko) return {}
  const path = exhibitionRecordHref(id)
  const base: Metadata = {
    title: `${ko.title} | 동양서예협회`,
    description: ko.description,
    alternates: { canonical: path },
    openGraph: {
      title: `${ko.title} | 동양서예협회`,
      description: ko.description,
      images: [defaultSEO.image],
    },
  }
  const language = await requestLanguage()
  return localizeMetadata(
    base,
    path,
    language,
    language === 'ko' ? undefined : recordPageCopy(id, language)
  )
}

export default async function ExhibitionRecordPage({ params }: RecordPageProps) {
  const { id } = await params
  if (!hasExhibitionRecord(id) || !recordPageCopy(id, 'ko')) notFound()
  const works = await loadRecordWorks(id)
  return <ExhibitionRecordDetail recordId={id} works={works} />
}
