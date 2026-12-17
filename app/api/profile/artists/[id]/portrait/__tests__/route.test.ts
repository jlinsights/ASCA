/** @jest-environment node */
import sharp from 'sharp'
import { NextRequest } from 'next/server'
import { getAccount } from '@/lib/auth/server'
import { archiveWriter } from '@/lib/archive/writer'
import { checkOrigin } from '@/lib/security/origin-check'
import { auditTrail } from '@/lib/audit/audit-trail'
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

const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const accountId = '11111111-1111-4111-8111-111111111111'
const PUBLIC_URL = 'https://cdn.example/artist-images/'
const row = {
  id,
  name: '작가',
  membership_type: '초대작가',
  name_en: null,
  art_name_ko: null,
  art_name_hanja: null,
  bio: null,
  bio_en: null,
  bio_ja: null,
  bio_zh: null,
  birth_year: null,
  specialties: [],
  awards: [],
  exhibitions: [],
  profile_image: null,
  visibility: 'public',
}

let query: Record<string, jest.Mock>
let bucket: Record<string, jest.Mock>
beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(getAccount).mockResolvedValue({ id: accountId, artistIds: [id] } as any)
  jest.mocked(checkOrigin).mockReturnValue({ ok: true })
  bucket = {
    upload: jest.fn().mockResolvedValue({ error: null }),
    remove: jest.fn().mockResolvedValue({ error: null }),
    getPublicUrl: jest.fn((path: string) => ({ data: { publicUrl: `${PUBLIC_URL}${path}` } })),
  }
  query = {}
  for (const method of ['from', 'select', 'eq']) query[method] = jest.fn(() => query)
  query.maybeSingle = jest
    .fn()
    .mockResolvedValueOnce({ data: { id, visibility: 'public' }, error: null })
    .mockResolvedValue({ data: row, error: null })
  query.rpc = jest.fn().mockResolvedValue({ data: 'revision-1', error: null })
  ;(query as any).storage = { from: jest.fn(() => bucket) }
  jest.mocked(archiveWriter).mockReturnValue(query as any)
})

async function jpeg(width = 3000, height = 2000) {
  return sharp({ create: { width, height, channels: 3, background: '#887766' } })
    .withMetadata({ exif: { IFD0: { Copyright: 'secret-gps-holder' } } })
    .jpeg()
    .toBuffer()
}
async function post(file: Blob | null, origin = true) {
  jest.mocked(checkOrigin).mockReturnValue({ ok: origin })
  const form = new FormData()
  if (file) form.append('file', file, 'portrait.jpg')
  return POST(
    new NextRequest(`https://asca.example/api/profile/artists/${id}/portrait`, {
      method: 'POST',
      body: form,
    }),
    { params: Promise.resolve({ id }) }
  )
}

it('Origin 이 다르면 계정·저장소를 열기 전에 거부한다', async () => {
  expect((await post(new Blob([await jpeg()]), false)).status).toBe(403)
  expect(getAccount).not.toHaveBeenCalled()
  expect(archiveWriter).not.toHaveBeenCalled()
})

it('연결되지 않은 작가에게는 올리지 못한다', async () => {
  jest.mocked(getAccount).mockResolvedValue({ id: accountId, artistIds: [] } as any)
  expect((await post(new Blob([await jpeg()]))).status).toBe(403)
  expect(archiveWriter).not.toHaveBeenCalled()
})

it('공개 작가가 아니면 공개 버킷에 올리지 않는다', async () => {
  query.maybeSingle
    .mockReset()
    .mockResolvedValue({ data: { id, visibility: 'hidden' }, error: null })
  const response = await post(new Blob([await jpeg()]))
  expect(response.status).toBe(409)
  expect((await response.json()).code).toBe('PORTRAIT_NOT_PUBLIC')
  expect(bucket.upload).not.toHaveBeenCalled()
})

