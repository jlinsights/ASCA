'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { MemberHelp } from './member-help'
import { ArtistClaimSection } from './artist-claim-section'
import { MyContestEntries } from './my-contest-entries'
import { ArtistSpace } from './artist-space'
import { useAccount } from './session-provider'
import { useLanguage } from '@/contexts/language-context'
import { createAuthBrowserClient } from '@/lib/auth/supabase/browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import './auth.css'
import './member-profile.css'

export function AccountPanel({
  linkedArtists,
}: {
  linkedArtists?: { accountId: string; artists: { id: string; name: string }[] }
}) {
  const { user, isLoaded, error, refresh, signOut } = useAccount()
  const { t } = useLanguage()
  const search = useSearchParams()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [saved, setSaved] = useState(false)
  const currentAccount = useRef(user?.id)
  currentAccount.current = user?.id
  useEffect(() => {
    setBusy(false)
    setFailed(false)
    setSaved(false)
  }, [user?.id])
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    const accountId = user.id
    setBusy(true)
    setFailed(false)
    setSaved(false)
    try {
      const displayName = String(new FormData(event.currentTarget).get('name') || '').trim()
      const { data, error: saveError } = await createAuthBrowserClient()
        .from('account_profiles')
        .update({ display_name: displayName })
        .eq('id', user.id)
        .select('id')
        .single()
      if (saveError || !data) throw saveError
      await refresh()
      if (currentAccount.current === accountId) setSaved(true)
    } catch {
      if (currentAccount.current === accountId) setFailed(true)
    } finally {
      if (currentAccount.current === accountId) setBusy(false)
    }
  }
  if (!isLoaded) return <p role='status'>{t('authNativeBusy')}</p>
  if (error)
    return (
      <div role='alert'>
        {t('authNativeSessionError')}
        <Button onClick={() => void refresh()}>{t('authNativeRetry')}</Button>
      </div>
    )
  if (!user) return <Link href='/sign-in'>{t('authNativeSignIn')}</Link>
  return (
    <section className='container member-profile space-y-8 py-12'>
      <header className='flex flex-wrap items-end justify-between gap-4'>
        <div className='space-y-3'>
          <h1 className='font-serif text-4xl'>{t('authNativeAccount')}</h1>
          <p className='text-muted-foreground'>{t('dashboardIntro')}</p>
        </div>
        {user.role === 'admin' && (
          <Button asChild variant='outline'>
            <Link href={user.assuranceLevel === 'aal2' ? '/admin' : '/auth/mfa?next=/admin'}>
              {t('dashboardAdmin')}
            </Link>
          </Button>
        )}
      </header>
      {search.get('password') === 'updated' && (
        <p role='status'>{t('authNativePasswordUpdated')}</p>
      )}
      <ArtistSpace linkedArtists={linkedArtists} />
      {!user.artistIds.length && (
        <ArtistClaimSection defaultName={user.displayName} onChanged={() => void refresh()} />
      )}
      <MyContestEntries key={user.id} />
      <details id='account-settings'>
        <summary className='font-serif'>{t('dashboardAccountSettings')}</summary>
        <div className='space-y-6 pt-6 max-w-2xl'>
          <p className='break-all'>{user.email}</p>
          <form key={user.id} className='space-y-4' onSubmit={save}>
            <Label htmlFor='account-name'>{t('authNativeName')}</Label>
            <Input
              id='account-name'
              name='name'
              defaultValue={user.displayName}
              maxLength={100}
              required
            />
            <Button type='submit' disabled={busy}>
              {t(busy ? 'authNativeBusy' : 'dashboardSaveAccount')}
            </Button>
            {failed && (
              <p role='alert' className='text-destructive'>
                {t('authNativeUnavailable')}
              </p>
            )}
            {saved && <p role='status'>{t('profileEditorSaved')}</p>}
          </form>
          <Link href='/forgot-password' className='block underline'>
            {t('authNativeForgot')}
          </Link>
          <Button variant='outline' onClick={() => void signOut().catch(() => {})}>
            {t('siteSignOut')}
          </Button>
        </div>
      </details>
      <MemberHelp />
    </section>
  )
}
