'use client'

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CircleCheck, LoaderCircle, Mail, Phone, Send } from 'lucide-react'
import { EMAIL, PHONE } from '@/lib/content/contact-info'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import { useFormCopy } from './form-fields'
import type { SubmitStatus } from './use-application-form'

/**
 * 단계식 신청서의 틀 — 단계 표시, 이전·다음·보내기, 보낸 뒤 결과.
 * 단계를 옮기면 그 단계 제목으로 초점을 옮겨 화면 낭독기가 새 단계를 읽게 한다.
 */

interface Props {
  title: string
  steps: readonly string[]
  step: number
  status: SubmitStatus
  onNext: () => void
  onBack: () => void
  onSubmit: () => void
  /** 다른 단계로 바로 가기(이미 지난 단계만) */
  onJump: (index: number) => void
  /** 넓은 화면에서 옆에 붙는 작성 전 확인 */
  aside?: ReactNode
  /** 첨부를 올리는 중 — 끝날 때까지 다음·보내기를 막는다(빈 첨부로 접수되지 않게) */
  waiting?: boolean
  children: ReactNode
}

export function FormShell(props: Props) {
  const af = useFormCopy()
  const heading = useRef<HTMLHeadingElement>(null)
  // 단계가 실제로 바뀔 때만 제목으로 초점을 옮긴다 — 첫 렌더(개발 모드의 effect 두 번 실행 포함)에
  // 초점을 옮기면 페이지가 양식으로 튄다
  const shownStep = useRef(props.step)
  const last = props.step === props.steps.length - 1
  const sending = props.status.state === 'sending'

  useEffect(() => {
    if (shownStep.current === props.step) return
    shownStep.current = props.step
    heading.current?.focus()
  }, [props.step])

  if (props.status.state === 'sent') return <SentPanel id={props.status.applicationId} />

  return (
    <div className='af-layout'>
      <form
        className='af'
        noValidate
        aria-labelledby='af-step-title'
        onSubmit={event => {
          event.preventDefault()
          if (props.waiting) return
          if (last) props.onSubmit()
          else props.onNext()
        }}
      >
        <div className='af-head'>
          <p className='af-form-title'>{props.title}</p>
          <ol
            className='af-steps'
            style={{ '--af-step-count': props.steps.length } as CSSProperties}
          >
            {props.steps.map((label, index) => {
              const state = index < props.step ? 'done' : index === props.step ? 'current' : 'todo'
              return (
                <li key={label} className='af-steps__item' data-state={state}>
                  {state === 'done' ? (
                    <button
                      type='button'
                      className='af-steps__button'
                      onClick={() => props.onJump(index)}
                    >
                      <span className='af-steps__index'>{index + 1}</span>
                      <span className='af-steps__label'>{label}</span>
                    </button>
                  ) : (
                    <span
                      className='af-steps__button'
                      aria-current={state === 'current' ? 'step' : undefined}
                    >
                      <span className='af-steps__index'>{index + 1}</span>
                      <span className='af-steps__label'>{label}</span>
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
          <div className='af-progress' aria-hidden='true'>
            <span style={{ transform: `scaleX(${(props.step + 1) / props.steps.length})` }} />
          </div>
        </div>

        <div className='af-body'>
          <h3 id='af-step-title' ref={heading} tabIndex={-1} className='af-step-title'>
            <span className='af-step-count'>
              {af('stepCount')
                .replace('{n}', String(props.step + 1))
                .replace('{total}', String(props.steps.length))}
            </span>
            {props.steps[props.step]}
          </h3>
          {props.children}
        </div>

        {props.status.state === 'failed' ? (
          <FailedPanel code={props.status.code} applicationId={props.status.applicationId} />
        ) : null}

        <div className='af-nav'>
          {props.step > 0 ? (
            <button
              type='button'
              className='af-button af-button--quiet'
              onClick={props.onBack}
              disabled={sending}
            >
              <ArrowLeft aria-hidden='true' />
              {af('back')}
            </button>
          ) : (
            <span />
          )}
          <button
            type='submit'
            className='af-button af-button--primary'
            disabled={sending || props.waiting}
            aria-busy={sending || undefined}
          >
            {sending ? (
              <>
                <LoaderCircle className='af-spin' aria-hidden='true' />
                {af('sending')}
              </>
            ) : last ? (
              <>
                <Send aria-hidden='true' />
                {af('submit')}
              </>
            ) : (
              <>
                {af('next')}
                <ArrowRight aria-hidden='true' />
              </>
            )}
          </button>
        </div>
      </form>
      {props.aside ? <aside className='af-aside'>{props.aside}</aside> : null}
    </div>
  )
}

function SentPanel({ id }: { id: string | null }) {
  const af = useFormCopy()
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => panel.current?.focus(), [])
  return (
    <div className='af af-result' ref={panel} tabIndex={-1} role='status'>
      <CircleCheck className='af-result__icon' aria-hidden='true' />
      <h3 className='af-result__title'>{af('sentTitle')}</h3>
      <p className='af-result__body'>{af('sentBody')}</p>
      {id ? (
        <p className='af-result__receipt'>
          {af('receipt')} <strong>{id}</strong>
        </p>
      ) : null}
    </div>
  )
}

function FailedPanel({ code, applicationId }: { code: string; applicationId?: string }) {
  const af = useFormCopy()
  const href = useLocalizedHref()
  const key =
    code === 'RATE_LIMITED'
      ? 'failedRate'
      : code === 'NETWORK'
        ? 'failedNetwork'
        : code === 'MAIL_UNCERTAIN'
          ? 'failedUncertain'
          : 'failedBody'
  return (
    <div className='af-failed' role='alert'>
      <p className='af-failed__title'>{af('failedTitle')}</p>
      <p>{af(key)}</p>
      {applicationId ? (
        <p className='af-result__receipt'>
          {af('receipt')} <strong>{applicationId}</strong>
        </p>
      ) : null}
      <ul className='af-failed__contact'>
        <li>
          <Mail aria-hidden='true' />
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </li>
        <li>
          <Phone aria-hidden='true' />
          <a href={PHONE.href}>{PHONE.display}</a>
        </li>
        <li>
          <Link href={href('/contact')}>{af('contactPage')}</Link>
        </li>
      </ul>
    </div>
  )
}

export interface ReviewItem {
  label: string
  value: ReactNode
}

/** 마지막 단계의 입력 확인 — 단계별로 묶고, 고치기 버튼이 그 단계로 돌아간다 */
export function ReviewList({
  groups,
  onEdit,
}: {
  groups: readonly { title: string; step: number; items: readonly ReviewItem[] }[]
  onEdit: (step: number) => void
}) {
  const af = useFormCopy()
  return (
    <div className='af-review'>
      {groups.map(group => (
        <section key={group.title} className='af-review__group' aria-label={group.title}>
          <div className='af-review__head'>
            <h4>{group.title}</h4>
            <button type='button' className='af-link' onClick={() => onEdit(group.step)}>
              {af('edit')}
            </button>
          </div>
          <dl>
            {group.items.map(item => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.value || <span className='af-review__empty'>{af('empty')}</span>}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
