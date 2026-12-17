import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ProfileEditClient } from '../profile-edit-client'
import { fetchArtistProfile, updateArtistProfile, uploadArtistPortrait } from '@/lib/api/profiles'
import { useAccount } from '@/components/auth/session-provider'
import { profileEditorTranslations } from '@/lib/i18n/translations/profile-editor'

const mockRouter = { replace: jest.fn() }
jest.mock('next/navigation', () => ({ useRouter: () => mockRouter }))
jest.mock('@/components/auth/session-provider', () => ({ useAccount: jest.fn() }))
jest.mock('@/contexts/language-context', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}))
jest.mock('@/components/layout/layout-footer', () => ({ LayoutFooter: () => null }))
jest.mock('@/lib/api/profiles', () => ({
  fetchArtistProfile: jest.fn(),
  updateArtistProfile: jest.fn(),
  uploadArtistPortrait: jest.fn(),
}))
jest.mock('@/lib/profile/shrink-photo', () => ({ shrinkPhoto: async (file: Blob) => file }))

const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const profile = {
  id,
  name: '작가',
  membershipType: '초대작가',
  nameEn: 'Artist',
  artNameKo: null,
  artNameHanja: null,
  bio: '소개',
  bioEn: 'Biography',
  bioJa: null,
  bioZh: null,
  birthYear: 1970,
  specialization: ['해서'],
  awards: [] as string[],
  exhibitions: [] as string[],
  profileImage: null as string | null,
  visibility: 'hidden' as 'public' | 'members' | 'hidden',
}
beforeEach(() => {
  jest.clearAllMocks()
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
  fireEvent.submit(screen.getByRole('button', { name: 'authNativeSave' }).closest('form')!)
  await waitFor(() =>
    expect(updateArtistProfile).toHaveBeenCalledWith(id, {
      nameEn: 'Updated',
      birthYear: null,
      specialization: ['해서', '행서'],
    })
  )
  expect(await screen.findByRole('status')).toHaveTextContent('profileEditorSaved')
  expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  expect(screen.getByText('profileEditorHidden')).toBeInTheDocument()
  expect(screen.getByLabelText('profileEditorName')).toHaveAttribute('readonly')
})

it('shows save failures and never reports success', async () => {
  jest
    .mocked(updateArtistProfile)
    .mockResolvedValue({ data: null, error: { message: 'Rejected', code: 'FORBIDDEN' } })
  render(<ProfileEditClient />)
  fireEvent.change(await screen.findByLabelText('profileEditorNameEn'), {
    target: { value: 'Changed' },
  })
  fireEvent.submit(screen.getByRole('button', { name: 'authNativeSave' }).closest('form')!)
  expect(await screen.findByRole('alert')).toHaveTextContent('authNativeUnavailable')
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
  expect(screen.queryByRole('button', { name: 'authNativeSave' })).not.toBeInTheDocument()
})

it('provides the same editor translation keys in all supported languages', () => {
  const expected = Object.keys(profileEditorTranslations.ko).sort()
  for (const values of Object.values(profileEditorTranslations)) {
    expect(Object.keys(values).sort()).toEqual(expected)
    expect(Object.values(values).every(value => value.trim().length > 0)).toBe(true)
  }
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
  fireEvent.change(await screen.findByLabelText('profileEditorNameEn'), {
    target: { value: 'Old edit' },
  })
  fireEvent.submit(screen.getByRole('button', { name: 'authNativeSave' }).closest('form')!)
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
  fireEvent.change(screen.getByLabelText('profileEditorNameEn'), { target: { value: 'New edit' } })
  fireEvent.submit(screen.getByRole('button', { name: 'authNativeSave' }).closest('form')!)
  await waitFor(() =>
    expect(updateArtistProfile).toHaveBeenLastCalledWith(next.id, { nameEn: 'New edit' })
  )
  expect(jest.mocked(updateArtistProfile).mock.calls.at(-1)?.[1]).not.toHaveProperty('name')
})