it('다시 인코딩해(1200px webp, 메타데이터 제거) 새 이름으로 올리고, 이력 함수로 주소를 넣는다', async () => {
  const response = await post(new Blob([await jpeg()]))
  expect(response.status).toBe(200)
  const [path, data, options] = bucket.upload.mock.calls[0]
  expect(path).toMatch(new RegExp(`^profiles/${id}-self-\\d+-[0-9a-f]{8}\\.webp$`))
  expect(options).toMatchObject({ contentType: 'image/webp', upsert: false })
  const meta = await sharp(data).metadata()
  expect(meta.format).toBe('webp')
  expect(Math.max(meta.width ?? 0, meta.height ?? 0)).toBe(1200)
  expect(meta.exif).toBeUndefined()
  expect(query.rpc).toHaveBeenCalledWith('apply_artist_profile_edit', {
    p_artist: id,
    p_account: accountId,
    p_patch: { profile_image: `${PUBLIC_URL}${path}` },
  })
  expect(bucket.remove).not.toHaveBeenCalled()
  expect(auditTrail.trackDataChange).toHaveBeenCalledWith(
    accountId,
    'update',
    'artist_profile',
    id,
    undefined,
    { fields: ['profile_image'], revisionId: 'revision-1' }
  )
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
})

it('저장 함수가 실패하면 방금 올린 파일만 지우고 성공을 알리지 않는다', async () => {
  query.rpc.mockResolvedValue({ data: null, error: { code: 'P0002' } })
  const response = await post(new Blob([await jpeg()]))
  expect(response.status).toBe(404)
  expect(bucket.remove).toHaveBeenCalledWith([bucket.upload.mock.calls[0][0]])
})

describe('저장 응답을 잃었을 때(오류 코드 없음)', () => {
  const lost = { data: null, error: { message: 'fetch failed' } }
  const storedUrl = () => `${PUBLIC_URL}${bucket.upload.mock.calls[0][0]}`

  it('실제로 저장됐으면 파일을 지우지 않고 성공으로 돌려준다', async () => {
    query.rpc.mockResolvedValue(lost)
    query.maybeSingle = jest
      .fn()
      .mockResolvedValueOnce({ data: { id, visibility: 'public' }, error: null })
      .mockImplementationOnce(async () => ({ data: { profile_image: storedUrl() }, error: null }))
      .mockImplementation(async () => ({
        data: { ...row, profile_image: storedUrl() },
        error: null,
      }))
    const response = await post(new Blob([await jpeg()]))
    expect(response.status).toBe(200)
    expect(bucket.remove).not.toHaveBeenCalled()
  })

  it('저장이 확인되지 않으면 실패를 알리되, 저장 중일 수 있어 파일은 지우지 않는다', async () => {
    query.rpc.mockResolvedValue(lost)
    query.maybeSingle = jest
      .fn()
      .mockResolvedValueOnce({ data: { id, visibility: 'public' }, error: null })
      .mockResolvedValue({ data: { profile_image: null }, error: null })
    const response = await post(new Blob([await jpeg()]))
    expect(response.status).toBe(500)
    expect(bucket.remove).not.toHaveBeenCalled()
  })

  it('확인 조회마저 실패하면 성공이라고 하지 않는다', async () => {
    query.rpc.mockResolvedValue(lost)
    query.maybeSingle = jest
      .fn()
      .mockResolvedValueOnce({ data: { id, visibility: 'public' }, error: null })
      .mockResolvedValue({ data: null, error: { message: 'timeout' } })
    const response = await post(new Blob([await jpeg()]))
    expect(response.status).toBe(500)
    expect(bucket.remove).not.toHaveBeenCalled()
  })
})

it('사진이 아닌 파일은 415, 빈 요청은 400', async () => {
  expect((await post(new Blob(['not an image']))).status).toBe(415)
  expect((await post(null)).status).toBe(400)
  expect(bucket.upload).not.toHaveBeenCalled()
})

it('형식 표시는 그럴듯해도 첫 바이트가 사진이 아니면 디코더에 넘기지 않고 415', async () => {
  const svg = new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>'], { type: 'image/jpeg' })
  expect((await post(svg)).status).toBe(415)
  expect(bucket.upload).not.toHaveBeenCalled()
})

it('Content-Length 가 없어도 본문을 세어 한도를 넘으면 413', async () => {
  const big = new Uint8Array(5 * 1024 * 1024)
  const response = await POST(
    new NextRequest(`https://asca.example/api/profile/artists/${id}/portrait`, {
      method: 'POST',
      headers: { 'content-type': 'multipart/form-data; boundary=x' },
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(big)
          controller.close()
        },
      }),
      duplex: 'half',
    } as any),
    { params: Promise.resolve({ id }) }
  )
  expect(response.status).toBe(413)
  expect(bucket.upload).not.toHaveBeenCalled()
})

it('4MB 를 넘는 파일은 413', async () => {
  const response = await post(new Blob([new Uint8Array(4 * 1024 * 1024 + 1)]))
  expect(response.status).toBe(413)
  expect(bucket.upload).not.toHaveBeenCalled()
})
