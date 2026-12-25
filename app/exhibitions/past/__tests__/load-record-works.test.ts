import { loadRecordWorks, RECORD_ARTIST_CHUNK, RECORD_WORKS_PAGE } from '../_data/load-record-works'

const mockClient = { from: jest.fn() }
jest.mock('@/lib/supabase', () => ({ getSupabaseClient: () => mockClient }))

function artworksQuery(total: number, artistOf: (i: number) => string = () => 'a1') {
  const calls: Array<[number, number]> = []
  const query = {
    select: () => query,
    contains: () => query,
    order: () => query,
    range: (from: number, to: number) => {
      calls.push([from, to])
      const rows = Array.from(
        { length: Math.max(0, Math.min(to, total - 1) - from + 1) },
        (_, i) => ({
          id: `w${from + i}`,
          title: `t${from + i}`,
          title_en: null,
          artist_id: artistOf(from + i),
        })
      )
      return Promise.resolve({ data: rows, error: null })
    },
  }
  return { query, calls }
}

function artistsQuery() {
  const query = {
    select: () => query,
    in: () => Promise.resolve({ data: [{ id: 'a1', name: '작가', name_en: null }], error: null }),
  }
  return query
}

describe('loadRecordWorks', () => {
  it('한 쪽(500건)을 넘는 회차도 끝 쪽까지 읽어 빠뜨리지 않는다', async () => {
    const total = RECORD_WORKS_PAGE * 2 + 37
    const { query, calls } = artworksQuery(total)
    mockClient.from.mockImplementation((table: string) =>
      table === 'artworks' ? query : artistsQuery()
    )
    const works = await loadRecordWorks('2022-7')
    expect(works).toHaveLength(total)
    expect(new Set(works.map(w => w.id)).size).toBe(total)
    expect(calls).toHaveLength(3)
  })

  it('정확히 한 쪽이면 다음 쪽을 한 번 더 확인하고 멈춘다', async () => {
    const { query, calls } = artworksQuery(RECORD_WORKS_PAGE)
    mockClient.from.mockImplementation((table: string) =>
      table === 'artworks' ? query : artistsQuery()
    )
    expect(await loadRecordWorks('2022-7')).toHaveLength(RECORD_WORKS_PAGE)
    expect(calls).toHaveLength(2)
  })

  it('작가 id 를 묶음으로 나눠 읽고, 한 묶음이 실패해도 나머지 작가명은 채운다', async () => {
    const total = RECORD_ARTIST_CHUNK * 2 + 5
    const { query } = artworksQuery(total, i => `a${i}`)
    const chunks: string[][] = []
    const artists = {
      select: () => artists,
      in: (_col: string, ids: string[]) => {
        chunks.push(ids)
        if (chunks.length === 2)
          return Promise.resolve({ data: null, error: { message: 'too long' } })
        return Promise.resolve({
          data: ids.map(id => ({ id, name: `작가${id}`, name_en: null })),
          error: null,
        })
      },
    }
    mockClient.from.mockImplementation((table: string) => (table === 'artworks' ? query : artists))
    const works = await loadRecordWorks('2022-7')
    expect(works).toHaveLength(total)
    expect(chunks).toHaveLength(3)
    expect(chunks.every(ids => ids.length <= RECORD_ARTIST_CHUNK)).toBe(true)
    expect(works[0]?.artistName).toBe('작가a0')
    expect(works[RECORD_ARTIST_CHUNK]?.artistName).toBeNull()
    expect(works.at(-1)?.artistName).toBe(`작가a${total - 1}`)
  })
})
