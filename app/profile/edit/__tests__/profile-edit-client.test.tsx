import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ProfileEditClient } from '../profile-edit-client'
import { fetchArtistProfile, updateArtistProfile } from '@/lib/api/profiles'
import { useAccount } from '@/components/auth/session-provider'
import { profileEditorTranslations } from '@/lib/i18n/translations/profile-editor'
import { memberProfileTranslations } from '@/lib/i18n/translations/member-profile'

const mockRouter = { replace: jest.fn(), refresh: jest.fn() }
jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useSearchParams: () => new URLSearchParams(),
}))
jest.mock('@/components/auth/profile-photo-editor', () => ({ ProfilePhotoEditor: () => null }))
jest.mock('@/components/auth/session-provider', () => ({ useAccount: jest.fn() }))
jest.mock('@/contexts/language-context', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}))
jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))
jest.mock('@/lib/api/profiles', () => ({
  fetchArtistProfile: jest.fn(),
  updateArtistProfile: jest.fn(),
}))

const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const profile = {
  id,
  name: '작가',
  nameEn: 'Artist',
  bio: '소개',
  bioEn: 'Biography',
  birthYear: 1970,
  specialization: ['해서'],
  profileImage: null,
  slug: null,
  artistMessage: null,
  featuredArtworkId: null,
  publishedWorks: [],
  nameHanja: null,
  artName: null,
  careerEntries: [],
  socialLinks: {},
  updatedAt: null,
  publicUrl: `/artists/${id}`,
  visibility: 'hidden' as const,
}
beforeEach(() => {
  jest.clearAllMocks()
  sessionStorage.clear()
  jest.mocked(useAccount).mockReturnValue({
    isLoaded: true,
    isSignedIn: true,
    user: { id: 'account-uuid', artistIds: [id] },
  } as any)
  jest.mocked(fetchArtistProfile).mockResolvedValue({ data: profile, error: null })
  jest.mocked(updateArtistProfile).mockResolvedValue({ data: profile, error: null })
})

it('loads the artist UUID and saves only supported fields, including clearing birth year', async () => {
  render(<ProfileEditClient />)
  const name = await screen.findByLabelText('profileEditorNameEn')
  expect(name).toHaveValue('Artist')
  expect(fetchArtistProfile).toHaveBeenCalledWith(id)
  fireEvent.change(name, { target: { value: 'Updated' } })
  fireEvent.change(screen.getByLabelText('profileEditorBirth'), { target: { value: '' } })
  fireEvent.change(screen.getByLabelText('profileEditorSpecialties'), {
    target: { value: '해서, 행서,' },
  })
  expect(screen.getByLabelText('profileEditorSpecialties')).toHaveValue('해서, 행서,')
  fireEvent.change(screen.getByLabelText('profileEditorBio'), {
    target: { value: 'Updated biography' },
  })
  fireEvent.submit(screen.getByRole('button', { name: 'profileEditorSave' }).closest('form')!)
  await waitFor(() =>
    expect(updateArtistProfile).toHaveBeenCalledWith(
      id,
      {
        name: '작가',
        nameHanja: '',
        artistMessage: '',
        featuredArtworkId: null,
        careerEntries: [],
        socialLinks: {},
        removePhoto: false,
        expectedUpdatedAt: null,
        nameEn: 'Updated',
        bio: 'Updated biography',
        bioEn: 'Biography',
        birthYear: null,
        specialization: ['해서', '행서'],
      },
      undefined
    )
  )
  expect(await screen.findByRole('status')).toHaveTextContent('profileEditorSaved')
  expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  expect(screen.getByText('profileEditorHidden')).toBeInTheDocument()
  expect(screen.getByLabelText('profileEditorName')).not.toHaveAttribute('readonly')
})

it('shows save failures and never reports success', async () => {
  jest
    .mocked(updateArtistProfile)
    .mockResolvedValue({ data: null, error: { message: 'Rejected', code: 'FORBIDDEN' } })
  render(<ProfileEditClient />)
  await screen.findByLabelText('profileEditorName')
  fireEvent.change(screen.getByLabelText('profileEditorBio'), {
    target: { value: 'Updated biography' },
  })
  fireEvent.submit(screen.getByRole('button', { name: 'profileEditorSave' }).closest('form')!)
  expect(await screen.findByRole('alert')).toHaveTextContent('profileEditorSaveError')
  expect(screen.queryByText('profileEditorSaved')).not.toBeInTheDocument()
})

it('does not invent or edit an artist when the account is unlinked', async () => {
  jest.mocked(useAccount).mockReturnValue({
    isLoaded: true,
    isSignedIn: true,
    user: { id: 'account-uuid', artistIds: [] },
  } as any)
  render(<ProfileEditClient />)
  expect(await screen.findByText('authNativeUnlinked')).toBeInTheDocument()
  expect(fetchArtistProfile).not.toHaveBeenCalled()
  expect(updateArtistProfile).not.toHaveBeenCalled()
})

