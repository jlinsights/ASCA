/** @jest-environment node */
import { NextRequest } from 'next/server'
import { archiveIdentity, archiveWriter } from '@/lib/archive/writer'
import { auditTrail } from '@/lib/audit/audit-trail'
import { GET } from '../[id]/attachment/route'

jest.mock('@/lib/archive/writer', () => ({ archiveIdentity: jest.fn(), archiveWriter: jest.fn() }))
jest.mock('@/lib/audit/audit-trail', () => ({ auditTrail: { trackAccess: jest.fn() } }))
jest.mock('@/lib/security/rate-limit', () => ({ rateLimit: () => ({ check: async () => null }) }))

const identity = jest.mocked(archiveIdentity)
const appId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const admin = { userId: '22222222-2222-4222-8222-222222222222', admin: true }
const path = 'received/webAbCdEfGhIjKlMnOpQrSt.pdf'

let row: { data: unknown; error: unknown }
const createSignedUrl = jest.fn()
const eq = jest.fn()

beforeEach(() => {
  jest.clearAllMocks()
  identity.mockResolvedValue(admin)
  row = { data: { attachment_path: path }, error: null }
  createSignedUrl.mockResolvedValue({
    data: { signedUrl: 'https://store.example/signed' },
    error: null,
  })
  jest.mocked(archiveWriter).mockReturnValue({
    from: () => {
      const builder = {
        select: () => builder,
        eq: (...args: unknown[]) => {
          eq(...args)
          return builder
        },
        maybeSingle: async () => row,
      }
      return builder
    },
    storage: { from: () => ({ createSignedUrl }) },
  } as any)
})

const get = (id = appId) =>
  GET(new NextRequest(`https://asca.example/api/admin/artist-applications/${id}/attachment`), {
    params: Promise.resolve({ id }),
  })

describe('GET /api/admin/artist-applications/[id]/attachment', () => {
  it('redirects an MFA admin to a short-lived download link and records the access', async () => {
    const response = await get()
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('https://store.example/signed')
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(eq).toHaveBeenCalledWith('id', appId)
    const [signedPath, seconds, options] = createSignedUrl.mock.calls[0]
    expect(signedPath).toBe(path)
    expect(seconds).toBeLessThanOrEqual(300)
    expect(options).toEqual({ download: 'webAbCdEfGhIjKlMnOpQrSt.pdf' })
    expect(auditTrail.trackAccess).toHaveBeenCalledWith(
      admin.userId,
      'artist_application_attachment',
      appId,
      true
    )
  })

  it('refuses anyone who is not an MFA admin', async () => {
    identity.mockResolvedValueOnce(null)
    expect((await get()).status).toBe(401)
    identity.mockResolvedValueOnce({ userId: admin.userId, admin: false })
    expect((await get()).status).toBe(403)
    expect(createSignedUrl).not.toHaveBeenCalled()
  })

  it('rejects a malformed id', async () => {
    expect((await get('not-a-uuid')).status).toBe(400)
  })

  it('answers 404 for a missing application or one without a web attachment', async () => {
    row = { data: null, error: null }
    expect((await get()).status).toBe(404)
    row = { data: { attachment_path: null }, error: null }
    const response = await get()
    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ code: 'NO_ATTACHMENT' })
    expect(createSignedUrl).not.toHaveBeenCalled()
  })

  it('answers 503 when the storage link cannot be made', async () => {
    createSignedUrl.mockResolvedValueOnce({ data: null, error: new Error('down') })
    expect((await get()).status).toBe(503)
  })
})
