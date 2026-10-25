'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAccount } from './session-provider'
import { useLanguage } from '@/contexts/language-context'
import { fetchArtistProfile } from '@/lib/api/profiles'
import type { ArtistProfileEditorData } from '@/lib/types/profile-editor'
import { PortraitImage } from '@/components/artists/portrait-image'
import { Button } from '@/components/ui/button'
import './member-profile.css'

export function ArtistSpace() {
  const { user } = useAccount()
  const { t } = useLanguage()
  const [profiles, setProfiles] = useState<ArtistProfileEditorData[]>([])
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const identity = `${user?.id ?? ''}:${user?.artistIds.join(',') ?? ''}`
  const [loadedIdentity, setLoadedIdentity] = useState('')
  useEffect(() => {
    let active = true
    setFailed(false)
    setProfiles([])
    setLoadedIdentity('')
    void Promise.all((user?.artistIds ?? []).map(fetchArtistProfile)).then(results => {
      if (!active) return
      setFailed(results.some(result => result.error || !result.data))
      setProfiles(results.flatMap(result => (result.data ? [result.data] : [])))
      setLoadedIdentity(identity)
    })
    return () => {
      active = false
    }
    // The identity includes every artist ID and the account ID.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identity, attempt])
  if (!user?.artistIds.length) return null
  if (loadedIdentity !== identity) return <p role='status'>{t('authNativeBusy')}</p>
  return (
    <div className='member-profile space-y-8'>
      {failed && (
        <div role='alert'>
          <p>{t('profileEditorLoadError')}</p>
          <Button variant='outline' onClick={() => setAttempt(value => value + 1)}>
            {t('authNativeRetry')}
          </Button>
        </div>
      )}
      {profiles.map(profile => {
        const edit = `/profile/edit?artist=${profile.id}`
        const items = [
          { section: 'photo', label: 'profileEditorPhoto', done: !!profile.profileImage },
          {
            section: 'message',
            label: 'profileEditorMessage',
            done: !!profile.artistMessage?.trim(),
          },
          {
            section: 'featured',
            label: 'profileEditorFeatured',
            done: !!profile.featuredArtworkId,
          },
          { section: 'bio', label: 'profileEditorBio', done: !!profile.bio?.trim() },
          { section: 'career', label: 'profileEditorCareer', done: !!profile.careerEntries.length },
          {
            section: 'social',
            label: 'profileEditorSocial',
            done: Object.values(profile.socialLinks).some(Boolean),
          },
        ].sort((a, b) => Number(a.done) - Number(b.done))
        return (
          <section key={profile.id} className='space-y-4 border p-4'>
            {profile.profileImage && (
              <PortraitImage
                src={profile.profileImage}
                alt={profile.name}
                width={120}
                height={160}
                className='object-cover aspect-[3/4]'
              />
            )}
            <h2 className='font-serif text-2xl'>{profile.name}</h2>
            <div className='flex flex-wrap gap-3'>
              <Button asChild>
                <Link href={edit}>{t('profileEditorEdit')}</Link>
              </Button>
              {profile.visibility === 'public' && (
                <Button asChild variant='outline'>
                  <Link href={profile.publicUrl}>{t('profileEditorView')}</Link>
                </Button>
              )}
            </div>
            <h3>{t('profileEditorChecklist')}</h3>
            <ol className='space-y-4'>
              {items.map((item, i) => (
                <li
                  key={item.section}
                  className='flex flex-wrap justify-between gap-2 border-t pt-3'
                >
                  <span>
                    {i + 1}. {t(item.label)} ·{' '}
                    {t(item.done ? 'profileEditorDone' : 'profileEditorMissing')}
                  </span>
                  <Link
                    href={`${edit}#${item.section}`}
                    className='underline member-action inline-flex items-center'
                  >
                    {t(item.done ? 'profileEditorEdit' : 'profileEditorFill')}
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