it('leaves the editor and shows the unlinked state when ownership is removed', async () => {
  const { rerender } = render(<ProfileEditClient />)
  await screen.findByLabelText('profileEditorName')
  jest.mocked(useAccount).mockReturnValue({
    isLoaded: true,
    isSignedIn: true,
    user: { id: 'account-uuid', artistIds: [] },
  } as any)
  rerender(<ProfileEditClient />)
  expect(await screen.findByText('authNativeUnlinked')).toBeInTheDocument()
  expect(screen.queryByLabelText('profileEditorName')).not.toBeInTheDocument()
  expect(updateArtistProfile).not.toHaveBeenCalled()
})

it('does not present an empty editable form when loading fails', async () => {
  jest
    .mocked(fetchArtistProfile)
    .mockResolvedValue({ data: null, error: { message: 'Unavailable' } })
  render(<ProfileEditClient />)
  expect(await screen.findByRole('alert')).toHaveTextContent('profileEditorLoadError')
  expect(screen.queryByRole('button', { name: 'profileEditorSave' })).not.toBeInTheDocument()
})

it('provides the same editor translation keys in all supported languages', () => {
  const expected = Object.keys(profileEditorTranslations.ko).sort()
  for (const values of Object.values(profileEditorTranslations)) {
    expect(Object.keys(values).sort()).toEqual(expected)
    expect(Object.values(values).every(value => value.trim().length > 0)).toBe(true)
  }
  for (const values of Object.values(memberProfileTranslations))
    expect(Object.keys(values).sort()).toEqual(Object.keys(memberProfileTranslations.ko).sort())
})

it('restores unfinished career rows and social links without losing the biography', async () => {
  const draft = {
    slug: '',
    name: '',
    nameEn: 'Artist',
    nameHanja: '',
    artName: '',
    artistMessage: 'A new idea',
    featuredArtworkId: null,
    bio: 'Unfinished biography',
    bioEn: '',
    birthYear: null,
    specialization: [],
    careerEntries: [{ year: null, text: '' }],
    socialLinks: { website: 'https://' },
  }
  sessionStorage.setItem(
    `asca-profile-v1:account-uuid:${id}`,
    JSON.stringify({ form: draft, specialties: '' })
  )
  render(<ProfileEditClient />)
  fireEvent.click(await screen.findByRole('button', { name: 'profileEditorRestore' }))
  expect(screen.getByLabelText('profileEditorBio')).toHaveValue('Unfinished biography')
  expect(screen.getByLabelText('profileEditorCareerText')).toHaveValue('')
  expect(screen.getByLabelText('profileSocialwebsite')).toHaveValue('https://')
})
it('does not send an unchanged art name when saving another field', async () => {
  jest
    .mocked(fetchArtistProfile)
    .mockResolvedValue({ data: { ...profile, artName: '試驗' }, error: null })
  render(<ProfileEditClient />)
  fireEvent.change(await screen.findByLabelText('profileEditorBio'), {
    target: { value: 'Changed biography' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'profileEditorSave' }))
  await waitFor(() => expect(updateArtistProfile).toHaveBeenCalled())
  expect(jest.mocked(updateArtistProfile).mock.calls[0]?.[1]).not.toHaveProperty('artName')
})

it('ignores an old save response after the linked account and artist change', async () => {
  let finishOldSave!: (value: { data: typeof profile; error: null }) => void
  jest.mocked(updateArtistProfile).mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finishOldSave = resolve
      })
  )
  const { rerender } = render(<ProfileEditClient />)
  await screen.findByLabelText('profileEditorName')
  fireEvent.change(screen.getByLabelText('profileEditorBio'), {
    target: { value: 'Updated biography' },
  })
  fireEvent.submit(screen.getByRole('button', { name: 'profileEditorSave' }).closest('form')!)
  await waitFor(() => expect(updateArtistProfile).toHaveBeenCalledTimes(1))
  const next = { ...profile, id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', name: '다른 작가' }
  jest.mocked(useAccount).mockReturnValue({
    isLoaded: true,
    isSignedIn: true,
    user: { id: 'new-account', artistIds: [next.id] },
  } as any)
  jest.mocked(fetchArtistProfile).mockResolvedValue({ data: next, error: null })
  rerender(<ProfileEditClient />)
  await waitFor(() => expect(screen.getByLabelText('profileEditorName')).toHaveValue('다른 작가'))
  await act(async () => {
    finishOldSave({ data: { ...profile, name: '늦게 저장된 이름' }, error: null })
  })
  expect(screen.getByLabelText('profileEditorName')).toHaveValue('다른 작가')
  expect(screen.queryByText('profileEditorSaved')).not.toBeInTheDocument()
  jest.mocked(updateArtistProfile).mockResolvedValue({ data: next, error: null })
  fireEvent.change(screen.getByLabelText('profileEditorBio'), {
    target: { value: 'Updated biography' },
  })
  fireEvent.submit(screen.getByRole('button', { name: 'profileEditorSave' }).closest('form')!)
  await waitFor(() =>
    expect(updateArtistProfile).toHaveBeenLastCalledWith(
      next.id,
      expect.objectContaining({ nameEn: 'Artist' }),
      undefined
    )
  )
  expect(jest.mocked(updateArtistProfile).mock.calls.at(-1)?.[1]).toHaveProperty(
    'name',
    '다른 작가'
  )
})
