/** @jest-environment node */
import { NextRequest } from 'next/server'
import { archiveWriter } from '@/lib/archive/writer'
import { GET } from '../route'

jest.mock('@/lib/archive/writer', () => ({ archiveWriter: jest.fn() }))
jest.mock('@/lib/logging', () => ({ error: jest.fn(), info: jest.fn() }))

const DAY = 24 * 60 * 60 * 1000
let stored: { path: string; createdAt: string }[]
let listFails = false
let rows: { id: number; tally_form_id: string; submitted_at: string }[]
let deleteFilter: Record<string, string> = {}

function fakeDb() {
  return {
    from: (table: string) => {
      expect(table).toBe('artist_applications')
      return {
        delete: () => {
          const query = {
            eq: (column: string, value: string) => ((deleteFilter[`eq:${column}`] = value), query),
            lt: (column: string, value: string) => ((deleteFilter[`lt:${column}`] = value), query),
            select: async () => {
              const gone = rows.filter(
                row =>
                  row.tally_form_id === deleteFilter['eq:tally_form_id'] &&
                  row.submitted_at < deleteFilter['lt:submitted_at']!
              )
              rows = rows.filter(row => !gone.includes(row))
              return { data: gone.map(row => ({ id: row.id })), error: null }
            },
          }
          return query
        },
      }
    },
    storage: {
      from: () => ({
        list: async (folder: string) =>
          listFails
            ? { data: null, error: { message: 'down' } }
            : {
                data: stored
                  .filter(file => file.path.startsWith(`${folder}/`))
                  .map(file => ({ name: file.path.split('/')[1], created_at: file.createdAt })),
                error: null,
              },
        remove: async (paths: string[]) => {
          stored = stored.filter(file => !paths.includes(file.path))
          return { data: [], error: null }
        },
      }),
    },
  }
}

const request = (auth?: string) =>
  new NextRequest('https://orientalcalligraphy.org/api/cron/application-files', {
    headers: auth ? { authorization: auth } : {},
  })

const env = process.env
beforeEach(() => {
  process.env = { ...env, CRON_SECRET: 'cron-secret' }
  listFails = false
  deleteFilter = {}
  rows = [
    {
      id: 1,
      tally_form_id: 'asca-web',
      submitted_at: new Date(Date.now() - 366 * DAY).toISOString(),
    },
    {
      id: 2,
      tally_form_id: 'asca-web',
      submitted_at: new Date(Date.now() - 30 * DAY).toISOString(),
    },
    // Tally 웹훅으로 들어온 옛 행은 이 크론이 지우지 않는다
    {
      id: 3,
      tally_form_id: 'mOxgLy',
      submitted_at: new Date(Date.now() - 900 * DAY).toISOString(),
    },
  ]
  stored = [
    { path: 'applications/old.pdf', createdAt: new Date(Date.now() - 2 * DAY).toISOString() },
    { path: 'applications/fresh.pdf', createdAt: new Date(Date.now() - 60_000).toISOString() },
    {
      path: 'received/webAAAAAAAAAAAAAAAAAAAA.pdf',
      createdAt: new Date(Date.now() - 2 * DAY).toISOString(),
    },
    {
      path: 'received/cmBBBBBBBBBBBBBBBBBBBB.pdf',
      createdAt: new Date(Date.now() - 366 * DAY).toISOString(),
    },
  ]
  jest.mocked(archiveWriter).mockReturnValue(fakeDb() as never)
})
afterAll(() => {
  process.env = env
})

describe('GET /api/cron/application-files', () => {
  it('CRON_SECRET 이 없거나 다르면 401 이고 아무것도 지우지 않는다', async () => {
    expect((await GET(request())).status).toBe(401)
    expect((await GET(request('Bearer nope'))).status).toBe(401)
    delete process.env.CRON_SECRET
    expect((await GET(request('Bearer undefined'))).status).toBe(401)
    expect(stored).toHaveLength(4)
  })

  it('하루 넘은 미접수 업로드, 1년 넘은 접수 첨부와 온라인 신청 행만 지우고 개수만 돌려준다', async () => {
    const response = await GET(request('Bearer cron-secret'))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true, removed: 1, expired: 1, records: 1 })
    expect(rows.map(row => row.id)).toEqual([2, 3])
    expect(stored.map(file => file.path)).toEqual([
      'applications/fresh.pdf',
      'received/webAAAAAAAAAAAAAAAAAAAA.pdf',
    ])
  })

  it('저장소를 읽지 못하면 502 다', async () => {
    listFails = true
    expect((await GET(request('Bearer cron-secret'))).status).toBe(502)
  })
})
