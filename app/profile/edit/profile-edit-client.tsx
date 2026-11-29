'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAccount } from '@/components/auth/session-provider'
import { MemberHelp } from '@/components/auth/member-help'
import { useLanguage } from '@/contexts/language-context'
import { LayoutFooter } from '@/components/layout/layout-footer'
import { Button } from '@/components/ui/button'
import { fetchArtistProfile, updateArtistProfile } from '@/lib/api/profiles'
import { artistProfileUpdateSchema, artistProfileDraftSchema } from '@/lib/profile/editor'
import type { ArtistProfileEditorData, ArtistProfileUpdates } from '@/lib/types/profile-editor'
import { ProfileEditorFields, type Form } from './profile-editor-fields'
import '@/components/auth/auth.css'
import '@/components/auth/member-profile.css'

const empty: Form = {
  slug: '',
  name: '',
  nameEn: '',
  nameHanja: '',
  artName: '',
  artistMessage: '',
  featuredArtworkId: null,
  bio: '',
  bioEn: '',
  birthYear: null,
  specialization: [],
  careerEntries: [],
  socialLinks: {},
}
const toForm = (p: ArtistProfileEditorData): Form => ({
  slug: p.slug ?? '',
  name: p.name,
  nameEn: p.nameEn ?? '',
  nameHanja: p.nameHanja ?? '',
  artName: p.artName ?? '',
  artistMessage: p.artistMessage ?? '',
  featuredArtworkId: p.featuredArtworkId ?? null,
  bio: p.bio ?? '',
  bioEn: p.bioEn ?? '',
  birthYear: p.birthYear,
  specialization: p.specialization,
  careerEntries: p.careerEntries ?? [],
  socialLinks: p.socialLinks ?? {},
})

