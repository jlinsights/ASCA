'use client'

import { useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  AgreeField,
  ChoiceField,
  TextAreaField,
  TextField,
  TrapField,
  useFormCopy,
  type Choice,
} from '@/components/apply/form/form-fields'
import { FormShell, ReviewList } from '@/components/apply/form/form-shell'
import { useApplicationForm } from '@/components/apply/form/use-application-form'
import { CONTEST_23 } from '@/app/contests/_components/contest-23-data'
import {
  ENTRY_DIVISIONS,
  ENTRY_GRADES,
  ENTRY_SIZES,
  ENTRY_STEPS,
  OTHER_SIZE,
  RETURN_METHODS,
  blankWork,
  entryCrossCheck,
  entryFee,
  entrySchema,
  type EntryWork,
} from '@/lib/applications/entry-form'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import type { Language } from '@/lib/i18n/types'
import { localizeApplication } from './application-copy'
import { EntryWorks } from './entry-works'
import '@/components/apply/form/application-form.css'

/**
 * 대한민국 동양서예대전 온라인 출품원서 — Tally(68qAXP)를 대신한다. 질문은 협회 출품원서 양식(Word·PDF)과
 * 같고, 보내면 사무국(info@)에 요약 메일이 간다. 부문·규격 값은 한국어 원문(application-data)이고,
 * 화면 라벨은 이 페이지 본문의 번역(ap.division.* · ap.size.*)을 그대로 쓴다.
 */

interface Values extends Record<string, unknown> {
  divisions: string[]
  grade: string
  name: string
  nameHanja: string
  penName: string
  birthDate: string
  phone: string
  email: string
  country: string
  address: string
  career: string
  works: EntryWork[]
  returnMethod: string
  pledge: boolean
  consent: boolean
  language: Language
  nickname: string
}

const blank = (language: Language): Values => ({
  divisions: [],
  grade: '',
  name: '',
  nameHanja: '',
  penName: '',
  birthDate: '',
  phone: '',
  email: '',
  country: '',
  address: '',
  career: '',
  works: [blankWork()],
  returnMethod: '',
  pledge: false,
  consent: false,
  language,
  nickname: '',
})

