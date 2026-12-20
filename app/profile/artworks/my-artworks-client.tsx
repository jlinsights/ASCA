'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAccount } from '@/components/auth/session-provider'
import { useLanguage } from '@/contexts/language-context'
import { LayoutFooter } from '@/components/layout/layout-footer'
import { Button } from '@/components/ui/button'
import {
  fetchMyArtworks,
  submitMyArtwork,
  updateMyArtwork,
  withdrawMyArtwork,
  type MyArtworksResult,
} from '@/lib/api/my-artworks'
import {
  ARTWORK_SHRINK_EDGE,
  type ArtworkFieldsInput,
  type MyArtwork,
  type MyArtworkList,
} from '@/lib/artworks/self-upload'
import { shrinkPhoto } from '@/lib/profile/shrink-photo'
import { officeRequestHref } from '../edit/profile-edit-client'
import { ArtworkForm } from './artwork-form'

const ERROR_KEYS: Record<string, string> = {
  IMAGE_UNSUPPORTED: 'myArtworksErrorImage',
  IMAGE_TOO_LARGE: 'myArtworksErrorTooLarge',
  IMAGE_REQUIRED: 'myArtworksPhotoMissing',
  INVALID_FIELDS: 'myArtworksErrorFields',
  ARTIST_NOT_PUBLIC: 'myArtworksNotPublic',
  TOO_MANY_OPEN: 'myArtworksTooMany',
  NOT_EDITABLE: 'myArtworksErrorNotEditable',
  NOT_FOUND: 'myArtworksErrorNotEditable',
}

function errorKey(error: MyArtworksResult['error']): string {
  if (error?.status === 429) return 'myArtworksErrorTooFast'
  return ERROR_KEYS[error?.code ?? ''] ?? 'authNativeUnavailable'
}

type Editing = { mode: 'new' } | { mode: 'edit'; artwork: MyArtwork } | null

function ArtworkCard({
  artwork,
  t,
  busy,
  onEdit,
  onWithdraw,
}: {
  artwork: MyArtwork
  t: (key: string) => string
  busy: boolean
  onEdit: (artwork: MyArtwork) => void
  onWithdraw: (artwork: MyArtwork) => void
}) {
  const size = artwork.width && artwork.height ? `${artwork.width}×${artwork.height}cm` : null
  const details = [artwork.style, artwork.year ? String(artwork.year) : null, size].filter(Boolean)
  return (
    <li className='flex gap-4 rounded-lg border border-border bg-card p-4'>
      {artwork.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- 검토 중 그림은 몇 분짜리 주소라 최적화 경로를 거치지 않는다
        <img
          src={artwork.imageUrl}
          alt={artwork.title}
          loading='lazy'
          className='h-32 w-24 shrink-0 rounded bg-muted object-contain'
        />
      ) : (
        <div
          aria-hidden='true'
          className='flex h-32 w-24 shrink-0 items-center justify-center rounded bg-muted text-xs text-muted-foreground'
        >
          {t('myArtworksNoImage')}
        </div>
      )}
      <div className='min-w-0 flex-1 space-y-2'>
        <h4 className='text-lg font-semibold text-foreground'>
          {artwork.title}
          {artwork.titleHanja && (
            <span lang='zh-Hant' className='ml-2 text-base font-normal text-muted-foreground'>
              {artwork.titleHanja}
            </span>
          )}
        </h4>
        {details.length > 0 && (
          <p className='text-sm text-muted-foreground'>{details.join(' · ')}</p>
        )}
        {artwork.state === 'returned' && artwork.reviewNote && (
          <div className='rounded-md border-l-4 border-primary bg-muted/60 px-3 py-2'>
            <p className='text-sm font-semibold text-foreground'>{t('myArtworksReturnNote')}</p>
            <p className='whitespace-pre-line text-base text-foreground'>{artwork.reviewNote}</p>
          </div>
        )}
        <div className='flex flex-wrap gap-2 pt-1'>
          {artwork.state === 'published' ? (
            <Link
              href={`/artworks/${artwork.id}`}
              className='inline-flex min-h-11 items-center text-base font-medium underline underline-offset-4'
            >
              {t('myArtworksView')}
            </Link>
          ) : (
            <>
              <Button
                type='button'
                className='min-h-11 px-4 text-base'
                disabled={busy}
                onClick={() => onEdit(artwork)}
              >
                {t(artwork.state === 'returned' ? 'myArtworksEditResend' : 'myArtworksEdit')}
              </Button>
              <Button
                type='button'
                variant='outline'
                className='min-h-11 px-4 text-base'
                disabled={busy}
                onClick={() => onWithdraw(artwork)}
              >
                {t('myArtworksWithdraw')}
              </Button>
            </>
          )}
        </div>
      </div>
    </li>
  )
}

