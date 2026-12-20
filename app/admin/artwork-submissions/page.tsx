'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

interface Submission {
  id: string
  submittedAt: string
  submitterEmail: string | null
  title: string
  titleHanja: string | null
  titleEn: string | null
  style: string | null
  year: number | null
  width: number | null
  height: number | null
  description: string | null
  imageUrl: string | null
  thumbUrl: string | null
  artist: { id: string; name: string; name_zh: string | null; visibility: string } | null
}

const FAILURES: Record<string, string> = {
  NOT_EDITABLE: '이미 처리된 작품입니다. 목록을 새로 불러왔습니다.',
  NOT_FOUND: '작품을 찾을 수 없습니다. 작가가 거두었을 수 있습니다.',
  ARTIST_NOT_PUBLIC:
    '작가 페이지가 공개 상태가 아니라 승인하지 않았습니다. 돌려보내거나 작가 공개 후 승인해 주세요.',
  REVIEWER_NOT_ALLOWED: '관리자 권한을 확인해 주세요.',
  INVALID_ACTION: '돌려보내는 사유를 적어 주세요(1,000자 이내).',
}

const kst = (value: string) =>
  new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))

function SubmissionCard({
  submission,
  busy,
  onApprove,
  onReturn,
}: {
  submission: Submission
  busy: boolean
  onApprove: (submission: Submission) => void
  onReturn: (submission: Submission, note: string) => void
}) {
  const [returning, setReturning] = useState(false)
  const [note, setNote] = useState('')
  const name = submission.artist?.name ?? '(작가 확인 불가)'
  const size =
    submission.width && submission.height ? `${submission.width}×${submission.height}cm` : null
  const notPublic = submission.artist?.visibility !== 'public'
  return (
    <article
      className='space-y-4 rounded-lg border p-4'
      aria-label={`${name} · ${submission.title}`}
    >
      <header className='flex flex-wrap items-baseline justify-between gap-2'>
        <h2 className='text-lg font-semibold'>
          {submission.title}
          {submission.titleHanja && (
            <span lang='zh-Hant' className='ml-2 text-sm font-normal text-muted-foreground'>
              {submission.titleHanja}
            </span>
          )}
        </h2>
        <p className='text-xs text-muted-foreground'>
          <time dateTime={submission.submittedAt}>{kst(submission.submittedAt)}</time>
          {' · '}
          {submission.submitterEmail ?? '(계정 확인 불가)'}
        </p>
      </header>
      <div className='flex flex-wrap gap-4'>
        {submission.imageUrl ? (
          <a href={submission.imageUrl} target='_blank' rel='noreferrer' title='원본 크게 보기'>
            {/* eslint-disable-next-line @next/next/no-img-element -- 몇 분짜리 비공개 주소의 미리 보기 */}
            <img
              src={submission.thumbUrl ?? submission.imageUrl}
              alt={submission.title}
              referrerPolicy='no-referrer'
              className='h-64 w-auto max-w-[16rem] rounded border bg-muted object-contain'
            />
          </a>
        ) : (
          <p className='text-sm text-muted-foreground'>(그림을 불러오지 못했습니다)</p>
        )}
        <dl className='min-w-[14rem] flex-1 space-y-1 text-sm'>
          <div>
            <dt className='inline font-medium'>작가: </dt>
            <dd className='inline'>
              {submission.artist && !notPublic ? (
                <Link
                  href={`/artists/${submission.artist.id}`}
                  className='underline'
                  target='_blank'
                >
                  {name}
                </Link>
              ) : (
                name
              )}
              {notPublic && <span className='ml-2 text-destructive'>(작가 페이지 비공개)</span>}
            </dd>
          </div>
          {submission.titleEn && (
            <div>
              <dt className='inline font-medium'>영문 제목: </dt>
              <dd className='inline'>{submission.titleEn}</dd>
            </div>
          )}
          <div>
            <dt className='inline font-medium'>서체·연도·크기: </dt>
            <dd className='inline'>
              {[submission.style, submission.year, size].filter(Boolean).join(' · ') || '-'}
            </dd>
          </div>
          {submission.description && (
            <div>
              <dt className='font-medium'>설명</dt>
              <dd className='mt-1 max-h-40 overflow-auto whitespace-pre-line rounded bg-muted px-2 py-1'>
                {submission.description}
              </dd>
            </div>
          )}
        </dl>
      </div>
      {returning ? (
        <div className='space-y-2'>
          <label htmlFor={`return-${submission.id}`} className='text-sm font-medium'>
            돌려보내는 사유 (작가에게 그대로 보입니다)
          </label>
          <Textarea
            id={`return-${submission.id}`}
            value={note}
            onChange={event => setNote(event.target.value)}
            maxLength={1000}
            rows={3}
          />
          <div className='flex flex-wrap gap-2'>
            <Button
              size='sm'
              variant='outline'
              disabled={busy || !note.trim()}
              onClick={() => onReturn(submission, note)}
            >
              사유와 함께 돌려보내기
            </Button>
            <Button size='sm' variant='ghost' disabled={busy} onClick={() => setReturning(false)}>
              취소
            </Button>
          </div>
        </div>
      ) : (
        <div className='flex flex-wrap gap-2'>
          <Button size='sm' disabled={busy || notPublic} onClick={() => onApprove(submission)}>
            승인하고 공개
          </Button>
          <Button size='sm' variant='outline' disabled={busy} onClick={() => setReturning(true)}>
            돌려보내기
          </Button>
        </div>
      )}
    </article>
  )
}

