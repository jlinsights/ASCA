import { commissioningSchema } from '@/lib/applications/commissioning-form'
import { submitCommissioning } from '@/lib/applications/commissioning-submit'
import { applicationRoute } from '@/lib/applications/route-handler'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** 대한민국 동양서예대전 위원 위촉 지원 접수 — 사무국 요약 메일 */
export const POST = applicationRoute({
  name: 'commissioning',
  schema: commissioningSchema,
  honeypot: 'nickname',
  fileField: 'attachmentPath',
  submit: (db, mail, app) => submitCommissioning(db(), mail, app),
})
