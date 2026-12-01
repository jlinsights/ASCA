'use client'

import { useRef } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import {
  ChoiceField,
  TextAreaField,
  TextField,
  type Choice,
} from '@/components/apply/form/form-fields'
import {
  MAX_WORKS,
  OTHER_SIZE,
  blankWork,
  workField,
  type EntryWork,
} from '@/lib/applications/entry-form'
import type { FieldErrors } from '@/lib/applications/form-common'

/**
 * 출품 작품 목록 — 양식의 '출품 작품 목록' 표를 작품마다 한 장씩으로 바꿨다.
 * 작품을 더하면 새 작품의 명제 칸으로, 빼면 앞 작품(없으면 더하기 버튼)으로 초점을 옮긴다.
 * 작품 칸 오류는 'works.<번호>.<칸>' 이름이라, 작품을 빼면 번호가 바뀌므로 작품 칸 오류를 모두 지운다.
 */

interface Props {
  works: readonly EntryWork[]
  errors: FieldErrors
  listError?: string
  /** 출품인이 고른 부문 — 둘 이상이면 작품마다 그중 하나를 고른다 */
  divisions: readonly Choice[]
  sizes: readonly Choice[]
  label: (key: string) => string
  onChange: (works: EntryWork[]) => void
  clearErrors: (match: (field: string) => boolean) => void
}

const isWorkField = (field: string) => field.startsWith('works.')

export function EntryWorks(props: Props) {
  const { works, errors, label: f } = props
  const addButton = useRef<HTMLButtonElement>(null)
  // 작품 카드의 고정 키 — 순번을 키로 쓰면 가운데 작품을 뺄 때 다음 카드의 DOM(라디오 묶음 등)을 물려받는다
  const nextKey = useRef(works.length)
  const keys = useRef<number[]>(works.map((_, i) => i))
  if (keys.current.length !== works.length)
    keys.current = works.map((_, i) => keys.current[i] ?? nextKey.current++)

  const focusTitle = (index: number) =>
    requestAnimationFrame(() => {
      const target = document.getElementById(`af-${workField(index, 'title')}`)
      if (target) target.focus()
      else addButton.current?.focus()
    })

  const update = (index: number, field: keyof EntryWork, value: string) => {
    props.onChange(works.map((work, i) => (i === index ? { ...work, [field]: value } : work)))
    props.clearErrors(key => key === workField(index, field))
  }

  const add = () => {
    if (works.length >= MAX_WORKS) return
    keys.current = [...keys.current, nextKey.current++]
    props.onChange([...works, blankWork()])
    focusTitle(works.length)
  }

  const remove = (index: number) => {
    keys.current = keys.current.filter((_, i) => i !== index)
    props.onChange(works.filter((_, i) => i !== index))
    props.clearErrors(isWorkField)
    focusTitle(Math.max(0, index - 1))
  }

  return (
    <div
      className='af-works'
      id='af-works'
      tabIndex={-1}
      role='group'
      aria-labelledby='af-step-title'
      aria-describedby={props.listError === 'required' ? 'af-works-error' : undefined}
    >
      {props.listError === 'required' ? (
        <p id='af-works-error' className='af-error'>
          {f('worksError')}
        </p>
      ) : null}
      <ol className='af-works__list'>
        {works.map((work, i) => (
          <li key={keys.current[i] ?? i} className='af-work'>
            <div className='af-work__head'>
              <span className='af-work__no' aria-hidden='true'>
                {String(i + 1).padStart(2, '0')}
              </span>
              <h4 className='af-work__title'>{f('workHeading').replace('{n}', String(i + 1))}</h4>
              {works.length > 1 ? (
                <button type='button' className='af-link af-work__remove' onClick={() => remove(i)}>
                  <Trash2 aria-hidden='true' />
                  {f('workRemove').replace('{n}', String(i + 1))}
                </button>
              ) : null}
            </div>
            {props.divisions.length > 1 ? (
              <ChoiceField
                name={workField(i, 'division')}
                legend={f('workDivision')}
                hint={f('workDivisionHint')}
                required
                compact
                columns={2}
                choices={props.divisions}
                value={work.division}
                error={errors[workField(i, 'division')]}
                onChange={value => update(i, 'division', value as string)}
              />
            ) : null}
            <div className='af-group af-group--pair'>
              <TextField
                name={workField(i, 'title')}
                label={f('workTitle')}
                hint={f('workTitleHint')}
                required
                value={work.title}
                error={errors[workField(i, 'title')]}
                onChange={value => update(i, 'title', value)}
              />
              <TextField
                name={workField(i, 'script')}
                label={f('workScript')}
                hint={f('workScriptHint')}
                value={work.script}
                error={errors[workField(i, 'script')]}
                onChange={value => update(i, 'script', value)}
              />
            </div>
            <ChoiceField
              name={workField(i, 'size')}
              legend={f('workSize')}
              required
              compact
              columns={2}
              choices={props.sizes}
              value={work.size}
              error={errors[workField(i, 'size')]}
              onChange={value => {
                update(i, 'size', value as string)
                if (value !== OTHER_SIZE) props.clearErrors(k => k === workField(i, 'sizeNote'))
              }}
            />
            {work.size === OTHER_SIZE ? (
              <TextField
                name={workField(i, 'sizeNote')}
                label={f('workSizeNote')}
                hint={f('workSizeNoteHint')}
                required
                value={work.sizeNote}
                error={errors[workField(i, 'sizeNote')]}
                onChange={value => update(i, 'sizeNote', value)}
              />
            ) : null}
            <TextAreaField
              name={workField(i, 'source')}
              label={f('workSource')}
              hint={f('workSourceHint')}
              rows={2}
              maxLength={1000}
              value={work.source}
              error={errors[workField(i, 'source')]}
              onChange={value => update(i, 'source', value)}
            />
          </li>
        ))}
      </ol>
      {works.length < MAX_WORKS ? (
        <button type='button' ref={addButton} className='af-works__add' onClick={add}>
          <Plus aria-hidden='true' />
          {f('workAdd')}
          <span className='af-works__count'>
            {f('workCount')
              .replace('{n}', String(works.length))
              .replace('{max}', String(MAX_WORKS))}
          </span>
        </button>
      ) : (
        <p className='af-hint'>{f('workMax').replace('{max}', String(MAX_WORKS))}</p>
      )}
    </div>
  )
}
