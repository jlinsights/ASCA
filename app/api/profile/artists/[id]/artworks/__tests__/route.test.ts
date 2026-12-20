/** @jest-environment node */
import sharp from 'sharp'
import { NextRequest } from 'next/server'
import { getAccount } from '@/lib/auth/server'
import { archiveWriter } from '@/lib/archive/writer'
import { checkOrigin } from '@/lib/security/origin-check'
import { listMyArtworks, ownedArtist } from '@/lib/artworks/self-upload-server'
import { POST } from '../route'

jest.mock('server-only', () => ({}))
jest.mock('@/lib/auth/server', () => ({ getAccount: jest.fn() }))
jest.mock('@/lib/archive/writer', () => ({ archiveWriter: jest.fn() }))
jest.mock('@/lib/security/origin-check', () => ({ checkOrigin: jest.fn() }))
jest.mock('@/lib/audit/audit-trail', () => ({ auditTrail: { trackDataChange: jest.fn() } }))
jest.mock('@/lib/utils/logger', () => ({ log: { error: jest.fn() } }))
jest.mock('@/lib/security/rate-limit', () => ({
  rateLimit: () => ({ check: async () => null }),
}))
jest.mock('@/lib/artworks/self-upload-server', () => ({
  ...jest.requireActual('@/lib/artworks/self-upload-server'),
  ownedArtist: jest.fn(),
  listMyArtworks: jest.fn(),
}))

const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const accountId = '11111111-1111-4111-8111-111111111111'
const fields = {
  title: '나는 반딧불',
  titleHanja: null,
  titleEn: null,
  style: '궁체',
  year: 2025,
  width: 70,
  height: 200,
  description: '원문',
}
const listed = { artworks: [], canUpload: true, openCount: 1 }

let db: Record<string, any>
let bucket: Record<string, jest.Mock>
beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(getAccount).mockResolvedValue({ id: accountId, artistIds: [id] } as any)
  jest.mocked(checkOrigin).mockReturnValue({ ok: true })
  jest.mocked(ownedArtist).mockResolvedValue({ id, visibility: 'public' })
  jest.mocked(listMyArtworks).mockResolvedValue(listed)
  bucket = {
    upload: jest.fn().mockResolvedValue({ error: null }),
    remove: jest.fn().mockResolvedValue({ error: null }),
  }
  db = {
    rpc: jest.fn().mockResolvedValue({ data: 'artwork-1', error: null }),
    storage: { from: jest.fn(() => bucket) },
  }
  jest.mocked(archiveWriter).mockReturnValue(db as any)
})

async function jpeg(width = 3000, height = 6000) {
  return sharp({ create: { width, height, channels: 3, background: '#eeeeee' } })
    .withMetadata({ exif: { IFD0: { Copyright: 'gps-holder' } } })
    .jpeg()
    .toBuffer()
}
async function post(file: Blob | null, data: unknown = fields, origin = true) {
  jest.mocked(checkOrigin).mockReturnValue({ ok: origin })
  const form = new FormData()
  form.append('data', JSON.stringify(data))
  if (file) form.append('file', file, 'artwork.jpg')
  return POST(
    new NextRequest(`https://asca.example/api/profile/artists/${id}/artworks`, {
      method: 'POST',
      body: form,
    }),
    { params: Promise.resolve({ id }) }
  )
}

it('Origin 이 다르면 계정·저장소를 열기 전에 거부한다', async () => {
  expect((await post(new Blob([await jpeg()]), fields, false)).status).toBe(403)
  expect(getAccount).not.toHaveBeenCalled()
  expect(archiveWriter).not.toHaveBeenCalled()
})

it('연결되지 않은 작가에게는 올리지 못한다', async () => {
  jest.mocked(getAccount).mockResolvedValue({ id: accountId, artistIds: [] } as any)
  expect((await post(new Blob([await jpeg()]))).status).toBe(403)
  expect(archiveWriter).not.toHaveBeenCalled()
})

it('작가 페이지가 공개가 아니면 그림을 올리지 않는다', async () => {
  jest.mocked(ownedArtist).mockResolvedValue({ id, visibility: 'hidden' })
  const response = await post(new Blob([await jpeg()]))
  expect(response.status).toBe(409)
  expect((await response.json()).code).toBe('ARTIST_NOT_PUBLIC')
  expect(bucket.upload).not.toHaveBeenCalled()
})

it('허용 밖 칸이 섞이면 거부한다', async () => {
  const response = await post(new Blob([await jpeg()]), { ...fields, status: 'published' })
  expect(response.status).toBe(400)
  expect(bucket.upload).not.toHaveBeenCalled()
  expect(db.rpc).not.toHaveBeenCalled()
})

it('사진이 아니면 415', async () => {
  const response = await post(new Blob([Buffer.from('GIF89a not an artwork')]))
  expect(response.status).toBe(415)
  expect(bucket.upload).not.toHaveBeenCalled()
})

it('다시 인코딩해 비공개 버킷에 두고, 검토 중으로 남기는 DB 함수를 부른다', async () => {
  const response = await post(new Blob([await jpeg()]))
  expect(response.status).toBe(201)
  expect(db.storage.from).toHaveBeenCalledWith('archive-private')
  const [mainPath, main, options] = bucket.upload.mock.calls[0]
  const [thumbPath, thumb] = bucket.upload.mock.calls[1]
  expect(mainPath).toMatch(new RegExp(`^artwork-submissions/${id}/\\d+-[0-9a-f]{8}/web\\.webp$`))
  expect(thumbPath).toBe(mainPath.replace('web.webp', 'thumb.webp'))
  expect(options).toMatchObject({ contentType: 'image/webp', upsert: false })
  const meta = await sharp(main).metadata()
  expect(meta.format).toBe('webp')
  expect(meta.height).toBe(2400)
  expect(meta.exif).toBeUndefined()
  expect(Math.max((await sharp(thumb).metadata()).height ?? 0)).toBe(1024)
  expect(db.rpc).toHaveBeenCalledWith('submit_artist_artwork', {
    p_account: accountId,
    p_artist: id,
    p_fields: {
      title: '나는 반딧불',
      title_hanja: null,
      title_en: null,
      style: '궁체',
      year_created: 2025,
      width_cm: 70,
      height_cm: 200,
      description: '원문',
    },
    p_image: {
      bucket: 'archive-private',
      path: mainPath,
      thumbnailPath: thumbPath,
      width: 1200,
      height: 2400,
    },
  })
  expect(bucket.remove).not.toHaveBeenCalled()
  expect((await response.json()).data).toEqual(listed)
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
})

it('DB 함수가 거절하면 방금 올린 그림을 지우고 이유를 알린다', async () => {
  db.rpc.mockResolvedValue({ data: null, error: { code: 'AW002' } })
  const response = await post(new Blob([await jpeg()]))
  expect(response.status).toBe(409)
  expect((await response.json()).code).toBe('TOO_MANY_OPEN')
  expect(bucket.remove).toHaveBeenCalledWith(bucket.upload.mock.calls.map(call => call[0]))
})

it('응답만 잃었으면(오류 코드 없음) 그림을 지우지 않는다 — 저장됐을 수 있다', async () => {
  db.rpc.mockResolvedValue({ data: null, error: { message: 'fetch failed' } })
  const response = await post(new Blob([await jpeg()]))
  expect(response.status).toBe(500)
  expect(bucket.remove).not.toHaveBeenCalled()
})
