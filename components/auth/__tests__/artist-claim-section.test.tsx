import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ArtistClaimSection } from '../artist-claim-section'

jest.mock('@/contexts/language-context', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}))

const fetchMock = jest.fn()
const originalFetch = global.fetch
const json = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
})
const candidate = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  name: '시험작가',
  nameZh: '試驗作家',
  artNameKo: null,
  artNameHanja: '素石',
  membershipType: '초대작가',
}

beforeEach(() => {
  fetchMock.mockReset()
  global.fetch = fetchMock
})
afterAll(() => {
  global.fetch = originalFetch
})

const bodyOf = (call: number) => JSON.parse(fetchMock.mock.calls[call][1].body)

it('searches public artists, pre-fills the form from the pick, and requests a link', async () => {
  const onChanged = jest.fn()
  fetchMock
    .mockResolvedValueOnce(json({ data: [] }))
    .mockResolvedValueOnce(json({ artists: [candidate], total: 1 }))
    .mockResolvedValueOnce(json({ data: { id: 'c1' } }, 201))
    .mockResolvedValueOnce(
      json({ data: [{ id: 'c1', claimed_name: '시험작가', status: 'pending' }] })
    )
  render(<ArtistClaimSection defaultName='계정 이름' onChanged={onChanged} />)

  fireEvent.change(await screen.findByLabelText('claimSearchLabel'), {
    target: { value: '시험' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'claimSearch' }))
  expect(fetchMock.mock.calls[1][0]).toBe('/api/artists?q=%EC%8B%9C%ED%97%98&limit=8')

  fireEvent.click(await screen.findByRole('button', { name: 'claimPick' }))
  expect(screen.getByLabelText('claimName')).toHaveValue('시험작가')
  expect(screen.getByLabelText('claimNameHanja')).toHaveValue('試驗作家')
  expect(screen.getByLabelText('claimArtName')).toHaveValue('素石')
  fireEvent.change(screen.getByLabelText('claimNote'), { target: { value: '2019 대상' } })
  fireEvent.click(screen.getByRole('button', { name: 'claimSubmit' }))

  expect(await screen.findByText('claimPending')).toBeInTheDocument()
  expect(fetchMock.mock.calls[2][0]).toBe('/api/profile/artist-claims')
  expect(fetchMock.mock.calls[2][1].method).toBe('POST')
  expect(bodyOf(2)).toEqual({
    artistId: candidate.id,
    claimedName: '시험작가',
    claimedNameHanja: '試驗作家',
    claimedArtName: '素石',
    note: '2019 대상',
  })
  expect(onChanged).toHaveBeenCalled()
})

it('sends an unlisted request with no artist id, using the account name', async () => {
  fetchMock
    .mockResolvedValueOnce(json({ data: [] }))
    .mockResolvedValueOnce(json({ data: { id: 'c2' } }, 201))
    .mockResolvedValueOnce(json({ data: [] }))
  render(<ArtistClaimSection defaultName='계정 이름' />)
  fireEvent.click(await screen.findByRole('button', { name: 'claimUnlisted' }))
  expect(screen.getByLabelText('claimName')).toHaveValue('계정 이름')
  fireEvent.click(screen.getByRole('button', { name: 'claimSubmit' }))
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3))
  expect(bodyOf(1)).toMatchObject({ artistId: null, claimedName: '계정 이름' })
})

