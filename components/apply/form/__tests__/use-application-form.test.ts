import { act, renderHook } from '@testing-library/react'
import { z } from 'zod'
import { useApplicationForm } from '../use-application-form'

const schema = z.object({ name: z.string().min(1), filePath: z.string().min(1) })
const options = {
  endpoint: '/api/applications/test',
  schema,
  steps: [['name'], ['filePath']] as const,
  initial: { name: '가나다', filePath: 'applications/a.pdf' },
}

const realFetch = global.fetch
afterEach(() => {
  global.fetch = realFetch
})

// jsdom 에는 Response 가 없어 fetch 응답 모양만 흉내 낸다
const reply = (status: number, body: unknown) =>
  jest.fn(async () => ({ status, json: async () => body })) as unknown as typeof fetch

describe('useApplicationForm — 보내기 결과', () => {
  it('서버가 첨부를 다시 올리라고 하면 올린 파일을 지우고 그 단계로 가며 불확실 안내를 남긴다', async () => {
    global.fetch = reply(422, { code: 'MAIL_UNCERTAIN', fields: { filePath: 'file' } })
    const { result } = renderHook(() => useApplicationForm(options))
    await act(async () => {
      await result.current.submit()
    })
    expect(result.current.values.filePath).toBe('')
    expect(result.current.values.name).toBe('가나다')
    expect(result.current.step).toBe(1)
    expect(result.current.errors).toEqual({ filePath: 'file' })
    expect(result.current.status).toEqual({ state: 'failed', code: 'MAIL_UNCERTAIN' })
  })

  it('응답을 받지 못하면 접수됐을 수 있다고 안내한다', async () => {
    global.fetch = jest.fn(async () => {
      throw new TypeError('Failed to fetch')
    }) as unknown as typeof fetch
    const { result } = renderHook(() => useApplicationForm(options))
    await act(async () => {
      await result.current.submit()
    })
    expect(result.current.status).toEqual({ state: 'failed', code: 'MAIL_UNCERTAIN' })
    expect(result.current.values.filePath).toBe('applications/a.pdf')
  })
})
