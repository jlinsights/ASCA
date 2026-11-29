'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAccount } from '@/components/auth/session-provider'
import { MemberHelp } from '@/components/auth/member-help'
import { useLanguage } from '@/contexts/language-context'
import Link from 'next/link'
import { Calendar, FileText, Award, Eye, Trash2 } from 'lucide-react'
import { LayoutFooter } from '@/components/layout/layout-footer'
import { PageHero } from '@/components/layout/page-hero'
import { PAGE_HERO_MARKS } from '@/components/layout/page-hero-marks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { fetchMyApplications, withdrawApplication } from '@/lib/api/contests'
import {
  ContestApplicationWithDetails,
  APPLICATION_STATUS_LABELS,
  getApplicationStatusColor,
} from '@/lib/types/contest-new-legacy'

export default function MyApplicationsPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user: account, error: authError, refresh } = useAccount()
  const { t } = useLanguage()
  // 계정과 연결된 작가 전부를 묶은 키 — 계정이 바뀐 뒤 늦게 온 응답·철회 결과를 버린다
  const accountKey = `${account?.id ?? ''}:${account?.artistIds.join(',') ?? ''}`
  const currentKey = useRef(accountKey)
  currentKey.current = accountKey
  const [loadedKey, setLoadedKey] = useState('')
  const [applications, setApplications] = useState<ContestApplicationWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    setDeleteId(null)
    setDeleting(false)
    if (!isLoaded || authError) return
    // 로그인하지 않았을 때만 로그인으로 보낸다. 이동하는 동안에는 신청 화면을 그리지 않는다
    if (!isSignedIn) {
      setLoading(true)
      router.replace('/sign-in?next=/profile/applications')
      return
    }
    // 로그인했지만 작가가 연결되지 않은 회원 — 로그인으로 되돌리지 않고 연결 방법을 안내한다
    if (!account?.artistIds.length) {
      setApplications([])
      setError(null)
      setLoading(false)
      setLoadedKey(accountKey)
      return
    }
    let active = true
    setLoading(true)
    setError(null)
    void Promise.all(account.artistIds.map(id => fetchMyApplications(id)))
      .then(results => {
        if (!active) return
        if (results.some(result => result.error)) throw new Error('fetch failed')
        setApplications([
          ...new Map(
            results.flatMap(result => result.data ?? []).map(item => [item.id, item])
          ).values(),
        ])
      })
      .catch(() => {
        // 조회 오류는 로그인 문제가 아니다 — 이 화면에서 다시 시도하게 한다
        if (active) setError('신청 내역을 불러오는데 실패했습니다. 잠시 후 다시 확인해 주세요.')
      })
      .finally(() => {
        if (active) {
          setLoading(false)
          setLoadedKey(accountKey)
        }
      })
    return () => {
      active = false
    }
    // accountKey 가 계정과 연결된 작가 전부를 담는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn, authError, accountKey, router, attempt])

  const handleWithdraw = async () => {
    if (!deleteId || !isSignedIn || !account?.artistIds.length || loadedKey !== accountKey) return
    const requestKey = accountKey

    try {
      setDeleting(true)
      const { error: withdrawError } = await withdrawApplication(deleteId)
      if (requestKey !== currentKey.current) return
      if (withdrawError) {
        throw new Error('신청 철회에 실패했습니다.')
      }

      // Remove from list
      setApplications(applications.filter(app => app.id !== deleteId))
      setDeleteId(null)
    } catch (err) {
      if (requestKey !== currentKey.current) return
      alert(err instanceof Error ? err.message : '오류가 발생했습니다.')
    } finally {
      if (requestKey === currentKey.current) setDeleting(false)
    }
  }

  const formatDate = (date: string | Date) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    return dateObj.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  if (authError)
    return (
      <main className='container py-12 space-y-6 [--shell-max:56rem]'>
        <p role='alert'>{t('authNativeSessionError')}</p>
        <Button className='min-h-12' onClick={() => void refresh()}>
          {t('authNativeRetry')}
        </Button>
        <MemberHelp />
      </main>
    )

  // 인증 확인·로그인 이동 중에는 신청 통계(빈 0건 포함)를 그리지 않는다
  if (!isLoaded || !isSignedIn || loading || loadedKey !== accountKey) {
    return (
      <div className='min-h-screen bg-transparent'>
        <div className='container py-8'>
          <div className='flex items-center justify-center py-12'>
            <div className='animate-spin rounded-full h-12 w-12 border-2 border-celadon-green border-t-transparent'></div>
          </div>
        </div>
        <LayoutFooter />
      </div>
    )
  }

  if (error)
    return (
      <div className='min-h-screen flex flex-col'>
        <main className='container flex-1 py-12 space-y-6 [--shell-max:56rem]'>
          <h1 className='font-serif text-3xl'>{t('siteContestMine')}</h1>
          <Alert variant='destructive'>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button className='min-h-12' onClick={() => setAttempt(value => value + 1)}>
            {t('authNativeRetry')}
          </Button>
          <MemberHelp />
        </main>
        <LayoutFooter />
      </div>
    )

  if (!account?.artistIds.length)
    return (
      <div className='min-h-screen flex flex-col'>
        <main className='container flex-1 py-12 space-y-6 [--shell-max:56rem]'>
          <h1 className='font-serif text-3xl'>{t('siteContestMine')}</h1>
          <p className='text-lg leading-relaxed'>{t('authNativeUnlinked')}</p>
          <Button asChild className='min-h-12 text-lg'>
            <Link href='/profile'>{t('claimTitle')}</Link>
          </Button>
          <MemberHelp />
        </main>
        <LayoutFooter />
      </div>
    )

  return (
    <div className='min-h-screen bg-transparent'>
      <PageHero
        {...PAGE_HERO_MARKS.myApplications}
        title='내 공모전 신청'
        lede='공모전 신청 내역을 확인하고 관리하세요'
      />
      <div className='container py-8 [--shell-max:72rem]'>
        {/* Statistics */}
        <div className='grid grid-cols-2 md:grid-cols-4 gap-4 mb-8'>
          <Card>
            <CardContent className='p-4 text-center'>
              <FileText className='w-6 h-6 mx-auto mb-2 text-muted-foreground' />
              <div className='text-2xl font-bold text-foreground'>{applications.length}</div>
              <div className='text-sm text-muted-foreground'>총 신청</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className='p-4 text-center'>
              <Eye className='w-6 h-6 mx-auto mb-2 text-info dark:text-navy-300' />
              <div className='text-2xl font-bold text-foreground'>
                {applications.filter(a => a.status === 'under_review').length}
              </div>
              <div className='text-sm text-muted-foreground'>검토중</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className='p-4 text-center'>
              <Award className='w-6 h-6 mx-auto mb-2 text-celadon-green' />
              <div className='text-2xl font-bold text-foreground'>
                {applications.filter(a => a.status === 'accepted').length}
              </div>
              <div className='text-sm text-muted-foreground'>승인됨</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className='p-4 text-center'>
              <Award className='w-6 h-6 mx-auto mb-2 text-temple-gold' />
              <div className='text-2xl font-bold text-foreground'>
                {applications.filter(a => a.status === 'winner').length}
              </div>
              <div className='text-sm text-muted-foreground'>수상</div>
            </CardContent>
          </Card>
        </div>

        {/* Applications List */}
        {applications.length === 0 ? (
          <Card>
            <CardContent className='p-12 text-center'>
              <FileText className='w-16 h-16 mx-auto mb-4 text-muted-foreground/50' />
              <h3 className='text-lg font-semibold text-foreground mb-2'>신청 내역이 없습니다</h3>
              <p className='text-muted-foreground mb-6'>
                공모전에 지원하여 여러분의 작품을 선보이세요
              </p>
              <Link href='/contests'>
                <Button className='bg-celadon-green hover:bg-celadon-green/90'>
                  공모전 둘러보기
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className='space-y-4'>
            {applications.map(application => (
              <Card key={application.id} className='hover:shadow-md transition-shadow'>
                <CardHeader>
                  <div className='flex items-start justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center gap-3 mb-2'>
                        <Badge className={getApplicationStatusColor(application.status)}>
                          {APPLICATION_STATUS_LABELS[application.status]?.ko}
                        </Badge>
                        {application.applicationNumber && (
                          <span className='text-sm text-muted-foreground'>
                            #{application.applicationNumber}
                          </span>
                        )}
                      </div>
                      <CardTitle className='text-xl font-serif'>
                        <Link
                          href={`/contests/${application.contestId}`}
                          className='hover:text-celadon-green transition-colors'
                        >
                          {application.contest?.title || '공모전'}
                        </Link>
                      </CardTitle>
                    </div>
                    {application.status === 'submitted' && (
                      <Button
                        variant='ghost'
                        size='sm'
                        onClick={() => setDeleteId(application.id)}
                        className='text-scholar-red hover:text-scholar-red/80'
                      >
                        <Trash2 className='w-4 h-4' />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className='grid md:grid-cols-2 gap-4'>
                    <div className='space-y-2 text-sm'>
                      <div className='flex items-center gap-2 text-muted-foreground'>
                        <Calendar className='w-4 h-4' />
                        <span>신청일: {formatDate(application.submittedAt)}</span>
                      </div>
                      <div className='flex items-center gap-2 text-muted-foreground'>
                        <FileText className='w-4 h-4' />
                        <span>제출 작품: {application.artworkIds.length}개</span>
                      </div>
                      {application.paymentStatus && (
                        <div className='flex items-center gap-2 text-muted-foreground'>
                          <span>
                            결제:{' '}
                            {application.paymentStatus === 'completed'
                              ? '완료'
                              : application.paymentStatus === 'waived'
                                ? '면제'
                                : '대기중'}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className='space-y-2'>
                      {application.result && (
                        <div className='p-3 bg-celadon-green/10 rounded-lg'>
                          <p className='text-sm font-semibold text-foreground mb-1'>심사 결과</p>
                          <p className='text-sm text-muted-foreground'>{application.result}</p>
                        </div>
                      )}
                      {application.judgeNotes && (
                        <div className='p-3 bg-muted rounded-lg'>
                          <p className='text-sm font-semibold text-foreground mb-1'>심사 의견</p>
                          <p className='text-sm text-muted-foreground'>{application.judgeNotes}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className='flex items-center gap-3 mt-4 pt-4 border-t'>
                    <Link href={`/contests/${application.contestId}`}>
                      <Button variant='outline' size='sm'>
                        공모전 보기
                      </Button>
                    </Link>
                    {application.artistStatement && (
                      <Button variant='ghost' size='sm'>
                        작가 노트 보기
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <LayoutFooter />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>신청을 철회하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              이 작업은 되돌릴 수 없습니다. 신청서가 영구적으로 삭제됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleWithdraw}
              disabled={deleting}
              className='bg-scholar-red hover:bg-scholar-red/90'
            >
              {deleting ? '처리중...' : '철회하기'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
