import { NextResponse, type NextRequest } from 'next/server'
import { archiveWriter } from '@/lib/archive/writer'
import { sweepAllStaleUploads } from '@/lib/applications/files'
import { isCronAuthorized } from '@/lib/donus/cron-auth'
import { error as logError, info as logInfo } from '@/lib/logging'

/**
 * 온라인 신청서의 접수되지 않은 첨부 정리 (하루 한 번 — vercel.json crons).
 * 신청인이 PDF 를 올리고 보내지 않은 채 떠나면 applications/ 에 남는다. 하루가 지난 것을 지운다 —
 * 접수된 첨부는 received/ 로 옮겨져 있어 건드리지 않는다. 응답·로그에는 개수만 싣는다.
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 120
const SWEEP_BUDGET_MS = 90_000

export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get('authorization')))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const removed = await sweepAllStaleUploads(
      archiveWriter(),
      new Date(),
      Date.now() + SWEEP_BUDGET_MS
    )
    logInfo('[application-files] swept', { removed })
    return NextResponse.json({ ok: true, removed })
  } catch (err) {
    logError('[application-files] failed', err instanceof Error ? err : undefined)
    return NextResponse.json({ error: 'Sweep failed' }, { status: 502 })
  }
}
