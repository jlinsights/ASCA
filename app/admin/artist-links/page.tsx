import { getAccount } from '@/lib/auth/server'
import { isSuperUser } from '@/lib/auth/supabase/roles'
import { redirect } from 'next/navigation'
import { ArtistLinks } from './artist-links'

export default async function Page() {
  const account = await getAccount()
  if (!account || !isSuperUser(account)) redirect('/profile')
  return <ArtistLinks />
}