export default function AdminArtworkSubmissionsPage() {
  const [submissions, setSubmissions] = useState<Submission[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const response = await fetch('/api/admin/artwork-submissions', { credentials: 'include' })
      if (!response.ok) throw new Error()
      setSubmissions(((await response.json()) as { data: Submission[] }).data)
    } catch {
      setSubmissions(null)
      setError('검토할 작품을 불러오지 못했습니다.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const act = async (submission: Submission, body: Record<string, string>, done: string) => {
    setBusyId(submission.id)
    setNotice(null)
    try {
      const response = await fetch(`/api/admin/artwork-submissions/${submission.id}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (response.ok) setNotice(done)
      else {
        const result = (await response.json().catch(() => null)) as { code?: string } | null
        setNotice(
          FAILURES[result?.code ?? ''] ?? '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'
        )
      }
      await load()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='text-2xl font-bold'>작가 작품 검토</h1>
        <p className='mt-1 text-sm text-muted-foreground'>
          작가가 직접 올린 작품입니다. 승인하면 작가 페이지와 작품 목록에 바로 공개됩니다. 고칠 점이
          있으면 사유를 적어 돌려보내세요. 작가가 고쳐 다시 보냅니다. 먼저 올린 작품부터 최대
          100점을 보여 줍니다.
        </p>
      </div>

      {notice && (
        <p role='status' className='rounded-md bg-muted px-3 py-2 text-sm'>
          {notice}
        </p>
      )}

      {error ? (
        <div role='alert' className='rounded-md border border-destructive/40 p-4 text-sm'>
          {error}
          <Button variant='outline' size='sm' className='ml-3' onClick={() => void load()}>
            다시 시도
          </Button>
        </div>
      ) : !submissions ? (
        <p className='text-sm text-muted-foreground'>불러오는 중…</p>
      ) : submissions.length === 0 ? (
        <p className='text-sm text-muted-foreground'>검토를 기다리는 작품이 없습니다.</p>
      ) : (
        <div className='space-y-4'>
          {submissions.map(submission => (
            <SubmissionCard
              key={submission.id}
              submission={submission}
              busy={busyId !== null}
              onApprove={target => {
                if (!window.confirm(`"${target.title}"을(를) 승인하고 공개할까요?`)) return
                void act(target, { action: 'approve' }, `"${target.title}"을(를) 공개했습니다.`)
              }}
              onReturn={(target, note) =>
                void act(
                  target,
                  { action: 'return', note },
                  `"${target.title}"을(를) 돌려보냈습니다.`
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}
