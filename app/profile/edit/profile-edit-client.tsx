'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAccount } from '@/components/auth/session-provider'
import { useLanguage } from '@/contexts/language-context'
import { LayoutFooter } from '@/components/layout/layout-footer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { fetchArtistProfile, updateArtistProfile } from '@/lib/api/profiles'
import type { ArtistProfileEditorData, ArtistProfileUpdates } from '@/lib/types/profile-editor'
import { PortraitSection } from './portrait-section'

// 수상·전시는 한 줄에 하나씩 적는 글 칸으로 고친다 — 저장할 때 줄로 나눈다
type Form = Omit<Required<ArtistProfileUpdates>, 'specialization' | 'awards' | 'exhibitions'> & {
  specialization: string
  awards: string
  exhibitions: string
}
const empty: Form = {
  nameEn: '',
  artNameKo: '',
  artNameHanja: '',
  bio: '',
  bioEn: '',
  bioJa: '',
  bioZh: '',
  birthYear: null,
  specialization: '',
  awards: '',
  exhibitions: '',
}
const toForm = (profile: ArtistProfileEditorData): Form => ({
  nameEn: profile.nameEn ?? '',
  artNameKo: profile.artNameKo ?? '',
  artNameHanja: profile.artNameHanja ?? '',
  bio: profile.bio ?? '',
  bioEn: profile.bioEn ?? '',
  bioJa: profile.bioJa ?? '',
  bioZh: profile.bioZh ?? '',
  birthYear: profile.birthYear,
  specialization: profile.specialization.join(', '),
  awards: profile.awards.join('\n'),
  exhibitions: profile.exhibitions.join('\n'),
})
const allUpdates = (form: Form): Required<ArtistProfileUpdates> => ({
  ...form,
  specialization: form.specialization
    .split(',')
    .map(value => value.trim())
    .filter(Boolean),
  awards: lines(form.awards),
  exhibitions: lines(form.exhibitions),
})
/**
 * 화면을 연 뒤(또는 마지막 저장 뒤) 바꾼 칸만 보낸다 — 그사이 사무국이 고친 다른 칸을 옛 값으로 덮지 않는다
 */
function changedUpdates(form: Form, baseline: Form): ArtistProfileUpdates {
  const next = allUpdates(form)
  const before = allUpdates(baseline)
  return Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) =>
        JSON.stringify(value) !== JSON.stringify(before[key as keyof ArtistProfileUpdates])
    )
  ) as ArtistProfileUpdates
}
function lines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
}

/**
 * 본인이 못 고치는 칸(공식 이름·등급 등) — 문의 양식을 채워 연다. 사무국 접수함으로 간다.
 * 주소에는 이름을 넣지 않는다(주소는 서버 기록·방문 분석에 남는다) — 이름은 양식에 적어 보낸다.
 */
export function officeRequestHref(): string {
  return `/contact?topic=other&about=${encodeURIComponent('작가 프로필 수정 요청')}#inquiry`
}

