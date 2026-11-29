import { recommendedSchema } from '@/lib/applications/recommended-form'
import { submitRecommended } from '@/lib/applications/recommended-submit'
import { applicationRoute } from '@/lib/applications/route-handler'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** 추천·초대작가 온라인 신청 접수 — 신청함 저장 + 사무국 요약 메일 */
export const POST = applicationRoute({
  name: 'recommended',
  schema: recommendedSchema,
  honeypot: 'website',
  fileField: 'portfolioPath',
  submit: (db, mail, app) => submitRecommended(db(), mail, app),
})
