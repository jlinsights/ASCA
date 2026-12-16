import ArtistPortfolioPage from '../page'

const redirect = jest.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`)
})
const getAccount = jest.fn()
const getArtist = jest.fn()

jest.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: (url: string) => redirect(url),
}))
jest.mock('@/lib/auth/server', () => ({ getAccount: () => getAccount() }))
jest.mock('@/lib/utils/logger', () => ({ log: { error: jest.fn() } }))
jest.mock('@/lib/api/artists', () => ({
  parseArtistKey: (value: string) =>
    value === 'bad key' ? { kind: 'invalid' } : { kind: 'slug', value },
  getArtist: (value: string) => getArtist(value),
}))
jest.mock('../portfolio-client', () => ({ PortfolioClient: () => null }))

const params = (id: string) => ({ params: Promise.resolve({ id }) })

beforeEach(() => {
  redirect.mockClear()
  getAccount.mockReset()
  getArtist.mockReset()
  getArtist.mockResolvedValue({ id: 'e19df5c5-0f91-431b-8891-9f79ee98f3f4' })
})

describe('작가 포트폴리오', () => {
  it('로그인하지 않은 방문자는 로그인 화면으로 보내고, 로그인 뒤 이 주소로 돌아온다', async () => {
    getAccount.mockResolvedValue(null)
    await expect(ArtistPortfolioPage(params('jeongam'))).rejects.toThrow('NEXT_REDIRECT')
    expect(redirect).toHaveBeenCalledWith('/sign-in?next=%2Fartists%2Fjeongam%2Fportfolio')
  })

  it('계정을 못 읽어도 로그인 화면으로 보낸다', async () => {
    getAccount.mockRejectedValue(new Error('auth down'))
    await expect(ArtistPortfolioPage(params('jeongam'))).rejects.toThrow('NEXT_REDIRECT')
  })

  it('로그인한 이용자에게는 포트폴리오를 그린다', async () => {
    getAccount.mockResolvedValue({ id: 'account-1', artistIds: [] })
    await expect(ArtistPortfolioPage(params('jeongam'))).resolves.toBeTruthy()
    expect(redirect).not.toHaveBeenCalled()
  })

  it('없는 작가 주소면 로그인을 권하지 않고 바로 404', async () => {
    getAccount.mockResolvedValue(null)
    getArtist.mockResolvedValue(null)
    await expect(ArtistPortfolioPage(params('gone'))).rejects.toThrow('NEXT_NOT_FOUND')
    await expect(ArtistPortfolioPage(params('bad key'))).rejects.toThrow('NEXT_NOT_FOUND')
    expect(redirect).not.toHaveBeenCalled()
  })
})
