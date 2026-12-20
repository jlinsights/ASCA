'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Camera, Check, Images, PenLine } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import './artist-claim.css'

interface Claim {
  id: string
  artist_id: string | null
  claimed_name: string
  status: string
  decision_note: string | null
}

interface Candidate {
  id: string
  name: string
  nameZh: string | null
  artNameKo: string | null
  artNameHanja: string | null
  membershipType: string | null
}

const CLAIMS_URL = '/api/profile/artist-claims'
const SEARCH_LIMIT = 8
const STEPS = ['claimStep1', 'claimStep2', 'claimStep3'] as const
const BENEFITS = [
  { key: 'claimBenefitPhoto', Icon: Camera },
  { key: 'claimBenefitCareer', Icon: PenLine },
  { key: 'claimBenefitWorks', Icon: Images },
] as const

async function readJson<T>(response: Response): Promise<T | null> {
  return (await response.json().catch(() => null)) as T | null
}

/**
 * 아직 작가 페이지와 연결되지 않은 계정에만 보인다 — 연결 요청·대기·반려 상태를 다룬다.
 * 처음 보는 작가(고령 작가 포함)가 "왜·어떻게"를 한눈에 알도록 ① 연결하면 할 수 있는 일
 * ② 세 단계 안내(지금 단계 표시) ③ 큰 검색 칸 순서로 놓는다.
 */