export function ProfileEditClient() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user: account } = useAccount()
  const { t } = useLanguage()
  const artistId = account?.artistIds[0]
  const identity = `${account?.id ?? ''}:${artistId ?? ''}`
  const currentIdentity = useRef(identity)
  currentIdentity.current = identity
  const generation = useRef(0)
  /** 사진을 올릴 때마다 늘린다 — 그사이 끝난 글 저장 응답이 새 사진을 옛 주소로 되돌리지 않게 */
  const photoVersion = useRef(0)
  const [profile, setProfile] = useState<ArtistProfileEditorData | null>(null)
  const [form, setForm] = useState<Form>(empty)
  const [baseline, setBaseline] = useState<Form>(empty)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const requests = generation
    const version = ++requests.current
    setSaving(false)
    setMessage('')
    setFailed(false)
    if (!isLoaded) return
    if (!isSignedIn) {
      router.replace('/sign-in?next=/profile/edit')
      return
    }
    if (!artistId) {
      setProfile(null)
      setLoading(false)
      return
    }
    let active = true
    setProfile(null)
    setLoading(true)
    setLoadError(false)
    void fetchArtistProfile(artistId).then(({ data, error }) => {
      if (!active || version !== generation.current || currentIdentity.current !== identity) return
      if (error || !data) {
        setProfile(null)
        setLoadError(true)
      } else {
        setProfile(data)
        setForm(toForm(data))
        setBaseline(toForm(data))
      }
      setLoading(false)
    })
    return () => {
      active = false
      requests.current++
    }
  }, [isLoaded, isSignedIn, artistId, identity, attempt, router])

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!artistId || !profile || profile.id !== artistId || saving) return
    const version = generation.current
    const isCurrent = () => version === generation.current && currentIdentity.current === identity
    const updates = changedUpdates(form, baseline)
    if (Object.keys(updates).length === 0) {
      setFailed(false)
      setMessage('profileEditorNoChanges')
      return
    }
    const photoAtStart = photoVersion.current
    setSaving(true)
    setMessage('')
    setFailed(false)
    try {
      const { data, error } = await updateArtistProfile(artistId, updates)
      if (!isCurrent()) return
      if (error || !data) throw new Error('PROFILE_UNAVAILABLE')
      setProfile(current =>
        photoVersion.current !== photoAtStart && current
          ? { ...data, profileImage: current.profileImage }
          : data
      )
      setForm(toForm(data))
      setBaseline(toForm(data))
      setMessage('profileEditorSaved')
    } catch {
      if (!isCurrent()) return
      setFailed(true)
      setMessage('authNativeUnavailable')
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
      <div className='mx-auto max-w-xl space-y-4 px-6 py-12'>
        <p>{t('authNativeUnlinked')}</p>
        <Link className='underline' href='/profile'>
          {t('authNativeAccount')}
        </Link>
      </div>
    )
  if (loadError || !profile)
    return (
      <div className='mx-auto max-w-xl space-y-4 px-6 py-12'>
        <p role='alert'>{t('profileEditorLoadError')}</p>
        <Button onClick={() => setAttempt(value => value + 1)}>{t('authNativeRetry')}</Button>
      </div>
    )

  return (
    <div className='min-h-screen flex flex-col'>
      <div className='container flex-1 py-12'>
        <div className='mx-auto w-full max-w-3xl space-y-8'>
          <header className='space-y-3'>
            <Link href='/profile' className='underline'>
              {t('authNativeAccount')}
            </Link>
            <h1 className='font-serif text-3xl text-foreground'>{t('profileEditorTitle')}</h1>
            <p className='text-muted-foreground'>{t('profileEditorIntro')}</p>
            <p
              role='note'
              className='border-l-2 border-primary/60 pl-3 text-sm leading-relaxed text-foreground'
            >
              {t('profileEditorPrivacyNotice')}
            </p>
          </header>
          <PortraitSection
            profile={profile}
            t={t}
            onUploaded={next => {
              // 올리는 사이 계정·작가가 바뀌었으면 늦게 온 응답을 버린다
              if (currentIdentity.current !== identity || next.id !== artistId) return
              photoVersion.current++
              // 사진만 받는다 — 다른 칸은 화면의 값·기준값을 그대로 둔다
              setProfile(current =>
                current && current.id === next.id
                  ? { ...current, profileImage: next.profileImage }
                  : current
              )
            }}
          />
          <section
            aria-labelledby='my-artworks-link-title'
            className='space-y-3 rounded-lg border border-primary/30 bg-muted/40 p-4'
          >
            <h2 id='my-artworks-link-title' className='font-serif text-xl text-foreground'>
              {t('myArtworksTitle')}
            </h2>
            <p className='text-base text-muted-foreground'>{t('myArtworksOpenHelp')}</p>
            <Link
              href='/profile/artworks'
              className='inline-flex min-h-12 items-center rounded-md bg-primary px-5 text-base font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
            >
              {t('myArtworksOpen')} →
            </Link>
          </section>
          <form onSubmit={save} className='space-y-6' aria-busy={saving}>
            <fieldset disabled={saving} className='space-y-6'>
              <section
                aria-labelledby='office-fields-title'
                className='space-y-3 rounded-lg border p-4'
              >
                <h2 id='office-fields-title' className='font-serif text-lg text-foreground'>
                  {t('profileEditorOfficeFields')}
                </h2>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <div className='space-y-2'>
                    <Label htmlFor='artist-name'>{t('profileEditorName')}</Label>
                    <Input
                      id='artist-name'
                      value={profile.name}
                      readOnly
                      aria-describedby='artist-name-policy'
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label htmlFor='artist-grade'>{t('profileEditorGrade')}</Label>
                    <Input
                      id='artist-grade'
                      value={profile.membershipType ?? ''}
                      readOnly
                      aria-describedby='artist-name-policy'
                    />
                  </div>
                </div>
                <p id='artist-name-policy' className='text-sm text-muted-foreground'>
                  {t('profileEditorNamePolicy')}
                </p>
                <Link
                  href={officeRequestHref()}
                  className='inline-flex text-sm font-medium underline underline-offset-4'
                >
                  {t('profileEditorRequest')} →
                </Link>
              </section>
              <div className='grid gap-4 sm:grid-cols-3'>
                <div className='space-y-2'>
                  <Label htmlFor='artist-name-en'>{t('profileEditorNameEn')}</Label>
                  <Input
                    id='artist-name-en'
                    value={form.nameEn ?? ''}
                    onChange={e => setForm({ ...form, nameEn: e.target.value })}
                    maxLength={200}
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='artist-art-name-ko'>{t('profileEditorArtNameKo')}</Label>
                  <Input
                    id='artist-art-name-ko'
                    value={form.artNameKo ?? ''}
                    onChange={e => setForm({ ...form, artNameKo: e.target.value })}
                    maxLength={50}
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='artist-art-name-hanja'>{t('profileEditorArtNameHanja')}</Label>
                  <Input
                    id='artist-art-name-hanja'
                    value={form.artNameHanja ?? ''}
                    onChange={e => setForm({ ...form, artNameHanja: e.target.value })}
                    maxLength={50}
                    lang='zh-Hant'
                  />
                </div>
              </div>
              {(
                [
                  ['bio', 'artist-bio', 'profileEditorBio', undefined],
                  ['bioEn', 'artist-bio-en', 'profileEditorBioEn', 'en'],
                  ['bioJa', 'artist-bio-ja', 'profileEditorBioJa', 'ja'],
                  ['bioZh', 'artist-bio-zh', 'profileEditorBioZh', 'zh-Hant'],
                ] as const
              ).map(([field, id, label, lang]) => (
                <div key={field} className='space-y-2'>
                  <Label htmlFor={id}>{t(label)}</Label>
                  <Textarea
                    id={id}
                    lang={lang}
                    value={form[field] ?? ''}
                    onChange={e => setForm({ ...form, [field]: e.target.value })}
                    maxLength={10000}
                    rows={field === 'bio' ? 6 : 4}
                  />
                </div>
              ))}
              <div className='grid gap-4 sm:grid-cols-2'>
                <div className='space-y-2'>
                  <Label htmlFor='artist-birth-year'>{t('profileEditorBirth')}</Label>
                  <Input
                    id='artist-birth-year'
                    type='number'
                    min={1000}
                    max={new Date().getUTCFullYear()}
                    value={form.birthYear ?? ''}
                    onChange={e =>
                      setForm({
                        ...form,
                        birthYear: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='artist-specialties'>{t('profileEditorSpecialties')}</Label>
                  <Input
                    id='artist-specialties'
                    value={form.specialization}
                    aria-describedby='artist-specialties-help'
                    onChange={e => setForm({ ...form, specialization: e.target.value })}
                  />
                  <p id='artist-specialties-help' className='text-sm text-muted-foreground'>
                    {t('profileEditorSpecialtiesHelp')}
                  </p>
                </div>
              </div>
              {(
                [
                  ['awards', 'artist-awards', 'profileEditorAwards'],
                  ['exhibitions', 'artist-exhibitions', 'profileEditorExhibitions'],
                ] as const
              ).map(([field, id, label]) => (
                <div key={field} className='space-y-2'>
                  <Label htmlFor={id}>{t(label)}</Label>
                  <Textarea
                    id={id}
                    value={form[field]}
                    aria-describedby='artist-career-help'
                    onChange={e => setForm({ ...form, [field]: e.target.value })}
                    rows={6}
                  />
                </div>
              ))}
              <p id='artist-career-help' className='text-sm text-muted-foreground'>
                {t('profileEditorCareerHelp')}
              </p>
            </fieldset>
            <Card>
              <CardHeader>
                <CardTitle>{t('profileEditorVisibility')}</CardTitle>
                <CardDescription>{t('profileEditorVisibilityHelp')}</CardDescription>
              </CardHeader>
              <CardContent>
                <p>
                  {t(
                    profile.visibility === 'public'
                      ? 'profileEditorPublic'
                      : profile.visibility === 'members'
                        ? 'profileEditorMembers'
                        : 'profileEditorHidden'
                  )}
                </p>
              </CardContent>
            </Card>
            {message && <p role={failed ? 'alert' : 'status'}>{t(message)}</p>}
            <Button type='submit' disabled={saving}>
              {t(saving ? 'authNativeBusy' : 'authNativeSave')}
            </Button>
          </form>
        </div>
      </div>
      <LayoutFooter />
    </div>
  )
}
