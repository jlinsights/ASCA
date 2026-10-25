'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ImagePlus, UserRoundPen, ExternalLink, Check, ArrowUpRight, Link2 } from 'lucide-react'
import { useAccount } from './session-provider'
import { useLanguage } from '@/contexts/language-context'
import { fetchArtistProfile } from '@/lib/api/profiles'
import type { ArtistProfileEditorData } from '@/lib/types/profile-editor'
import { PortraitImage } from '@/components/artists/portrait-image'
import { Button } from '@/components/ui/button'
import './member-dashboard.css'

export function ArtistSpace({
  linkedArtists,
}: {
  linkedArtists?: { accountId: string; artists: { id: string; name: string }[] }
}) {
  const { user } = useAccount()
  const { t } = useLanguage()
  const [selected, setSelected] = useState('')
  const artistId = user?.artistIds.includes(selected) ? selected : user?.artistIds[0]
  const identity = `${user?.id ?? ''}:${artistId ?? ''}`
  const [profile, setProfile] = useState<ArtistProfileEditorData | null>(null)
  const [loadedIdentity, setLoadedIdentity] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  useEffect(() => {
    let active = true
    setProfile(null)
    setLoadedIdentity('')
    setCopied(false)
    setCopyFailed(false)
    if (!artistId) return
    void fetchArtistProfile(artistId).then(result => {
      if (!active) return
      setProfile(result.data)
      setLoadedIdentity(identity)
    })
    return () => {
      active = false
    }
  }, [artistId, identity, attempt])
  if (!user?.artistIds.length) return null
  if (loadedIdentity !== identity) return <p role='status'>{t('authNativeBusy')}</p>
  if (!profile)
    return (
      <div role='alert' className='space-y-4'>
        <p>{t('profileEditorLoadError')}</p>
        <Button onClick={() => setAttempt(value => value + 1)}>{t('authNativeRetry')}</Button>
      </div>
    )
  const edit = `/profile/edit?artist=${profile.id}`
  const items = [
    { section: 'photo', label: 'profileEditorPhoto', done: !!profile.profileImage },
    { section: 'message', label: 'profileEditorMessage', done: !!profile.artistMessage?.trim() },
    { section: 'featured', label: 'profileEditorFeatured', done: !!profile.featuredArtworkId },
    { section: 'bio', label: 'profileEditorBio', done: !!profile.bio?.trim() },
    { section: 'career', label: 'profileEditorCareer', done: !!profile.careerEntries.length },
    {
      section: 'social',
      label: 'profileEditorSocial',
      done: Object.values(profile.socialLinks).some(Boolean),
    },
    { section: 'address', label: 'profileEditorSlug', done: !!profile.slug },
  ].sort((a, b) => Number(a.done) - Number(b.done))
  const done = items.filter(item => item.done).length
  const featured = profile.publishedWorks?.find(work => work.id === profile.featuredArtworkId)
  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(profile!.publicUrl, window.location.origin).href)
      setCopied(true)
      setCopyFailed(false)
    } catch {
      setCopyFailed(true)
    }
  }
  return (
    <div className='member-dashboard'>
      {user.artistIds.length > 1 && (
        <div className='mb-6 space-y-2'>
          <label htmlFor='workspace-artist'>{t('dashboardSelectArtist')}</label>
          <select
            id='workspace-artist'
            className='w-full rounded-md border bg-background px-3'
            value={artistId}
            onChange={e => setSelected(e.target.value)}
          >
            {user.artistIds.map((id, index) => (
              <option key={id} value={id}>
                {id === profile.id
                  ? profile.name
                  : (linkedArtists?.accountId === user.id
                      ? linkedArtists.artists.find(artist => artist.id === id)?.name
                      : null) || `${t('dashboardArtist')} ${index + 1}`}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className='member-dashboard__layout'>
        <nav aria-label={t('dashboardManage')} className='member-dashboard__nav'>
          <p className='font-serif text-xl'>{t('dashboardManage')}</p>
          <a href='#workspace-overview'>
            <UserRoundPen aria-hidden='true' />
            {t('dashboardOverview')}
          </a>
          <Link href={edit}>
            <UserRoundPen aria-hidden='true' />
            {t('profileEditorEdit')}
          </Link>
          <Link href='/archive/submit'>
            <ImagePlus aria-hidden='true' />
            {t('dashboardAddWork')}
          </Link>
          <Link href='/profile/applications'>
            <Check aria-hidden='true' />
            {t('siteMyApplications')}
          </Link>
          <a href='#account-settings'>
            <Link2 aria-hidden='true' />
            {t('dashboardAccountSettings')}
          </a>
        </nav>
        <div className='member-dashboard__body' id='workspace-overview'>
          <section className='member-dashboard__welcome'>
            <div className='flex items-start gap-5'>
              {profile.profileImage ? (
                <PortraitImage
                  src={profile.profileImage}
                  alt={profile.name}
                  width={72}
                  height={96}
                  className='rounded-sm object-cover aspect-[3/4]'
                />
              ) : (
                <span className='member-dashboard__initial' aria-hidden='true'>
                  {profile.name.slice(0, 1)}
                </span>
              )}
              <div className='min-w-0 space-y-2'>
                <p className='text-muted-foreground'>{t('dashboardArtistPage')}</p>
                <h2 className='font-serif text-3xl'>{profile.name}</h2>
                <p>{t('dashboardWelcome')}</p>
              </div>
            </div>
            <div className='flex flex-wrap gap-3'>
              <Button asChild>
                <Link href='/archive/submit'>
                  <ImagePlus className='mr-2 h-5 w-5' aria-hidden='true' />
                  {t('dashboardAddWork')}
                </Link>
              </Button>
              <Button asChild variant='outline'>
                <Link href={edit}>{t('profileEditorEdit')}</Link>
              </Button>
            </div>
          </section>
          <dl className='member-dashboard__stats'>
            <div>
              <dt>{t('dashboardProfileProgress')}</dt>
              <dd className='space-y-3'>
                <strong>{done}</strong>
                <span> / {items.length}</span>
                <progress
                  className='block w-full'
                  max={items.length}
                  value={done}
                  aria-label={t('dashboardProfileProgress')}
                />
              </dd>
            </div>
            <div>
              <dt>{t('profileEditorVisibility')}</dt>
              <dd className='text-xl font-medium'>
                {t(
                  profile.visibility === 'public'
                    ? 'profileEditorPublic'
                    : profile.visibility === 'members'
                      ? 'profileEditorMembers'
                      : 'profileEditorHidden'
                )}
              </dd>
              <dd>{t('profileEditorVisibilityHelp')}</dd>
            </div>
            <div>
              <dt>{t('profileEditorFeatured')}</dt>
              <dd className='text-xl font-medium'>
                {featured?.title || t('dashboardChooseFeatured')}
              </dd>
              <dd>
                <Link href={`${edit}#featured`} className='underline'>
                  {t('dashboardManageFeatured')}
                </Link>
              </dd>
            </div>
          </dl>
          <div className='member-dashboard__columns'>
            <section className='member-dashboard__panel' aria-labelledby='workspace-next'>
              <header>
                <h3 id='workspace-next' className='font-serif text-2xl'>
                  {t('profileEditorChecklist')}
                </h3>
                <p>{t('dashboardNextHelp')}</p>
              </header>
              <ol className='member-dashboard__tasks'>
                {items.map((item, index) => (
                  <li key={item.section}>
                    <span
                      className={
                        item.done ? 'member-dashboard__step is-done' : 'member-dashboard__step'
                      }
                      aria-hidden='true'
                    >
                      {item.done ? <Check className='h-5 w-5' /> : index + 1}
                    </span>
                    <div className='min-w-0'>
                      <p>{t(item.label)}</p>
                      <p className='text-muted-foreground'>
                        {t(item.done ? 'profileEditorDone' : 'profileEditorMissing')}
                      </p>
                    </div>
                    <Link
                      href={`${edit}#${item.section}`}
                      aria-label={`${t(item.label)} — ${t(item.done ? 'profileEditorEdit' : 'profileEditorFill')}`}
                    >
                      <span>{t(item.done ? 'profileEditorEdit' : 'profileEditorFill')}</span>
                      <ArrowUpRight className='h-6 w-6' aria-hidden='true' />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
            <section className='member-dashboard__panel' aria-labelledby='workspace-preview'>
              <header>
                <h3 id='workspace-preview' className='font-serif text-2xl'>
                  {t('dashboardPreview')}
                </h3>
                <p>{t('dashboardShareHelp')}</p>
              </header>
              {featured?.imageUrl && (
                <div className='member-dashboard__art'>
                  <PortraitImage
                    src={featured.imageUrl}
                    alt={featured.title}
                    width={360}
                    height={480}
                    className='max-h-80 w-full object-contain'
                  />
                </div>
              )}
              <div className='space-y-4 p-5'>
                <h4 className='font-serif text-2xl'>{profile.name}</h4>
                <p className='whitespace-pre-line break-words'>
                  {profile.artistMessage || t('dashboardMessageEmpty')}
                </p>
                <p className='break-all text-muted-foreground'>
                  {profile.slug ? (
                    profile.publicUrl
                  ) : (
                    <Link href={`${edit}#address`} className='underline'>
                      {t('profileEditorSlugCreate')}
                    </Link>
                  )}
                </p>
                {profile.visibility === 'public' && (
                  <Button asChild variant='outline'>
                    <Link href={profile.publicUrl} target='_blank' rel='noopener noreferrer'>
                      {t('profileEditorView')}
                      <ExternalLink className='ml-2 h-4 w-4' aria-hidden='true' />
                    </Link>
                  </Button>
                )}
                <Button type='button' variant='outline' onClick={() => void copy()}>
                  {t('profileEditorCopy')}
                </Button>
                <p role={copyFailed ? 'alert' : 'status'}>
                  {copyFailed
                    ? t('profileEditorCopyError')
                    : copied
                      ? t('profileEditorCopied')
                      : ''}
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
