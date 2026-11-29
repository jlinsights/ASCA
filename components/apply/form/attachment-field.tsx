'use client'

import { useRef, useState, type ReactNode } from 'react'
import { FileText, LoaderCircle, Upload, X } from 'lucide-react'
import { ATTACHMENT_BUCKET, ATTACHMENT_MAX_BYTES } from '@/lib/applications/form-common'
import { useFormCopy } from './form-fields'
import { UploadError, uploadAttachment, type UploadedFile } from './use-application-form'

interface Props {
  name: string
  label: ReactNode
  hint?: ReactNode
  required?: boolean
  error?: string
  file: UploadedFile | null
  onChange: (file: UploadedFile | null) => void
  /** 올리는 중인지 — 양식이 그동안 다음·보내기를 막는다 */
  onBusyChange?: (busy: boolean) => void
}

const UPLOAD_ERRORS: Record<string, string> = {
  PORTFOLIO_TYPE: 'file.errType',
  PORTFOLIO_TOO_LARGE: 'file.errSize',
  RATE_LIMITED: 'file.errRate',
}

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`

/**
 * 첨부 PDF 한 개 — 고르면 바로 비공개 버킷에 올린다. 브라우저에서 형식·크기를 먼저 막고,
 * 서버·버킷이 다시 막는다. 끌어다 놓기도 받는다. 진행·결과는 aria-live 로 알린다.
 */
export function AttachmentField({
  name,
  label,
  hint,
  required,
  error,
  file,
  onChange,
  onBusyChange,
}: Props) {
  const af = useFormCopy()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const id = `af-${name}`

  async function take(picked: File | undefined) {
    if (!picked || busy) return
    setProblem(null)
    if (picked.type !== 'application/pdf') return setProblem('file.errType')
    if (picked.size > ATTACHMENT_MAX_BYTES) return setProblem('file.errSize')
    setBusy(true)
    onBusyChange?.(true)
    try {
      onChange(await uploadAttachment(picked, ATTACHMENT_BUCKET))
    } catch (caught) {
      const code = caught instanceof UploadError ? caught.code : ''
      setProblem(UPLOAD_ERRORS[code] ?? 'file.errUnavailable')
    } finally {
      setBusy(false)
      onBusyChange?.(false)
      if (input.current) input.current.value = ''
    }
  }

  const message = problem ? af(problem) : error ? af(`err.${error}`) : null

  return (
    <div className='af-field' data-invalid={message ? '' : undefined}>
      <span className='af-label' id={`${id}-label`}>
        {label}
        <span className={required ? 'af-mark' : 'af-mark af-mark--optional'}>
          {required ? af('required') : af('optional')}
        </span>
      </span>
      {hint ? (
        <p id={`${id}-hint`} className='af-hint'>
          {hint}
        </p>
      ) : null}
      {file ? (
        <div className='af-file'>
          <FileText className='af-file__icon' aria-hidden='true' />
          <span className='af-file__name'>
            <span>{file.name}</span>
            <small>
              {megabytes(file.size)} · {af('file.done')}
            </small>
          </span>
          <button
            type='button'
            className='af-file__remove'
            onClick={() => onChange(null)}
            aria-label={`${af('file.remove')}: ${file.name}`}
          >
            <X aria-hidden='true' />
          </button>
        </div>
      ) : (
        <label
          className='af-drop'
          data-over={over ? '' : undefined}
          data-busy={busy ? '' : undefined}
          onDragOver={event => {
            event.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={event => {
            event.preventDefault()
            setOver(false)
            void take(event.dataTransfer.files[0])
          }}
        >
          <input
            ref={input}
            id={id}
            type='file'
            accept='application/pdf,.pdf'
            className='af-drop__input'
            aria-labelledby={`${id}-label`}
            aria-describedby={
              [message ? `${id}-error` : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ') ||
              undefined
            }
            aria-invalid={message ? true : undefined}
            disabled={busy}
            onChange={event => void take(event.target.files?.[0])}
          />
          {busy ? (
            <LoaderCircle className='af-drop__icon af-spin' aria-hidden='true' />
          ) : (
            <Upload className='af-drop__icon' aria-hidden='true' />
          )}
          <span className='af-drop__title'>{busy ? af('file.uploading') : af('file.choose')}</span>
          <span className='af-drop__note'>{af('file.limit')}</span>
        </label>
      )}
      <p className='af-sr' aria-live='polite'>
        {busy ? af('file.uploading') : file ? `${file.name} ${af('file.done')}` : ''}
      </p>
      {message ? (
        <p id={`${id}-error`} className='af-error'>
          {message}
        </p>
      ) : null}
    </div>
  )
}