describe('바뀐 칸만 저장 (2026-12)', () => {
  it('아무것도 안 바꾸면 요청하지 않고 바뀐 내용이 없다고 알린다', async () => {
    render(<ProfileEditClient />)
    await screen.findByLabelText('profileEditorNameEn')
    fireEvent.submit(screen.getByRole('button', { name: 'authNativeSave' }).closest('form')!)
    expect(await screen.findByText('profileEditorNoChanges')).toBeInTheDocument()
    expect(updateArtistProfile).not.toHaveBeenCalled()
  })

  it('소개만 고치면 소개만 보내 사무국이 고친 다른 칸을 덮지 않는다', async () => {
    render(<ProfileEditClient />)
    fireEvent.change(await screen.findByLabelText('profileEditorBio'), {
      target: { value: '새 소개' },
    })
    fireEvent.submit(screen.getByRole('button', { name: 'authNativeSave' }).closest('form')!)
    await waitFor(() => expect(updateArtistProfile).toHaveBeenCalledWith(id, { bio: '새 소개' }))
  })
})

describe('확대된 편집 화면 (2026-12)', () => {
  it('아호·일본어·중국어 소개를 고치고, 수상·전시는 한 줄에 하나씩 저장한다', async () => {
    render(<ProfileEditClient />)
    fireEvent.change(await screen.findByLabelText('profileEditorArtNameKo'), {
      target: { value: '청산' },
    })
    fireEvent.change(screen.getByLabelText('profileEditorArtNameHanja'), {
      target: { value: '靑山' },
    })
    fireEvent.change(screen.getByLabelText('profileEditorBioJa'), { target: { value: '紹介' } })
    fireEvent.change(screen.getByLabelText('profileEditorAwards'), {
      target: { value: '제10회(2013) 특선\n\n  제11회(2014) 입선  ' },
    })
    fireEvent.change(screen.getByLabelText('profileEditorExhibitions'), {
      target: { value: '개인전' },
    })
    fireEvent.submit(screen.getByRole('button', { name: 'authNativeSave' }).closest('form')!)
    await waitFor(() =>
      expect(updateArtistProfile).toHaveBeenCalledWith(
        id,
        expect.objectContaining({
          artNameKo: '청산',
          artNameHanja: '靑山',
          bioJa: '紹介',
          awards: ['제10회(2013) 특선', '제11회(2014) 입선'],
          exhibitions: ['개인전'],
        })
      )
    )
    expect(jest.mocked(updateArtistProfile).mock.calls[0][1]).not.toHaveProperty('profileImage')
  })

  it('공식 이름·등급은 읽기 전용이고, 사무국에 수정을 요청하는 문의 양식 링크가 있다', async () => {
    render(<ProfileEditClient />)
    expect(await screen.findByLabelText('profileEditorGrade')).toHaveValue('초대작가')
    expect(screen.getByLabelText('profileEditorGrade')).toHaveAttribute('readonly')
    const link = screen.getByRole('link', { name: /profileEditorRequest/ })
    const url = new URL(link.getAttribute('href')!, 'https://asca.example')
    expect(url.pathname).toBe('/contact')
    expect(url.searchParams.get('topic')).toBe('other')
    // 이름은 주소에 넣지 않는다 — 주소는 서버 기록·방문 분석에 남는다
    expect(url.searchParams.get('about')).toBe('작가 프로필 수정 요청')
  })

  it('입력 칸보다 먼저, 휴대전화·주소 같은 개인정보를 넣지 말라는 안내를 보여 준다', async () => {
    render(<ProfileEditClient />)
    await screen.findByLabelText('profileEditorGrade')
    const note = screen.getByRole('note')
    expect(note).toHaveTextContent('profileEditorPrivacyNotice')
    const firstField = screen.getByLabelText('profileEditorGrade')
    expect(note.compareDocumentPosition(firstField) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('숨겨진 작가는 사진을 올릴 수 없고 사무국 안내만 본다', async () => {
    render(<ProfileEditClient />)
    expect(await screen.findByText('profileEditorPhotoNotPublic')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'profileEditorPhotoUpload' })).toBeNull()
  })

  it('공개 작가는 사진을 고르면 바로 올리고, 새 사진으로 바꿔 보여 준다', async () => {
    const url = 'https://cdn.example/artist-images/profiles/new.webp'
    jest
      .mocked(fetchArtistProfile)
      .mockResolvedValue({ data: { ...profile, visibility: 'public' }, error: null })
    jest.mocked(uploadArtistPortrait).mockResolvedValue({
      data: { ...profile, visibility: 'public', profileImage: url },
      error: null,
    })
    const { container } = render(<ProfileEditClient />)
    await screen.findByRole('button', { name: 'profileEditorPhotoUpload' })
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['x'], 'me.jpg', { type: 'image/jpeg' })
    await act(async () => {
      fireEvent.change(input, { target: { files: [file] } })
    })
    expect(uploadArtistPortrait).toHaveBeenCalledWith(id, file)
    // 키보드는 이름 붙은 버튼으로만 — 보이지 않는 파일 입력은 탭 순서에서 빠진다
    expect(input).toHaveAttribute('tabindex', '-1')
    expect(await screen.findByText('profileEditorPhotoSaved')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '작가' })).toHaveAttribute('src', url)
  })

  it('올리는 사이 다른 작가로 바뀌면 늦게 온 사진 응답을 버린다', async () => {
    const pub = { ...profile, visibility: 'public' }
    jest.mocked(fetchArtistProfile).mockResolvedValue({ data: pub, error: null })
    let finish: (value: any) => void = () => undefined
    jest.mocked(uploadArtistPortrait).mockReturnValue(new Promise(resolve => (finish = resolve)))
    const { container, rerender } = render(<ProfileEditClient />)
    await screen.findByRole('button', { name: 'profileEditorPhotoUpload' })
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    await act(async () => {
      fireEvent.change(input, { target: { files: [new File(['x'], 'me.jpg')] } })
    })
    const other = { ...pub, id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', name: '다른 작가' }
    jest.mocked(useAccount).mockReturnValue({
      isLoaded: true,
      isSignedIn: true,
      user: { id: 'new-account', artistIds: [other.id] },
    } as any)
    jest.mocked(fetchArtistProfile).mockResolvedValue({ data: other, error: null })
    rerender(<ProfileEditClient />)
    await waitFor(() => expect(screen.getByLabelText('profileEditorName')).toHaveValue('다른 작가'))
    await act(async () => {
      finish({ data: { ...pub, profileImage: 'https://cdn.example/late.webp' }, error: null })
    })
    expect(screen.getByLabelText('profileEditorName')).toHaveValue('다른 작가')
    expect(container.innerHTML).not.toContain('late.webp')
  })

  it('글 저장이 사진 올리기보다 늦게 끝나도 새 사진을 옛 주소로 되돌리지 않는다', async () => {
    const pub = { ...profile, visibility: 'public' }
    const fresh = 'https://cdn.example/artist-images/profiles/fresh.webp'
    jest.mocked(fetchArtistProfile).mockResolvedValue({ data: pub, error: null })
    let finishSave: (value: any) => void = () => undefined
    jest.mocked(updateArtistProfile).mockReturnValue(new Promise(resolve => (finishSave = resolve)))
    jest
      .mocked(uploadArtistPortrait)
      .mockResolvedValue({ data: { ...pub, profileImage: fresh }, error: null })
    const { container } = render(<ProfileEditClient />)
    fireEvent.change(await screen.findByLabelText('profileEditorBio'), {
      target: { value: '새 소개' },
    })
    fireEvent.submit(screen.getByRole('button', { name: 'authNativeSave' }).closest('form')!)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    await act(async () => {
      fireEvent.change(input, { target: { files: [new File(['x'], 'me.jpg')] } })
    })
    expect(await screen.findByText('profileEditorPhotoSaved')).toBeInTheDocument()
    await act(async () => {
      finishSave({ data: { ...pub, bio: '새 소개', profileImage: null }, error: null })
    })
    expect(await screen.findByText('profileEditorSaved')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '작가' })).toHaveAttribute('src', fresh)
  })

  it('올리기 실패 이유를 알려 주고 성공이라고 하지 않는다', async () => {
    jest
      .mocked(fetchArtistProfile)
      .mockResolvedValue({ data: { ...profile, visibility: 'public' }, error: null })
    jest.mocked(uploadArtistPortrait).mockResolvedValue({
      data: null,
      error: { message: 'x', code: 'PORTRAIT_UNSUPPORTED', status: 415 },
    })
    const { container } = render(<ProfileEditClient />)
    await screen.findByRole('button', { name: 'profileEditorPhotoUpload' })
    await act(async () => {
      fireEvent.change(container.querySelector('input[type="file"]')!, {
        target: { files: [new File(['x'], 'a.gif', { type: 'image/gif' })] },
      })
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('profileEditorPhotoUnsupported')
    expect(screen.queryByText('profileEditorPhotoSaved')).toBeNull()
  })
})
