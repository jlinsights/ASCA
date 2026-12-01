import { NextResponse, type NextRequest } from 'next/server'
import { archiveWriter } from '@/lib/archive/writer'
import { sweepAllExpiredReceived, sweepAllStaleUploads } from '@/lib/applications/files'
import { deleteExpiredWebApplications } from '@/lib/applications/recommended-submit'
import { isCronAuthorized } from '@/lib/donus/cron-auth'
import { error as logError, info as logInfo } from '@/lib/logging'

/**
 * 온라인 신청서의 접수되지 않은 첨부 정리 (하루 한 번 — vercel.json crons).
 * 신청인이 PDF 를 올리고 보내지 않은 채 떠나면 applications/ 에 남는다. 하루가 지난 것을 지운다.
 * 보유기간(접수일로부터 1년, 개인정보처리방침 제7조)이 지나면 접수 첨부(received/)와 온라인 신청 행도 지운다.
 * 응답·로그에는 개수만 싣는다.
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 120
/** 정리마다 따로 쓰는 시간 — 미접수 정리가 길어져도 보유기간 정리가 굶지 않게 */
const SWEEP_BUDGET_MS = 45_000

export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get('authorization')))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const db = archiveWriter()
    const now = new Date()
    const removed = await sweepAllStaleUploads(db, now, Date.now() + SWEEP_BUDGET_MS)
    const expired = await sweepAllExpiredReceived(db, now, Date.now() + SWEEP_BUDGET_MS)
    const records = await deleteExpiredWebApplications(db, now)
    logInfo('[application-files] swept', { removed, expired, records })
    return NextResponse.json({ ok: true, removed, expired, records })
  } catch (err) {
    logError('[application-files] failed', err instanceof Error ? err : undefined)
    return NextResponse.json({ error: 'Sweep failed' }, { status: 502 })
  }
}
