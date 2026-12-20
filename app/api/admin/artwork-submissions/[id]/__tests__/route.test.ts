/** @jest-environment node */
import { NextRequest } from 'next/server'
import { archiveIdentity, archiveWriter } from '@/lib/archive/writer'
import { checkOrigin } from '@/lib/security/origin-check'
import { POST } from '../route'

jest.mock('server-only', () => ({}))
jest.mock('@/lib/archive/writer', () => ({ archiveWriter: jest.fn(), archiveIdentity: jest.fn() }))
jest.mock('@/lib/security/origin-check', () => ({ checkOrigin: jest.fn() }))
jest.mock('@/lib/audit/audit-trail', () => ({ auditTrail: { trackDataChange: jest.fn() } }))
jest.mock('@/lib/utils/logger', () => ({ log: { error: jest.fn() } }))
jest.mock('@/lib/security/rate-limit', () => ({
  rateLimit: () => ({ check: async () => null }),
}))

const id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const adminId = '33333333-3333-4333-8333-333333333333'
const privateMain = {
  bucket: 'archive-private',
  path: `artwork-submissions/a/r1/web.webp`,
  thumbnailPath: `artwork-submissions/a/r1/thumb.webp`,
  width: 800,
  height: 2400,
}

let db: Record<string, any>
let buckets: Record<string, Record<string, jest.Mock>>
let rows: Record<string, unknown>
beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(checkOrigin).mockReturnValue({ ok: true })
  jest.mocked(archiveIdentity).mockResolvedValue({ userId: adminId, admin: true })
  const bucket = () => ({
    upload: jest.fn().mockResolvedValue({ error: null }),
    remove: jest.fn().mockResolvedValue({ error: null }),
    download: jest.fn().mockResolvedValue({ data: new Blob([Buffer.from('webp')]), error: null }),
  })
  buckets = { 'archive-private': bucket(), 'artwork-images': bucket() }
  rows = {
    artwork_submissions: { state: 'pending' },
    artworks: { images: { main: privateMain } },
  }
  let table = ''
  const query: Record<string, jest.Mock> = {}
  for (const method of ['select', 'eq']) query[method] = jest.fn(() => query)
  query.maybeSingle = jest.fn(async () => ({ data: rows[table], error: null }))
  db = {
    from: jest.fn((name: string) => {
      table = name
      return query
    }),
    rpc: jest.fn().mockResolvedValue({ data: privateMain, error: null }),
    storage: { from: jest.fn((name: string) => buckets[name]) },
  }
  jest.mocked(archiveWriter).mockReturnValue(db as any)
})

const post = (body: unknown) =>
  POST(
    new NextRequest(`https://asca.example/api/admin/artwork-submissions/${id}`, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
    }),
    { params: Promise.resolve({ id }) }
  )

it('관리자(MFA)만 검토한다', async () => {
  jest.mocked(archiveIdentity).mockResolvedValue({ userId: adminId, admin: false })
  expect((await post({ action: 'approve' })).status).toBe(403)
  expect(archiveWriter).not.toHaveBeenCalled()
})

it('돌려보낼 때는 사유가 있어야 한다', async () => {
  expect((await post({ action: 'return', note: '  ' })).status).toBe(400)
  expect(db.rpc).not.toHaveBeenCalled()
})

it('돌려보내기는 사유와 함께 DB 함수를 부른다', async () => {
  db.rpc.mockResolvedValue({ data: null, error: null })
  const response = await post({ action: 'return', note: ' 낙관이 잘렸어요 ' })
  expect(response.status).toBe(200)
  expect(db.rpc).toHaveBeenCalledWith('return_artwork_submission', {
    p_artwork: id,
    p_admin: adminId,
    p_note: '낙관이 잘렸어요',
  })
})

it('승인하면 그림을 공개 버킷의 새 경로로 옮기고 공개한 뒤 비공개 그림을 지운다', async () => {
  const response = await post({ action: 'approve' })
  expect(response.status).toBe(200)
  const uploads = buckets['artwork-images'].upload.mock.calls.map(call => call[0])
  expect(uploads).toHaveLength(2)
  expect(uploads[0]).toMatch(new RegExp(`^${id}/[0-9a-f]{16}/web\\.webp$`))
  expect(uploads[1]).toBe(uploads[0].replace('web.webp', 'thumb.webp'))
  expect(db.rpc).toHaveBeenCalledWith('approve_artwork_submission', {
    p_artwork: id,
    p_admin: adminId,
    p_image: {
      bucket: 'artwork-images',
      path: uploads[0],
      thumbnailPath: uploads[1],
      width: 800,
      height: 2400,
    },
  })
  expect(buckets['archive-private'].remove).toHaveBeenCalledWith([
    privateMain.path,
    privateMain.thumbnailPath,
  ])
  expect(buckets['artwork-images'].remove).not.toHaveBeenCalled()
})

it('검토 중이 아니면 그림을 옮기지 않는다', async () => {
  rows.artwork_submissions = { state: 'returned' }
  const response = await post({ action: 'approve' })
  expect(response.status).toBe(409)
  expect(buckets['artwork-images'].upload).not.toHaveBeenCalled()
})

it('DB 함수가 승인을 거절하면 옮긴 공개 그림을 지운다', async () => {
  db.rpc.mockResolvedValue({ data: null, error: { code: 'AW001' } })
  const response = await post({ action: 'approve' })
  expect(response.status).toBe(409)
  expect((await response.json()).code).toBe('ARTIST_NOT_PUBLIC')
  const uploads = buckets['artwork-images'].upload.mock.calls.map(call => call[0])
  expect(buckets['artwork-images'].remove).toHaveBeenCalledWith(uploads)
  expect(buckets['archive-private'].remove).not.toHaveBeenCalled()
})