/**
 * 내 작품 — 올리기·검토 상태 보기·고치기·거두기. 작가가 올린 작품은 사무국 검토를 거쳐 공개된다.
 * 공개된 작품은 고치지 못하고 사무국에 요청한다.
 */
export function MyArtworksClient() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user: account } = useAccount()
  const { t } = useLanguage()
  const artistId = account?.artistIds[0]
  const identity = `${account?.id ?? ''}:${artistId ?? ''}`
  const currentIdentity = useRef(identity)
  currentIdentity.current = identity
  const [list, setList] = useState<MyArtworkList | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [editing, setEditing] = useState<Editing>(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ key: string; failed: boolean } | null>(null)

  const load = useCallback(async () => {
    if (!artistId) return
    const requested = identity
    setLoading(true)
    setLoadError(false)
    const { data, error } = await fetchMyArtworks(artistId)
    if (currentIdentity.current !== requested) return
    if (error || !data) {
      setList(null)
      setLoadError(true)
    } else setList(data)
    setLoading(false)
  }, [artistId, identity])

  useEffect(() => {
    if (!isLoaded) return
    if (!isSignedIn) {
      router.replace('/sign-in?next=/profile/artworks')
      return
    }
    if (!artistId) {
      setLoading(false)
      return
    }
    void load()
  }, [isLoaded, isSignedIn, artistId, load, router])

  async function save(fields: ArtworkFieldsInput, file: File | null) {
    if (!artistId || !editing || busy) return
    const requested = identity
    setBusy(true)
    setFormError(null)
    setNotice(null)
    try {
      const photo = file ? await shrinkPhoto(file, ARTWORK_SHRINK_EDGE) : null
      const result =
        editing.mode === 'new'
          ? await submitMyArtwork(artistId, fields, photo as Blob)
          : await updateMyArtwork(artistId, editing.artwork.id, fields, photo)
      if (currentIdentity.current !== requested) return
      if (result.error || !result.data) {
        const key = errorKey(result.error)
        // 이미 확인이 끝난 작품 — 목록을 새로 받아 지금 상태를 보여 준다
        if (key === 'myArtworksErrorNotEditable') {
          setEditing(null)
          setNotice({ key, failed: true })
          void load()
        } else setFormError(key)
        return
      }
      setList(result.data)
      setNotice({
        key: editing.mode === 'new' ? 'myArtworksSent' : 'myArtworksUpdated',
        failed: false,
      })
      setEditing(null)
    } finally {
      if (currentIdentity.current === requested) setBusy(false)
    }
  }

  async function withdraw(artwork: MyArtwork) {
    if (!artistId || busy) return
    if (!window.confirm(t('myArtworksWithdrawConfirm'))) return
    const requested = identity
    setBusy(true)
    setNotice(null)
    try {
      const result = await withdrawMyArtwork(artistId, artwork.id)
      if (currentIdentity.current !== requested) return
      if (result.error || !result.data) {
        setNotice({ key: errorKey(result.error), failed: true })
        if (result.error?.status === 404 || result.error?.status === 409) void load()
        return
      }
      setList(result.data)
      setNotice({ key: 'myArtworksWithdrawn', failed: false })
    } finally {
      if (currentIdentity.current === requested) setBusy(false)
    }
  }

  if (!isLoaded || (artistId && loading && !list))
    return (
      <p role='status' className='p-8'>
        {t('authNativeBusy')}
      </p>
    )
  if (!artistId)
    return (
      <div className='mx-auto max-w-xl space-y-4 px-6 py-12'>
        <p>{t('authNativeUnlinked')}</p>
        <Link className='underline' href='/profile'>
          {t('authNativeAccount')}
        </Link>
      </div>
    )
  if (loadError || !list)
    return (
      <div className='mx-auto max-w-xl space-y-4 px-6 py-12'>
        <p role='alert'>{t('myArtworksLoadError')}</p>
        <Button onClick={() => void load()}>{t('authNativeRetry')}</Button>
      </div>
    )

  const groups = (['pending', 'returned', 'published'] as const).map(state => ({
    state,
    items: list.artworks.filter(artwork => artwork.state === state),
  }))
  const GROUP_COPY = {
    pending: ['myArtworksPending', 'myArtworksPendingHelp'],
    returned: ['myArtworksReturned', 'myArtworksReturnedHelp'],
    published: ['myArtworksPublished', 'myArtworksPublishedHelp'],
  } as const

  return (
    <div className='flex min-h-screen flex-col'>
      <div className='container flex-1 py-12'>
        <div className='mx-auto w-full max-w-3xl space-y-8'>
          <header className='space-y-3'>
            <Link href='/profile/edit' className='text-base underline'>
              {t('myArtworksBack')}
            </Link>
            <h1 className='font-serif text-3xl text-foreground'>{t('myArtworksTitle')}</h1>
            <p className='text-base text-muted-foreground'>{t('myArtworksIntro')}</p>
          </header>

          <section
            aria-labelledby='my-artworks-steps'
            className='space-y-3 rounded-lg border border-primary/30 bg-muted/40 p-5'
          >
            <h2 id='my-artworks-steps' className='font-serif text-xl text-foreground'>
              {t('myArtworksStepsTitle')}
            </h2>
            <ol className='list-decimal space-y-2 pl-6 text-base leading-relaxed text-foreground'>
              <li>{t('myArtworksStep1')}</li>
              <li>{t('myArtworksStep2')}</li>
              <li>{t('myArtworksStep3')}</li>
            </ol>
          </section>

          {notice && (
            <p
              role={notice.failed ? 'alert' : 'status'}
              className='rounded-md border border-border bg-card px-4 py-3 text-base font-medium'
            >
              {t(notice.key)}
            </p>
          )}

          {editing ? (
            <ArtworkForm
              key={editing.mode === 'edit' ? editing.artwork.id : 'new'}
              artwork={editing.mode === 'edit' ? editing.artwork : null}
              busy={busy}
              error={formError}
              t={t}
              onSubmit={(fields, file) => void save(fields, file)}
              onCancel={() => {
                setEditing(null)
                setFormError(null)
              }}
            />
          ) : list.canUpload ? (
            <Button
              type='button'
              className='min-h-14 w-full px-6 text-lg sm:w-auto'
              disabled={busy}
              onClick={() => {
                setNotice(null)
                setFormError(null)
                setEditing({ mode: 'new' })
              }}
            >
              {t('myArtworksNew')}
            </Button>
          ) : (
            <div className='space-y-2 rounded-lg border border-border p-4'>
              <p className='text-base'>{t('myArtworksNotPublic')}</p>
              <Link
                href={officeRequestHref()}
                className='inline-flex text-base font-medium underline underline-offset-4'
              >
                {t('myArtworksRequest')} →
              </Link>
            </div>
          )}

          {list.artworks.length === 0 ? (
            <p className='text-base text-muted-foreground'>{t('myArtworksEmpty')}</p>
          ) : (
            groups
              .filter(group => group.items.length > 0)
              .map(group => (
                <section
                  key={group.state}
                  aria-labelledby={`my-artworks-${group.state}`}
                  className='space-y-3'
                >
                  <div className='space-y-1'>
                    <h3
                      id={`my-artworks-${group.state}`}
                      className='font-serif text-xl text-foreground'
                    >
                      {t(GROUP_COPY[group.state][0])} ({group.items.length})
                    </h3>
                    <p className='text-sm text-muted-foreground'>{t(GROUP_COPY[group.state][1])}</p>
                    {group.state === 'published' && (
                      <Link
                        href={officeRequestHref()}
                        className='inline-flex text-sm font-medium underline underline-offset-4'
                      >
                        {t('myArtworksRequest')} →
                      </Link>
                    )}
                  </div>
                  <ul className='space-y-3'>
                    {group.items.map(artwork => (
                      <ArtworkCard
                        key={artwork.id}
                        artwork={artwork}
                        t={t}
                        busy={busy || editing !== null}
                        onEdit={target => {
                          setNotice(null)
                          setFormError(null)
                          setEditing({ mode: 'edit', artwork: target })
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                        onWithdraw={target => void withdraw(target)}
                      />
                    ))}
                  </ul>
                </section>
              ))
          )}
        </div>
      </div>
      <LayoutFooter />
    </div>
  )
}
