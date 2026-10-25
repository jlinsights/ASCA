import { redirect } from 'next/navigation'
import { getAccount } from '@/lib/auth/server'
import { AccountPanel } from '@/components/auth/account-panel'
import { archiveWriter } from '@/lib/archive/writer'

export const dynamic = 'force-dynamic'
export default async function Page() {
  const account = await getAccount()
  if (!account) redirect('/sign-in')
  let artists: { id: string; name: string }[] = []
  if (account.artistIds.length) {
    const result = await archiveWriter()
      .from('artists')
      .select('id,name')
      .eq('claimed_by_user_id', account.id)
      .in('id', account.artistIds)
      .order('name')
    if (result.error) throw new Error('PROFILE_UNAVAILABLE')
    artists = result.data ?? []
  }
  return <AccountPanel linkedArtists={{ accountId: account.id, artists }} />
}