it('explains an already-linked page and keeps the form open', async () => {
  fetchMock
    .mockResolvedValueOnce(json({ data: [] }))
    .mockResolvedValueOnce(json({ code: 'ARTIST_ALREADY_LINKED' }, 409))
  render(<ArtistClaimSection defaultName='이름' />)
  fireEvent.click(await screen.findByRole('button', { name: 'claimUnlisted' }))
  fireEvent.click(screen.getByRole('button', { name: 'claimSubmit' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('claimErrorLinked')
  expect(screen.getByRole('button', { name: 'claimSubmit' })).toBeInTheDocument()
})

it('shows a pending request and withdraws it', async () => {
  fetchMock
    .mockResolvedValueOnce(
      json({ data: [{ id: 'c3', claimed_name: '대기 작가', status: 'pending' }] })
    )
    .mockResolvedValueOnce(json({ data: { id: 'c3' } }))
    .mockResolvedValueOnce(json({ data: [] }))
  render(<ArtistClaimSection defaultName='이름' />)
  expect(await screen.findByText(/대기 작가/)).toBeInTheDocument()
  expect(screen.queryByLabelText('claimSearchLabel')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'claimWithdraw' }))
  await waitFor(() => expect(screen.getByLabelText('claimSearchLabel')).toBeInTheDocument())
  expect(fetchMock.mock.calls[1]).toEqual([
    '/api/profile/artist-claims/c3',
    { method: 'DELETE', credentials: 'include' },
  ])
})

it('shows the office note on the latest rejected request', async () => {
  fetchMock.mockResolvedValueOnce(
    json({
      data: [{ id: 'c4', claimed_name: '작가', status: 'rejected', decision_note: '자료 부족' }],
    })
  )
  render(<ArtistClaimSection defaultName='이름' />)
  expect(await screen.findByText('claimRejected')).toBeInTheDocument()
  expect(screen.getByText(/자료 부족/)).toBeInTheDocument()
})

it('explains what linking unlocks and marks the current step', async () => {
  fetchMock.mockResolvedValueOnce(json({ data: [] }))
  render(<ArtistClaimSection defaultName='이름' />)
  expect(await screen.findByText('claimBenefitPhoto')).toBeInTheDocument()
  expect(screen.getByText('claimBenefitCareer')).toBeInTheDocument()
  expect(screen.getByText('claimBenefitWorks')).toBeInTheDocument()
  expect(screen.getByText('claimKeepNote')).toBeInTheDocument()
  // 검색 칸 이름표가 화면에 보인다 (예전에는 화면 읽기 프로그램 전용이었다)
  expect(screen.getByText('claimSearchLabel')).not.toHaveClass('sr-only')
  const steps = screen.getAllByRole('listitem').filter(item => item.closest('ol'))
  expect(steps).toHaveLength(3)
  expect(steps[0]).toHaveAttribute('aria-current', 'step')
  expect(steps[1]).not.toHaveAttribute('aria-current')
})

it('moves the current step to sending, and "choose again" does not send a request', async () => {
  fetchMock
    .mockResolvedValueOnce(json({ data: [] }))
    .mockResolvedValueOnce(json({ artists: [candidate], total: 1 }))
  render(<ArtistClaimSection defaultName='이름' />)
  fireEvent.change(await screen.findByLabelText('claimSearchLabel'), {
    target: { value: '시험' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'claimSearch' }))
  fireEvent.click(await screen.findByRole('button', { name: 'claimPick' }))
  expect(screen.getByText('claimStep2').closest('li')).toHaveAttribute('aria-current', 'step')
  // 혜택 안내는 고른 뒤에는 접어 요청 칸에 집중하게 한다
  expect(screen.queryByText('claimBenefitPhoto')).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'claimChange' }))
  expect(await screen.findByLabelText('claimSearchLabel')).toBeInTheDocument()
  // 다시 고르기는 요청을 보내지 않는다 (불러오기·검색 두 번만)
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

it('marks the office check as the current step while a request is pending', async () => {
  fetchMock.mockResolvedValueOnce(
    json({ data: [{ id: 'c5', claimed_name: '대기 작가', status: 'pending' }] })
  )
  render(<ArtistClaimSection defaultName='이름' />)
  expect(await screen.findByText('claimStep3')).toBeInTheDocument()
  expect(screen.getByText('claimStep3').closest('li')).toHaveAttribute('aria-current', 'step')
})