export function EntryForm() {
  const { t, language } = useLanguage() as { t: (key: string) => string; language: Language }
  const f = (name: string) => t(`ap.form.${name}`)
  const af = useFormCopy()
  const href = useLocalizedHref()
  const form = useApplicationForm<Values>({
    endpoint: '/api/applications/entry',
    schema: entrySchema,
    steps: ENTRY_STEPS as unknown as readonly (readonly (keyof Values & string)[])[],
    initial: blank(language),
    crossCheck: entryCrossCheck,
  })
  const { values: v, set, errors: e } = form
  // 화면 언어를 바꾸면 메일에 적을 작성 언어도 따라간다
  useEffect(() => set('language', language), [language, set])

  const copy = useMemo(() => localizeApplication(key => t(key)), [t])
  const options = useMemo(() => {
    const divisions: Choice[] = ENTRY_DIVISIONS.map((value, i) => ({
      value,
      label: copy.divisions[i]?.title ?? value,
      detail: copy.divisions[i]?.body,
    }))
    const grades: Choice[] = ENTRY_GRADES.map((value, i) => ({
      value,
      label: t(`ap.form.grade${i}`),
      detail: t(`ap.form.grade${i}Detail`),
    }))
    const sizes: Choice[] = ENTRY_SIZES.map((value, i) =>
      value === OTHER_SIZE
        ? { value, label: t('ap.form.sizeOther'), detail: t('ap.form.sizeOtherDetail') }
        : { value, label: copy.sizes[i]?.name ?? value, detail: copy.sizes[i]?.size }
    )
    const returns: Choice[] = RETURN_METHODS.map((value, i) => ({
      value,
      label: t(`ap.form.return${i}`),
    }))
    return { divisions, grades, sizes, returns }
  }, [copy, t])

  const labelOf = (list: readonly Choice[], value: string) =>
    String(list.find(option => option.value === value)?.label ?? value)

  const fee = entryFee(v.grade, v.works.length)
  const feeText =
    fee === null
      ? f(v.grade ? 'feeAsk' : 'feePick')
      : f('feeEstimate')
          .replace('{amount}', f('feeAmount').replace('{amount}', fee.toLocaleString('en-US')))
          .replace('{n}', String(v.works.length))

  const stepNames = [f('step0'), f('step1'), f('step2'), f('step3')]
  const focus = (field: string | null) => {
    if (field) requestAnimationFrame(() => document.getElementById(`af-${field}`)?.focus())
  }
  const account = CONTEST_23.account

  return (
    <FormShell
      title={f('title')}
      steps={stepNames}
      step={form.step}
      status={form.status}
      onBack={() => form.goTo(form.step - 1)}
      onJump={form.goTo}
      onNext={() => {
        const bad = form.checkStep(form.step)
        if (bad) focus(bad)
        else form.goTo(form.step + 1)
      }}
      onSubmit={() => void form.submit().then(focus)}
      aside={
        <>
          <h4>{f('asideTitle')}</h4>
          <ul>
            <li>{f('aside0')}</li>
            <li>{f('aside1')}</li>
            <li>{f('aside2')}</li>
          </ul>
          <div className='af-fee' aria-live='polite'>
            <p className='af-fee__label'>{f('feeTitle')}</p>
            <p className='af-fee__value'>{feeText}</p>
            <p className='af-fee__account'>
              <span>{f('account')}</span>
              <span lang='ko'>
                {account.bank} {account.number}
              </span>
              <span lang='ko'>{account.holder}</span>
            </p>
          </div>
        </>
      }
    >
      <TrapField name='nickname' value={v.nickname} onChange={value => set('nickname', value)} />

      {form.step === 0 ? (
        <div className='af-group'>
          <ChoiceField
            name='divisions'
            legend={f('divisions')}
            hint={f('divisionsHint')}
            required
            multiple
            choices={options.divisions}
            value={v.divisions}
            error={e.divisions}
            onChange={value => {
              const picked = value as string[]
              set('divisions', picked)
              // 고른 부문에서 빠진 부문을 단 작품은 다시 고르게 한다
              if (v.works.some(work => work.division && !picked.includes(work.division)))
                set(
                  'works',
                  v.works.map(work =>
                    picked.includes(work.division) ? work : { ...work, division: '' }
                  )
                )
            }}
          />
          <ChoiceField
            name='grade'
            legend={f('grade')}
            hint={f('gradeHint')}
            required
            columns={1}
            choices={options.grades}
            value={v.grade}
            error={e.grade}
            onChange={value => set('grade', value as string)}
          />
        </div>
      ) : null}

      {form.step === 1 ? (
        <div className='af-group'>
          <p className='af-step-lede'>{f('applicantLede')}</p>
          <div className='af-group af-group--pair'>
            <TextField
              name='name'
              label={f('name')}
              hint={f('nameHint')}
              required
              autoComplete='name'
              value={v.name}
              error={e.name}
              onChange={value => set('name', value)}
            />
            <TextField
              name='nameHanja'
              label={f('nameHanja')}
              value={v.nameHanja}
              error={e.nameHanja}
              onChange={value => set('nameHanja', value)}
            />
            <TextField
              name='penName'
              label={f('penName')}
              hint={f('penNameHint')}
              value={v.penName}
              error={e.penName}
              onChange={value => set('penName', value)}
            />
            <TextField
              name='birthDate'
              type='date'
              autoComplete='bday'
              label={f('birthDate')}
              required
              value={v.birthDate}
              error={e.birthDate}
              onChange={value => set('birthDate', value)}
            />
            <TextField
              name='phone'
              type='tel'
              inputMode='tel'
              autoComplete='tel'
              label={f('phone')}
              hint={f('phoneHint')}
              required
              value={v.phone}
              error={e.phone}
              onChange={value => set('phone', value)}
            />
            <TextField
              name='email'
              type='email'
              inputMode='email'
              autoComplete='email'
              label={f('email')}
              hint={f('emailHint')}
              required
              value={v.email}
              error={e.email}
              onChange={value => set('email', value)}
            />
            <TextField
              name='country'
              autoComplete='country-name'
              label={f('country')}
              placeholder={f('countryPlaceholder')}
              required
              value={v.country}
              error={e.country}
              onChange={value => set('country', value)}
            />
          </div>
          <TextAreaField
            name='address'
            label={f('address')}
            hint={f('addressHint')}
            required
            rows={2}
            maxLength={300}
            value={v.address}
            error={e.address}
            onChange={value => set('address', value)}
          />
          <TextAreaField
            name='career'
            label={f('career')}
            hint={f('careerHint')}
            rows={4}
            maxLength={4000}
            value={v.career}
            error={e.career}
            onChange={value => set('career', value)}
          />
        </div>
      ) : null}

      {form.step === 2 ? (
        <div className='af-group'>
          <p className='af-step-lede'>{f('worksLede')}</p>
          <p className='af-step-lede'>{f('worksMounting')}</p>
          <EntryWorks
            works={v.works}
            errors={e}
            listError={e.works}
            divisions={options.divisions
              .filter(option => v.divisions.includes(String(option.value)))
              // 작품 카드에서는 이름만 — 부문 설명은 첫 단계에서 이미 읽었다
              .map(option => ({ value: option.value, label: option.label }))}
            sizes={options.sizes}
            label={f}
            onChange={works => set('works', works)}
            clearErrors={form.clearErrors}
          />
          <ChoiceField
            name='returnMethod'
            legend={f('returnMethod')}
            hint={f('returnMethodHint')}
            required
            columns={2}
            choices={options.returns}
            value={v.returnMethod}
            error={e.returnMethod}
            onChange={value => set('returnMethod', value as string)}
          />
        </div>
      ) : null}

      {form.step === 3 ? (
        <div className='af-group'>
          <p className='af-step-lede'>{af('reviewLede')}</p>
          <ReviewList
            onEdit={form.goTo}
            groups={[
              {
                title: stepNames[0]!,
                step: 0,
                items: [
                  {
                    label: f('divisions'),
                    value: v.divisions.map(d => labelOf(options.divisions, d)).join(', '),
                  },
                  { label: f('grade'), value: labelOf(options.grades, v.grade) },
                  { label: f('feeTitle'), value: feeText },
                ],
              },
              {
                title: stepNames[1]!,
                step: 1,
                items: [
                  { label: f('name'), value: v.name },
                  { label: f('nameHanja'), value: v.nameHanja },
                  { label: f('penName'), value: v.penName },
                  { label: f('birthDate'), value: v.birthDate },
                  { label: f('phone'), value: v.phone },
                  { label: f('email'), value: v.email },
                  { label: f('country'), value: v.country },
                  { label: f('address'), value: v.address },
                  { label: f('career'), value: v.career },
                ],
              },
              {
                title: stepNames[2]!,
                step: 2,
                items: [
                  ...v.works.map((work, i) => ({
                    label: f('workHeading').replace('{n}', String(i + 1)),
                    value: [
                      v.divisions.length > 1 && work.division
                        ? labelOf(options.divisions, work.division)
                        : '',
                      work.title,
                      work.script,
                      work.size === OTHER_SIZE
                        ? `${labelOf(options.sizes, work.size)}: ${work.sizeNote}`
                        : work.size && labelOf(options.sizes, work.size),
                    ]
                      .filter(Boolean)
                      .join(' · '),
                  })),
                  {
                    label: f('returnMethod'),
                    value: v.returnMethod && labelOf(options.returns, v.returnMethod),
                  },
                ],
              },
            ]}
          />
          <AgreeField
            name='pledge'
            checked={v.pledge}
            error={e.pledge}
            onChange={checked => set('pledge', checked)}
          >
            {f('pledge')}
            <ol className='af-agree__list'>
              <li>{f('pledge1')}</li>
              <li>{f('pledge2')}</li>
              <li>{f('pledge3')}</li>
            </ol>
          </AgreeField>
          <AgreeField
            name='consent'
            checked={v.consent}
            error={e.consent}
            onChange={checked => set('consent', checked)}
          >
            {f('consent')} <Link href={href('/privacy-policy')}>{af('privacyLink')}</Link>
          </AgreeField>
        </div>
      ) : null}
    </FormShell>
  )
}
