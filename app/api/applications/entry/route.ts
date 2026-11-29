import { entrySchema } from '@/lib/applications/entry-form'
import { submitEntry } from '@/lib/applications/entry-submit'
import { applicationRoute } from '@/lib/applications/route-handler'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** 대한민국 동양서예대전 출품원서 접수 — 사무국 요약 메일 */
export const POST = applicationRoute({
  name: 'entry',
  schema: entrySchema,
  honeypot: 'nickname',
  fileField: 'works',
  submit: (_db, mail, app) => submitEntry(mail, app),
})
