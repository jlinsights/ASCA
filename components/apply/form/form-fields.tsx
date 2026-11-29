'use client'

import { useId, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { useLanguage } from '@/contexts/language-context'

/**
 * 온라인 신청서 입력 부품 — 라벨·도움말·오류를 한 묶음으로 이어 준다(aria-describedby·aria-invalid).
 * 문구는 af.* 번역 키. 오류 값은 코드(required·email…)이고 여기서 언어별 문장으로 바꾼다.
 */

export function useFormCopy() {
  const { t } = useLanguage() as { t: (key: string) => string }
  return (key: string) => t(`af.${key}`)
}

interface ShellProps {
  id: string
  label: ReactNode
  hint?: ReactNode
  error?: string
  required?: boolean
  children: (aria: {
    id: string
    'aria-describedby'?: string
    'aria-invalid'?: true
    'aria-required'?: true
  }) => ReactNode
}

export function FieldShell({ id, label, hint, error, required, children }: ShellProps) {
  const af = useFormCopy()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined
  return (
    <div className='af-field' data-invalid={error ? '' : undefined}>
      <label htmlFor={id} className='af-label'>
        {label}
        <span className={required ? 'af-mark' : 'af-mark af-mark--optional'}>
          {required ? af('required') : af('optional')}
        </span>
      </label>
      {hint ? (
        <p id={hintId} className='af-hint'>
          {hint}
        </p>
      ) : null}
      {children({
        id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
        'aria-required': required ? true : undefined,
      })}
      {error ? (
        <p id={errorId} className='af-error'>
          {af(`err.${error}`)}
        </p>
      ) : null}
    </div>
  )
}

interface TextProps {
  name: string
  label: ReactNode
  value: string | undefined
  onChange: (value: string) => void
  hint?: ReactNode
  error?: string
  required?: boolean
  type?: 'text' | 'email' | 'tel' | 'date' | 'url'
  autoComplete?: string
  placeholder?: string
  inputMode?: 'text' | 'email' | 'tel' | 'url'
  lang?: string
}

export function TextField(props: TextProps) {
  const id = `af-${props.name}`
  return (
    <FieldShell
      id={id}
      label={props.label}
      hint={props.hint}
      error={props.error}
      required={props.required}
    >
      {aria => (
        <input
          {...aria}
          name={props.name}
          className='af-input'
          type={props.type ?? 'text'}
          value={props.value ?? ''}
          autoComplete={props.autoComplete}
          placeholder={props.placeholder}
          inputMode={props.inputMode}
          lang={props.lang}
          onChange={event => props.onChange(event.target.value)}
        />
      )}
    </FieldShell>
  )
}

interface AreaProps extends Omit<TextProps, 'type' | 'inputMode' | 'autoComplete'> {
  rows?: number
  maxLength?: number
}

export function TextAreaField(props: AreaProps) {
  const id = `af-${props.name}`
  const length = props.value?.length ?? 0
  return (
    <FieldShell
      id={id}
      label={props.label}
      hint={props.hint}
      error={props.error}
      required={props.required}
    >
      {aria => (
        <div className='af-area'>
          <textarea
            {...aria}
            name={props.name}
            className='af-input af-input--area'
            rows={props.rows ?? 5}
            maxLength={props.maxLength}
            value={props.value ?? ''}
            placeholder={props.placeholder}
            onChange={event => props.onChange(event.target.value)}
          />
          {props.maxLength ? (
            <span className='af-count' aria-hidden='true'>
              {length.toLocaleString()} / {props.maxLength.toLocaleString()}
            </span>
          ) : null}
        </div>
      )}
    </FieldShell>
  )
}

export interface Choice {
  value: string
  label: ReactNode
  detail?: ReactNode
}

interface ChoiceProps {
  name: string
  legend: ReactNode
  hint?: ReactNode
  error?: string
  required?: boolean
  choices: readonly Choice[]
  /** 하나만 고르면 문자열, 여럿이면 배열 */
  value: string | readonly string[] | undefined
  multiple?: boolean
  onChange: (value: string | string[]) => void
  columns?: 1 | 2 | 3
  /** 짧은 보기 — 좁은 화면에서도 두 줄로 */
  compact?: boolean
}

/** 고르는 칸 — 진짜 radio·checkbox 를 쓰고 타일 전체를 라벨로 만든다(화살표·스페이스 그대로) */
export function ChoiceField(props: ChoiceProps) {
  const af = useFormCopy()
  const uid = useId()
  const hintId = props.hint ? `${uid}-hint` : undefined
  const errorId = props.error ? `${uid}-error` : undefined
  const picked = new Set(
    Array.isArray(props.value) ? props.value : props.value ? [props.value as string] : []
  )
  const toggle = (value: string) => {
    if (!props.multiple) return props.onChange(value)
    const next = new Set(picked)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    props.onChange(props.choices.map(c => c.value).filter(v => next.has(v)))
  }
  return (
    <fieldset
      className='af-field af-choices'
      data-invalid={props.error ? '' : undefined}
      aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
      id={`af-${props.name}`}
      tabIndex={-1}
    >
      <legend className='af-label'>
        {props.legend}
        <span className={props.required ? 'af-mark' : 'af-mark af-mark--optional'}>
          {props.required ? af('required') : af('optional')}
        </span>
        {props.multiple ? <span className='af-multi'>{af('multiple')}</span> : null}
      </legend>
      {props.error ? (
        <p id={errorId} className='af-error'>
          {af(`err.${props.error}`)}
        </p>
      ) : null}
      {props.hint ? (
        <p id={hintId} className='af-hint'>
          {props.hint}
        </p>
      ) : null}
      <div
        className='af-tiles'
        data-columns={props.columns ?? 2}
        data-compact={props.compact ? '' : undefined}
        data-count={props.choices.length}
      >
        {props.choices.map(choice => {
          const checked = picked.has(choice.value)
          return (
            <label key={choice.value} className='af-tile' data-checked={checked ? '' : undefined}>
              <input
                type={props.multiple ? 'checkbox' : 'radio'}
                name={props.name}
                value={choice.value}
                checked={checked}
                aria-invalid={props.error ? true : undefined}
                onChange={() => toggle(choice.value)}
                className='af-tile__input'
              />
              <span className='af-tile__box' aria-hidden='true'>
                <Check className='af-tile__check' strokeWidth={2.5} />
              </span>
              <span className='af-tile__text'>
                <span className='af-tile__label'>{choice.label}</span>
                {choice.detail ? <span className='af-tile__detail'>{choice.detail}</span> : null}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

interface CheckProps {
  name: string
  checked: boolean
  onChange: (checked: boolean) => void
  error?: string
  children: ReactNode
}

/** 동의·서약 한 칸 */
export function AgreeField({ name, checked, onChange, error, children }: CheckProps) {
  const af = useFormCopy()
  const id = `af-${name}`
  return (
    <div className='af-field' data-invalid={error ? '' : undefined}>
      <label className='af-agree' data-checked={checked ? '' : undefined}>
        <input
          id={id}
          type='checkbox'
          name={name}
          checked={checked}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={event => onChange(event.target.checked)}
          className='af-tile__input'
        />
        <span className='af-tile__box' aria-hidden='true'>
          <Check className='af-tile__check' strokeWidth={2.5} />
        </span>
        <span className='af-agree__text'>{children}</span>
      </label>
      {error ? (
        <p id={`${id}-error`} className='af-error'>
          {af(`err.${error}`)}
        </p>
      ) : null}
    </div>
  )
}

/** 사람에게는 보이지 않는 칸 — 자동 입력 봇만 채운다 */
export function TrapField({
  name,
  value,
  onChange,
}: {
  name: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className='af-trap' aria-hidden='true'>
      <label>
        {name}
        <input
          type='text'
          name={name}
          tabIndex={-1}
          autoComplete='off'
          value={value}
          onChange={event => onChange(event.target.value)}
        />
      </label>
    </div>
  )
}
