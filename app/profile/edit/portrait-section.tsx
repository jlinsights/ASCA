'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { uploadArtistPortrait } from '@/lib/api/profiles'
import { shrinkPhoto } from '@/lib/profile/shrink-photo'
import type { ArtistProfileEditorData } from '@/lib/types/profile-editor'

type Translate = (key: string) => string

const ACCEPT = 'image/jpeg,image/png,image/webp'
const ERROR_KEYS: Record<string, string> = {
  PORTRAIT_UNSUPPORTED: 'profileEditorPhotoUnsupported',
  PORTRAIT_TOO_LARGE: 'profileEditorPhotoTooLarge',
  PORTRAIT_NOT_PUBLIC: 'profileEditorPhotoNotPublic',
  RATE_LIMITED: 'profileEditorPhotoTooMany',
}

/**
 * 프로필 사진 — 고르면 바로 올리고 바로 바뀐다. 사무국은 수정 기록에서 이전 사진으로 되돌릴 수 있다.
 * 숨겨진 작가는 올릴 수 없다(공개 버킷이라 사진 주소가 공개된다) — 안내만 보인다.
 */
export function PortraitSection({
  profile,
  t,
  onUploaded,
}: {
  profile: ArtistProfileEditorData
  t: Translate
  onUploaded: (next: ArtistProfileEditorData) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ key: string; failed: boolean } | null>(null)
  const canUpload = profile.visibility === 'public'

  async function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setMessage(null)
    try {
      const { data, error } = await uploadArtistPortrait(profile.id, await shrinkPhoto(file))
      if (error || !data) {
        const key =
          (error?.status === 429 ? ERROR_KEYS.RATE_LIMITED : ERROR_KEYS[error?.code ?? '']) ??
          'authNativeUnavailable'
        setMessage({ key, failed: true })
        return
      }
      onUploaded(data)
      setMessage({ key: 'profileEditorPhotoSaved', failed: false })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby='portrait-title' className='space-y-3'>
      <h2 id='portrait-title' className='font-serif text-xl text-foreground'>
        {t('profileEditorPhoto')}
      </h2>
      <div className='flex flex-wrap items-center gap-6'>
        {profile.profileImage ? (
          <Image
            src={profile.profileImage}
            alt={profile.name}
            width={128}
            height={128}
            className='h-32 w-32 rounded-full object-cover'
          />
        ) : (
          <div
            className='flex h-32 w-32 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground'
            aria-hidden='true'
          >
            {t('profileEditorPhotoNone')}
          </div>
        )}
        <div className='space-y-2'>
          {canUpload ? (
            <>
              <input
                ref={input}
                id='artist-portrait'
                type='file'
                accept={ACCEPT}
                className='sr-only'
                // 키보드는 아래 버튼으로만 연다 — 보이지 않는 입력에 먼저 멈추지 않게
                tabIndex={-1}
                aria-hidden='true'
                onChange={choose}
                disabled={busy}
                aria-describedby='artist-portrait-help'
              />
              <Button
                type='button'
                variant='outline'
                disabled={busy}
                onClick={() => input.current?.click()}
              >
                {t(
                  busy
                    ? 'authNativeBusy'
                    : profile.profileImage
                      ? 'profileEditorPhotoReplace'
                      : 'profileEditorPhotoUpload'
                )}
              </Button>
              <p id='artist-portrait-help' className='max-w-sm text-sm text-muted-foreground'>
                {t('profileEditorPhotoHelp')}
              </p>
            </>
          ) : (
            <p className='max-w-sm text-sm text-muted-foreground'>
              {t('profileEditorPhotoNotPublic')}
            </p>
          )}
          {message && (
            <p role={message.failed ? 'alert' : 'status'} className='text-sm'>
              {t(message.key)}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