export function ProfileEditClient() {
  const router = useRouter()
  const search = useSearchParams()
  const { isLoaded, isSignedIn, user: account } = useAccount()
  const { t } = useLanguage()
  const requested = search.get('artist')
  const artistId = requested
    ? account?.artistIds.includes(requested)
      ? requested
      : undefined
    : account?.artistIds[0]
  const identity = `${account?.id ?? ''}:${artistId ?? ''}`
  const currentIdentity = useRef(identity)
  currentIdentity.current = identity
  const generation = useRef(0)
  const formIdentity = useRef('')
  const [profile, setProfile] = useState<ArtistProfileEditorData | null>(null)
  const [form, setForm] = useState<Form>(empty)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [photoKey, setPhotoKey] = useState(0)
  const [restorable, setRestorable] = useState(false)
  const [invalidFields, setInvalidFields] = useState<string[]>([])
  const [needsLogin, setNeedsLogin] = useState(false)
  const [specialties, setSpecialties] = useState('')
  const key = `asca-profile-v1:${identity}`
  const dirty =
    !!profile &&
    (JSON.stringify(form) !== JSON.stringify(toForm(profile)) ||
      !!photo ||
      photoBusy ||
      removePhoto ||
      specialties !== profile.specialization.join(', '))
  const changePhoto = useCallback((value: Blob | null) => {
    setPhoto(value)
    if (value) setRemovePhoto(false)
  }, [])

  useEffect(() => {
    const requests = generation
    const version = ++requests.current
    setSaving(false)
    setMessage('')
    setFailed(false)
    setNeedsLogin(false)
    if (!isLoaded) return
    if (!isSignedIn) {
      router.replace('/sign-in?next=/profile/edit')
      return
    }
    setProfile(null)
    setForm(empty)
    setPhoto(null)
    setPhotoBusy(false)
    setRemovePhoto(false)
    setInvalidFields([])
    setPhotoKey(value => value + 1)
    if (!artistId) {
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setLoadError(false)
    void fetchArtistProfile(artistId).then(({ data, error }) => {
      if (!active || version !== generation.current || currentIdentity.current !== identity) return
      if (error || !data) setLoadError(true)
      else {
        setProfile(data)
        setForm(toForm(data))
        setSpecialties(data.specialization.join(', '))
        formIdentity.current = identity
        try {
          setRestorable(!!sessionStorage.getItem(key))
        } catch {
          setRestorable(false)
        }
      }
      setLoading(false)
    })
    return () => {
      active = false
      requests.current++
    }
  }, [isLoaded, isSignedIn, artistId, identity, key, attempt, router])

  useEffect(() => {
    if (!profile || formIdentity.current !== identity || !dirty) return
    try {
      sessionStorage.setItem(key, JSON.stringify({ form, specialties }))
    } catch {
      /* Optional browser storage. */
    }
  }, [form, specialties, dirty, identity, key, profile])

  useEffect(() => {
    if (!dirty) return
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    const navigate = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest('a[href]')
      if (
        !link ||
        link.getAttribute('href')?.startsWith('#') ||
        link.getAttribute('target') === '_blank'
      )
        return
      if (!window.confirm(t('profileEditorLeave'))) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    window.addEventListener('beforeunload', unload)
    document.addEventListener('click', navigate, true)
    return () => {
      window.removeEventListener('beforeunload', unload)
      document.removeEventListener('click', navigate, true)
    }
  }, [dirty, t])

  const change = <K extends keyof Form>(field: K, value: Form[K]) => {
    setForm(current => ({ ...current, [field]: value }))
    setMessage('')
    setInvalidFields(current => current.filter(key => key !== field))
  }
  function restore() {
    try {
      const stored = JSON.parse(sessionStorage.getItem(key) ?? 'null')
      if (
        !stored ||
        !artistProfileDraftSchema.safeParse(stored.form).success ||
        (stored.specialties !== undefined &&
          (typeof stored.specialties !== 'string' || stored.specialties.length > 2500))
      ) {
        setRestorable(false)
        return
      }
      setForm(stored.form)
      setSpecialties(stored.specialties ?? stored.form.specialization.join(', '))
      setMessage('profileEditorRestored')
      setFailed(false)
      setRestorable(false)
    } catch {
      setRestorable(false)
    }
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!artistId || !profile || profile.id !== artistId || saving || photoBusy || !dirty) return
    const version = generation.current
    const isCurrent = () => version === generation.current && currentIdentity.current === identity
    const updates: ArtistProfileUpdates = {
      ...form,
      specialization: specialties
        .split(',')
        .map(value => value.trim())
        .filter(Boolean),
      removePhoto,
      expectedUpdatedAt: profile.updatedAt,
    }
    if ((form.slug ?? '') === (profile.slug ?? '')) delete updates.slug
    if ((form.nameHanja ?? '') === (profile.nameHanja ?? '')) delete updates.nameHanja
    const parsed = artistProfileUpdateSchema.safeParse(updates)
    if (!parsed.success) {
      setInvalidFields([...new Set(parsed.error.issues.map(issue => String(issue.path[0])))])
      setMessage('profileEditorInvalid')
      setFailed(true)
      document.getElementById('profile-errors')?.focus()
      return
    }
    setSaving(true)
    setMessage('')
    setFailed(false)
    setInvalidFields([])
    // The API deliberately presents a single art name; preserve an untouched legacy ko/hanja pair.
    if ((form.artName ?? '') === (profile.artName ?? '')) delete parsed.data.artName
    try {
      const { data, error } = await updateArtistProfile(artistId, parsed.data, photo ?? undefined)
      if (!isCurrent()) return
      if (error || !data) {
        setNeedsLogin(error?.status === 401)
        setMessage(
          error?.code === 'SLUG_TAKEN'
            ? 'profileEditorSlugTaken'
            : error?.code === 'PROFILE_CONFLICT'
              ? 'profileEditorConflict'
              : 'profileEditorSaveError'
        )
        setFailed(true)
        return
      }
      setProfile(data)
      setForm(toForm(data))
      setSpecialties(data.specialization.join(', '))
      setPhoto(null)
      setPhotoBusy(false)
      setRemovePhoto(false)
      setPhotoKey(value => value + 1)
      setMessage('profileEditorSaved')
      setRestorable(false)
      try {
        sessionStorage.removeItem(key)
      } catch {
        /* Optional browser storage. */
      }
      router.refresh()
    } catch {
      if (isCurrent()) {
        setFailed(true)
        setMessage('profileEditorSaveError')
      }
    } finally {
      if (isCurrent()) setSaving(false)
    }
  }

  if (!isLoaded || loading || (artistId && profile && profile.id !== artistId))
    return (
      <p role='status' className='p-8'>
        {t('authNativeBusy')}
      </p>
    )
  if (!artistId)
    return (
      <main className='container member-profile py-12 space-y-6'>
        <p>{t('authNativeUnlinked')}</p>
        <Link className='underline' href='/profile'>
          {t('authNativeAccount')}
        </Link>
        <MemberHelp />
      </main>
    )
  if (loadError || !profile)
    return (
      <main className='container member-profile py-12 space-y-6'>
        <p role='alert'>{t('profileEditorLoadError')}</p>
        <Button onClick={() => setAttempt(value => value + 1)}>{t('authNativeRetry')}</Button>
        <MemberHelp />
      </main>
    )

  return (
    <div className='min-h-screen flex flex-col'>
      <main className='container member-profile flex-1 py-12 [--shell-max:56rem]'>
        <header className='space-y-3 mb-8'>
          <Link href='/profile' className='underline'>
            {t('authNativeAccount')}
          </Link>
          <h1 className='font-serif text-3xl'>{t('profileEditorTitle')}</h1>
          <p>
            {profile.name} · {t('profileEditorIntro')}
          </p>
          {profile.visibility === 'public' && (
            <a
              className='underline member-action inline-flex items-center'
              href={profile.publicUrl}
              target='_blank'
              rel='noopener noreferrer'
            >
              {t('profileEditorView')}
            </a>
          )}
          {restorable && (
            <Button variant='outline' onClick={restore}>
              {t('profileEditorRestore')}
            </Button>
          )}
          <div className='space-y-2'>
            <p className='break-all'>
              {profile.slug ? profile.publicUrl : t('profileEditorSlugCreate')}
            </p>
            <Button
              type='button'
              variant='outline'
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    new URL(profile.publicUrl, window.location.origin).href
                  )
                  setMessage('profileEditorCopied')
                  setFailed(false)
                } catch {
                  setMessage('profileEditorCopyError')
                  setFailed(true)
                }
              }}
            >
              {t('profileEditorCopy')}
            </Button>
          </div>
        </header>
        <form onSubmit={save} className='space-y-8' aria-busy={saving} noValidate>
          <ProfileEditorFields
            form={form}
            profile={profile}
            change={change}
            invalidFields={invalidFields}
            specialties={specialties}
            onSpecialtiesChange={setSpecialties}
            saving={saving}
            photo={{
              value: photo,
              removed: removePhoto,
              key: `${identity}:${photoKey}`,
              onChange: changePhoto,
              onBusyChange: setPhotoBusy,
              onRemove: () => {
                setRemovePhoto(true)
                setPhoto(null)
                setPhotoBusy(false)
                setPhotoKey(value => value + 1)
              },
            }}
          />
          <section className='border p-4 space-y-2'>
            <h2 className='font-serif text-xl'>{t('profileEditorVisibility')}</h2>
            <p>
              {t(
                profile.visibility === 'public'
                  ? 'profileEditorPublic'
                  : profile.visibility === 'members'
                    ? 'profileEditorMembers'
                    : 'profileEditorHidden'
              )}
            </p>
            <p>{t('profileEditorVisibilityHelp')}</p>
          </section>
          <div
            id='profile-errors'
            tabIndex={-1}
            role={failed ? 'alert' : 'status'}
            className='space-y-3'
          >
            {message && <p>{t(message)}</p>}
            {needsLogin && (
              <a
                href={`/sign-in?next=${encodeURIComponent(`/profile/edit?artist=${artistId}`)}`}
                target='_blank'
                rel='noopener noreferrer'
                className='underline'
              >
                {t('profileEditorLogin')}
              </a>
            )}
            {message === 'profileEditorConflict' && (
              <Button
                variant='outline'
                type='button'
                onClick={() => {
                  if (!dirty || window.confirm(t('profileEditorLeave')))
                    setAttempt(value => value + 1)
                }}
              >
                {t('profileEditorReload')}
              </Button>
            )}
          </div>
          <div className='member-save'>
            <span>
              {dirty
                ? t('profileEditorDirty')
                : message === 'profileEditorSaved'
                  ? t('profileEditorSaved')
                  : ''}
            </span>
            <Button type='submit' disabled={saving || photoBusy || !dirty}>
              {t(saving || photoBusy ? 'authNativeBusy' : 'profileEditorSave')}
            </Button>
          </div>
        </form>
        <MemberHelp />
      </main>
      <LayoutFooter />
    </div>
  )
}