export function ArtistClaimSection({
  defaultName,
  onChanged,
}: {
  defaultName: string
  onChanged?: () => void
}) {
  const { t } = useLanguage()
  const [claims, setClaims] = useState<Claim[] | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Candidate[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [selected, setSelected] = useState<Candidate | null>(null)
  const [unlisted, setUnlisted] = useState(false)

  const load = useCallback(async () => {
    try {
      const response = await fetch(CLAIMS_URL, { credentials: 'include' })
      if (!response.ok) throw new Error()
      setClaims((await readJson<{ data: Claim[] }>(response))?.data ?? [])
    } catch {
      setClaims([])
      setFailed('claimError')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = query.trim()
    if (!term) return
    setSearching(true)
    try {
      const params = new URLSearchParams({ q: term, limit: String(SEARCH_LIMIT) })
      const response = await fetch(`/api/artists?${params}`)
      setResults(
        response.ok ? ((await readJson<{ artists: Candidate[] }>(response))?.artists ?? []) : []
      )
    } catch {
      setResults([])
    } finally {
      setSearching(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const field = (name: string) => String(form.get(name) ?? '').trim()
    setBusy(true)
    setFailed(null)
    try {
      const response = await fetch(CLAIMS_URL, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          artistId: selected?.id ?? null,
          claimedName: field('claimedName'),
          claimedNameHanja: field('claimedNameHanja'),
          claimedArtName: field('claimedArtName'),
          note: field('note'),
        }),
      })
      if (!response.ok) {
        const body = await readJson<{ code?: string }>(response)
        setFailed(body?.code === 'ARTIST_ALREADY_LINKED' ? 'claimErrorLinked' : 'claimError')
        return
      }
      setSelected(null)
      setUnlisted(false)
      await load()
      onChanged?.()
    } finally {
      setBusy(false)
    }
  }

  async function withdraw(claim: Claim) {
    setBusy(true)
    setFailed(null)
    try {
      const response = await fetch(`${CLAIMS_URL}/${claim.id}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      if (!response.ok) setFailed('claimError')
      await load()
    } finally {
      setBusy(false)
    }
  }

  if (!claims) return <p role='status'>{t('authNativeBusy')}</p>
  const pending = claims.find(claim => claim.status === 'pending')
  const rejected = claims[0]?.status === 'rejected' ? claims[0] : null
  const choosing = Boolean(selected) || unlisted
  // 1: 찾기, 2: 요청 보내기, 3: 사무국 확인
  const step = pending ? 3 : choosing ? 2 : 1

  return (
    <section aria-labelledby='artist-claim-title' className='asca-claim'>
      <header className='asca-claim__head'>
        <p className='asca-claim__eyebrow'>{t('claimEyebrow')}</p>
        <h2 id='artist-claim-title' className='asca-claim__title'>
          {t('claimTitle')}
        </h2>
        {!pending && <p className='asca-claim__lead'>{t('claimIntro')}</p>}
      </header>

      {failed && (
        <p role='alert' className='asca-claim__alert'>
          {t(failed)}
        </p>
      )}

      <div
        className={step === 1 ? 'asca-claim__guide' : 'asca-claim__guide asca-claim__guide--steps'}
      >
        {step === 1 && (
          <div className='asca-claim__benefits'>
            <h3 className='asca-claim__subtitle'>{t('claimBenefitsTitle')}</h3>
            <ul>
              {BENEFITS.map(({ key, Icon }) => (
                <li key={key}>
                  <Icon aria-hidden='true' className='asca-claim__benefit-icon' />
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
            <p className='asca-claim__keep'>{t('claimKeepNote')}</p>
          </div>
        )}
        <div className='asca-claim__steps'>
          <h3 className='asca-claim__subtitle'>{t('claimStepsTitle')}</h3>
          <ol>
            {STEPS.map((key, index) => {
              const number = index + 1
              const state = number < step ? 'done' : number === step ? 'current' : 'next'
              return (
                <li
                  key={key}
                  className={`asca-claim__step asca-claim__step--${state}`}
                  aria-current={state === 'current' ? 'step' : undefined}
                >
                  <span className='asca-claim__step-mark' aria-hidden='true'>
                    {state === 'done' ? <Check className='asca-claim__step-check' /> : number}
                  </span>
                  <span>{t(key)}</span>
                </li>
              )
            })}
          </ol>
        </div>
      </div>

      {pending ? (
        <div className='asca-claim__panel asca-claim__panel--pending'>
          <p role='status' className='asca-claim__pending'>
            {t('claimPending')}
          </p>
          <p className='asca-claim__muted'>
            {t('claimRequested')}: <strong>{pending.claimed_name}</strong>
          </p>
          <Button variant='outline' disabled={busy} onClick={() => void withdraw(pending)}>
            {t('claimWithdraw')}
          </Button>
        </div>
      ) : (
        <>
          {rejected && (
            <div className='asca-claim__rejected'>
              <p>{t('claimRejected')}</p>
              {rejected.decision_note && (
                <p className='mt-1'>
                  {t('claimDecisionNote')}: {rejected.decision_note}
                </p>
              )}
            </div>
          )}
          {!choosing && (
            <div className='asca-claim__panel'>
              <form className='asca-claim__search' onSubmit={search} role='search'>
                <Label htmlFor='claim-search' className='asca-claim__label'>
                  {t('claimSearchLabel')}
                </Label>
                <p id='claim-search-hint' className='asca-claim__muted'>
                  {t('claimSearchHint')}
                </p>
                <div className='asca-claim__search-row'>
                  <Input
                    id='claim-search'
                    type='search'
                    value={query}
                    maxLength={50}
                    placeholder={t('claimSearchPlaceholder')}
                    aria-describedby='claim-search-hint'
                    onChange={event => setQuery(event.target.value)}
                  />
                  <Button type='submit' disabled={searching}>
                    {t(searching ? 'claimSearching' : 'claimSearch')}
                  </Button>
                </div>
              </form>
              {results && results.length === 0 && (
                <p role='status' className='asca-claim__muted'>
                  {t('claimNoResults')}
                </p>
              )}
              {results && results.length > 0 && (
                <>
                  <p role='status' className='asca-claim__muted'>
                    {t('claimResultsHint')}
                  </p>
                  <ul className='asca-claim__results'>
                    {results.map(candidate => (
                      <li key={candidate.id} className='asca-claim__result'>
                        <CandidateLabel candidate={candidate} />
                        <Button onClick={() => setSelected(candidate)}>{t('claimPick')}</Button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <div className='asca-claim__unlisted'>
                <p>{t('claimUnlistedLead')}</p>
                <Button variant='outline' onClick={() => setUnlisted(true)}>
                  {t('claimUnlisted')}
                </Button>
              </div>
            </div>
          )}
          {choosing && (
            <form className='asca-claim__panel asca-claim__form' onSubmit={submit}>
              <div>
                <h3 className='asca-claim__subtitle'>{t('claimFormTitle')}</h3>
                <p className='asca-claim__muted'>{t('claimFormLead')}</p>
              </div>
              {selected ? (
                <div className='asca-claim__picked'>
                  <div>
                    <p className='asca-claim__muted'>{t('claimSelected')}</p>
                    <CandidateLabel candidate={selected} />
                  </div>
                  <Button type='button' variant='ghost' onClick={() => setSelected(null)}>
                    {t('claimChange')}
                  </Button>
                </div>
              ) : (
                <div className='asca-claim__picked'>
                  <p>{t('claimUnlistedHint')}</p>
                  <Button type='button' variant='ghost' onClick={() => setUnlisted(false)}>
                    {t('claimChange')}
                  </Button>
                </div>
              )}
              <ClaimField
                id='claimedName'
                label={t('claimName')}
                required
                defaultValue={selected?.name ?? defaultName}
              />
              <ClaimField
                id='claimedNameHanja'
                label={t('claimNameHanja')}
                defaultValue={selected?.nameZh ?? ''}
              />
              <ClaimField
                id='claimedArtName'
                label={t('claimArtName')}
                defaultValue={selected?.artNameHanja ?? selected?.artNameKo ?? ''}
              />
              <div className='asca-claim__field'>
                <Label htmlFor='claim-note' className='asca-claim__label'>
                  {t('claimNote')}
                </Label>
                <Textarea
                  id='claim-note'
                  name='note'
                  maxLength={1000}
                  rows={3}
                  aria-describedby='claim-note-hint'
                />
                <p id='claim-note-hint' className='asca-claim__muted'>
                  {t('claimNoteHint')}
                </p>
              </div>
              <Button type='submit' size='lg' className='asca-claim__submit' disabled={busy}>
                {t(busy ? 'authNativeBusy' : 'claimSubmit')}
              </Button>
            </form>
          )}
        </>
      )}
    </section>
  )
}

function CandidateLabel({ candidate }: { candidate: Candidate }) {
  const artName = candidate.artNameHanja ?? candidate.artNameKo
  return (
    <div className='asca-claim__candidate'>
      <p className='asca-claim__candidate-name'>
        {candidate.name}
        {candidate.nameZh && <span className='asca-claim__candidate-zh'>{candidate.nameZh}</span>}
      </p>
      {(artName || candidate.membershipType) && (
        <p className='asca-claim__muted'>
          {[artName, candidate.membershipType].filter(Boolean).join(' · ')}
        </p>
      )}
    </div>
  )
}

function ClaimField({
  id,
  label,
  defaultValue,
  required,
}: {
  id: string
  label: string
  defaultValue: string
  required?: boolean
}) {
  return (
    <div className='asca-claim__field'>
      <Label htmlFor={`claim-${id}`} className='asca-claim__label'>
        {label}
      </Label>
      <Input
        id={`claim-${id}`}
        name={id}
        defaultValue={defaultValue}
        maxLength={100}
        required={required}
      />
    </div>
  )
}
