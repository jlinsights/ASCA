'use client'

import { useState, type FormEvent } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

type Account = { account_id: string; email: string; display_name: string }
type Artist = { id: string; name: string }

export function ArtistLinks() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [artists, setArtists] = useState<Artist[]>([])
  const [accountId, setAccountId] = useState('')
  const [artistId, setArtistId] = useState('')
  const [owner, setOwner] = useState<string | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true); setOwner(undefined); setArtistId(''); setAccountId(''); setMessage('')
    try {
      const responses = await Promise.all([
        fetch(`/api/admin/artist-links?email=${encodeURIComponent(String(form.get('email')))}`),
        fetch(`/api/admin/artists?q=${encodeURIComponent(String(form.get('artist')))}&limit=20`),
      ])
      if (responses.some(response => !response.ok)) throw Error()
      const [a, b] = await Promise.all(responses.map(response => response.json()))
      setAccounts(a.data); setArtists(b.artists)
      if (!a.data.length || !b.artists.length) setMessage('계정 또는 작가가 없습니다. 이메일 인증을 완료했는지 확인해 주세요.')
    } catch { setMessage('검색에 실패했습니다. 다시 시도해 주세요.') }
    finally { setBusy(false) }
  }
  async function selectArtist(id: string) {
    setBusy(true); setOwner(undefined); setArtistId(id); setMessage('')
    try {
      const response = await fetch(`/api/admin/artist-links?artistId=${id}`)
      if (!response.ok) throw Error()
      setOwner((await response.json()).accountId)
    } catch { setMessage('현재 연결을 조회하지 못했습니다.') }
    finally { setBusy(false) }
  }
  async function save(unlink: boolean) {
    if (owner === undefined) return
    setBusy(true); setMessage('')
    try {
      const response = await fetch('/api/admin/artist-links', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ artistId, accountId: unlink ? null : accountId, expectedAccountId: owner }),
      })
      if (response.status === 409) { setOwner(undefined); setMessage('연결이 변경됐습니다. 작가를 다시 선택해 주세요.'); return }
      if (!response.ok) throw Error()
      setOwner(unlink ? null : accountId)
      setMessage(unlink ? '연결을 해제했습니다. 해당 계정의 자동 재연결도 중지했습니다.' : '계정과 작가를 연결했습니다.')
    } catch { setMessage('저장에 실패했습니다. 다시 시도해 주세요.') }
    finally { setBusy(false) }
  }
  return <section className='max-w-2xl space-y-6'>
    <h1 className='font-serif text-3xl'>계정–작가 연결</h1>
    <p>인증된 계정을 검색하고 연결할 작가를 선택하세요. 연결 변경은 즉시 권한에 반영됩니다.</p>
    <form onSubmit={search} className='space-y-3'>
      <Label htmlFor='link-email'>계정 이메일 (정확히 입력)</Label>
      <Input id='link-email' name='email' type='email' required disabled={busy} />
      <Label htmlFor='link-artist'>작가 이름 검색</Label>
      <Input id='link-artist' name='artist' required disabled={busy} />
      <Button disabled={busy}>검색</Button>
    </form>
    {!!accounts.length && <div><Label htmlFor='link-account'>계정</Label>
      <select id='link-account' value={accountId} onChange={e => setAccountId(e.target.value)} disabled={busy} className='block w-full border p-3'>
        <option value=''>계정 선택</option>{accounts.map(a => <option key={a.account_id} value={a.account_id}>{a.display_name} ({a.email})</option>)}
      </select></div>}
    {!!artists.length && <div><Label htmlFor='link-selected-artist'>작가</Label>
      <select id='link-selected-artist' value={artistId} onChange={e => void selectArtist(e.target.value)} disabled={busy} className='block w-full border p-3'>
        <option value=''>작가 선택</option>{artists.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select></div>}
    {owner !== undefined && <p>현재 연결: {owner ?? '없음'}</p>}
    <div className='flex gap-3'>
      <Button disabled={busy || !accountId || owner === undefined} onClick={() => void save(false)}>연결</Button>
      <Button variant='outline' disabled={busy || !owner} onClick={() => void save(true)}>연결 해제</Button>
    </div>
    <p role='status' aria-live='polite'>{message}</p>
  </section>
}
