'use client'

import { useCallback, useRef, useState } from 'react'
import type { ZodType, ZodTypeDef } from 'zod'
import { fieldErrors, type FieldErrors } from '@/lib/applications/form-common'

/**
 * 온라인 신청서 상태 — 값·단계·칸 오류·보내기. 검사는 접수 라우트와 같은 스키마로 한다.
 * '다음'은 그 단계의 칸 오류만 보고, 보내기는 전체를 다시 검사한다. 보내기가 실패해도 값은 남는다.
 */

export type SubmitStatus =
  | { state: 'idle' }
  | { state: 'sending' }
  | { state: 'sent'; applicationId: string | null }
  /** applicationId: 메일 결과가 불확실할 때 서버가 준 접수 번호(사무국 확인용) */
  | { state: 'failed'; code: string; applicationId?: string }

interface Options<V extends Record<string, unknown>> {
  endpoint: string
  schema: ZodType<unknown, ZodTypeDef, unknown>
  steps: readonly (readonly (keyof V & string)[])[]
  initial: V
  /** 칸 사이 조건 검사(스키마의 superRefine 과 같은 함수) */
  crossCheck?: (values: V) => FieldErrors
}

export function useApplicationForm<V extends Record<string, unknown>>(options: Options<V>) {
  const { endpoint, schema, steps, initial, crossCheck } = options
  const [values, setValues] = useState<V>(initial)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [step, setStep] = useState(0)
  const [status, setStatus] = useState<SubmitStatus>({ state: 'idle' })
  const sending = useRef(false)

  const set = useCallback(<K extends keyof V>(key: K, value: V[K]) => {
    setValues(current => ({ ...current, [key]: value }))
    setErrors(current => {
      if (!current[key as string]) return current
      const next = { ...current }
      delete next[key as string]
      return next
    })
  }, [])

  /** 조건에 맞는 칸 오류를 지운다 — 칸 이름이 번호로 바뀌는 반복 칸(출품 작품)에 쓴다 */
  const clearErrors = useCallback((match: (field: string) => boolean) => {
    setErrors(current => {
      const keys = Object.keys(current).filter(match)
      if (keys.length === 0) return current
      const next = { ...current }
      for (const key of keys) delete next[key]
      return next
    })
  }, [])

  const errorsFor = useCallback(
    (fields: readonly string[], candidate: V): FieldErrors => {
      const parsed = schema.safeParse(candidate)
      const all = {
        ...(crossCheck?.(candidate) ?? {}),
        ...(parsed.success ? {} : fieldErrors(parsed.error)),
      }
      return Object.fromEntries(Object.entries(all).filter(([field]) => fields.includes(field)))
    },
    [schema, crossCheck]
  )

  /** 이 단계를 검사한다. 오류가 있으면 첫 오류 칸 이름을, 없으면 null 을 돌려준다 */
  const checkStep = useCallback(
    (index: number): string | null => {
      const found = errorsFor(steps[index] ?? [], values)
      setErrors(found)
      return Object.keys(found)[0] ?? null
    },
    [errorsFor, steps, values]
  )

  const goTo = useCallback(
    (index: number) => {
      setStep(Math.max(0, Math.min(index, steps.length - 1)))
    },
    [steps.length]
  )

  const submit = useCallback(async (): Promise<string | null> => {
    if (sending.current) return null
    const all = errorsFor(steps.flat(), values)
    if (Object.keys(all).length > 0) {
      setErrors(all)
      const firstStep = steps.findIndex(fields => fields.some(field => all[field]))
      if (firstStep >= 0) setStep(firstStep)
      return Object.keys(all)[0] ?? null
    }
    sending.current = true
    setStatus({ state: 'sending' })
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(values),
      })
      const body = (await response.json().catch(() => null)) as {
        data?: { applicationId?: string | null }
        code?: string
        applicationId?: string
        fields?: FieldErrors
      } | null
      if (response.status === 201) {
        setStatus({ state: 'sent', applicationId: body?.data?.applicationId ?? null })
        return null
      }
      if (response.status === 422 && body?.fields) {
        const fieldErrors = body.fields
        setErrors(fieldErrors)
        // 서버가 첨부를 다시 올리라고 하면(없어졌거나 되돌리지 못함) 올린 파일 표시를 지워 바로 고르게 한다
        setValues(current => {
          const next = { ...current }
          for (const [field, code] of Object.entries(fieldErrors))
            if (code === 'file' && field in next) (next as Record<string, unknown>)[field] = ''
          return next
        })
        const firstStep = steps.findIndex(fields => fields.some(field => body.fields?.[field]))
        if (firstStep >= 0) setStep(firstStep)
        // 첨부를 다시 올려야 하는 접수 실패(메일 결과 불확실 등)는 그 안내도 함께 보인다
        setStatus(
          body.code && body.code !== 'INVALID'
            ? { state: 'failed', code: body.code, applicationId: body.applicationId }
            : { state: 'idle' }
        )
        return Object.keys(body.fields)[0] ?? null
      }
      setStatus({
        state: 'failed',
        code: response.status === 429 ? 'RATE_LIMITED' : (body?.code ?? 'UNAVAILABLE'),
        applicationId: body?.applicationId,
      })
    } catch {
      // 요청이 서버에 닿았는지 알 수 없다 — 접수됐을 수 있으니 다시 보내기 전에 확인하게 한다
      setStatus({ state: 'failed', code: 'MAIL_UNCERTAIN' })
    } finally {
      sending.current = false
    }
    return null
  }, [endpoint, errorsFor, steps, values])

  return { values, set, errors, clearErrors, step, goTo, checkStep, submit, status }
}

export type ApplicationForm<V extends Record<string, unknown>> = ReturnType<
  typeof useApplicationForm<V>
>

export interface UploadedFile {
  path: string
  name: string
  size: number
}

export class UploadError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = 'UploadError'
  }
}

/**
 * 첨부 PDF 를 비공개 버킷에 바로 올린다 — 서버가 발급한 일회용 토큰으로.
 * 실패하면 UploadError(code: PORTFOLIO_TYPE·PORTFOLIO_TOO_LARGE·RATE_LIMITED·UPLOAD_UNAVAILABLE).
 */
export async function uploadAttachment(file: File, bucket: string): Promise<UploadedFile> {
  const response = await fetch('/api/applications/upload', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ size: file.size, type: file.type }),
  })
  const body = (await response.json().catch(() => null)) as {
    data?: { path: string; token: string }
    code?: string
  } | null
  if (response.status === 429) throw new UploadError('RATE_LIMITED')
  if (!response.ok || !body?.data) throw new UploadError(body?.code ?? 'UPLOAD_UNAVAILABLE')

  const { supabase } = await import('@/lib/supabase')
  if (!supabase) throw new UploadError('UPLOAD_UNAVAILABLE')
  const { error } = await supabase.storage
    .from(bucket)
    .uploadToSignedUrl(body.data.path, body.data.token, file, { contentType: 'application/pdf' })
  if (error) throw new UploadError('UPLOAD_UNAVAILABLE')
  return { path: body.data.path, name: file.name.slice(0, 200), size: file.size }
}
