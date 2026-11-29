'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AttachmentField } from '@/components/apply/form/attachment-field'
import {
  AgreeField,
  ChoiceField,
  TextAreaField,
  TextField,
  TrapField,
  useFormCopy,
} from '@/components/apply/form/form-fields'
import { FormShell, ReviewList } from '@/components/apply/form/form-shell'
import { useApplicationForm } from '@/components/apply/form/use-application-form'
import {
  GRADES,
  MEMBERSHIPS,
  RECOMMENDED_STEPS,
  ROUTES,
  TRACKS,
  genreOptions,
  recommendedCrossCheck,
  recommendedSchema,
} from '@/lib/applications/recommended-form'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import type { Language } from '@/lib/i18n/types'
import '@/components/apply/form/application-form.css'

/**
 * 추천·초대작가 온라인 신청서 — Tally(w59jeo)를 대신한다. 질문·보기는 Tally 와 같고,
 * 보기 값은 한국어 원문(저장·메일용)이며 화면 라벨만 rc.form.* 로 바꾼다.
 */

interface Values extends Record<string, unknown> {
  grade: string
  route: string
  track: string
  genres: string[]
  membership: string
  memberHistory: string
  name: string
  nameHanja: string
  nameEn: string
  penName: string
  email: string
  phone: string
  birthDate: string
  country: string
  address: string
  awards: string
  requiredRecord: string
  specialReason: string
  payment: string
  portfolioPath: string
  portfolioName: string
  portfolioSize: number
  consent: boolean
  language: Language
  website: string
}

const blank = (language: Language): Values => ({
  grade: '',
  route: '',
  track: '',
  genres: [],
  membership: '',
  memberHistory: '',
  name: '',
  nameHanja: '',
  nameEn: '',
  penName: '',
  email: '',
  phone: '',
  birthDate: '',
  country: '',
  address: '',
  awards: '',
  requiredRecord: '',
  specialReason: '',
  payment: '',
  portfolioPath: '',
  portfolioName: '',
  portfolioSize: 0,
  consent: false,
  language,
  website: '',
})

export function RecommendedForm() {
  const { t, language } = useLanguage() as { t: (key: string) => string; language: Language }
  const f = (name: string) => t(`rc.form.${name}`)
  const af = useFormCopy()
  const href = useLocalizedHref()
  const form = useApplicationForm<Values>({
    endpoint: '/api/applications/recommended',
    schema: recommendedSchema,
    steps: RECOMMENDED_STEPS,
    initial: blank(language),
    crossCheck: recommendedCrossCheck,
  })
  const { values: v, set, errors: e } = form
  const [uploading, setUploading] = useState(false)
  // 화면 언어를 바꾸면 메일에 적을 작성 언어도 따라간다
  useEffect(() => set('language', language), [language, set])

  const options = useMemo(
    () => ({
      grade: GRADES.map((value, i) => ({
        value,
        label: f(`grade${i}`),
        detail: f(`grade${i}Detail`),
      })),
      route: ROUTES.map((value, i) => ({
        value,
        label: f(`route${i}`),
        detail: f(`route${i}Detail`),
      })),
      track: TRACKS.map((value, i) => ({ value, label: f(`track${i}`) })),
      membership: MEMBERSHIPS.map((value, i) => ({ value, label: f(`membership${i}`) })),
      genres: genreOptions(language),
    }),
    // f 는 t 로 만든다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, language]
  )
  const labelOf = (group: keyof typeof options, value: string) =>
    options[group].find(option => option.value === value)?.label ?? value

  const stepNames = [f('step0'), f('step1'), f('step2'), f('step3')]
  const focus = (field: string | null) => {
    if (field) requestAnimationFrame(() => document.getElementById(`af-${field}`)?.focus())
  }
  const regular = v.route === '일반선임'
  const special = v.route === '특별선임'

  return (
    <FormShell
      title={f('title')}
      steps={stepNames}
      step={form.step}
      status={form.status}
      waiting={uploading}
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
            <li>{f('aside3')}</li>
          </ul>
        </>
      }
    >
      <TrapField name='website' value={v.website} onChange={value => set('website', value)} />

      {form.step === 0 ? (
        <div className='af-group'>
          <ChoiceField
            name='grade'
            legend={f('grade')}
            required
            choices={options.grade}
            value={v.grade}
            error={e.grade}
            onChange={value => set('grade', value as string)}
          />
          <ChoiceField
            name='route'
            legend={f('route')}
            required
            hint={f('routeHint')}
            choices={options.route}
            value={v.route}
            error={e.route}
            onChange={value => set('route', value as string)}
            columns={1}
          />
          <ChoiceField
            name='track'
            legend={f('track')}
            hint={f('trackHint')}
            required
            compact
            choices={options.track}
            value={v.track}
            error={e.track}
            onChange={value => set('track', value as string)}
          />
          <ChoiceField
            name='genres'
            legend={f('genres')}
            required
            multiple
            compact
            columns={3}
            choices={options.genres}
            value={v.genres}
            error={e.genres}
            onChange={value => set('genres', value as string[])}
          />
          <ChoiceField
            name='membership'
            legend={f('membership')}
            required
            columns={1}
            choices={options.membership}
            value={v.membership}
            error={e.membership}
            onChange={value => set('membership', value as string)}
          />
          <TextAreaField
            name='memberHistory'
            label={f('memberHistory')}
            hint={f('memberHistoryHint')}
            required
            rows={3}
            maxLength={1000}
            value={v.memberHistory}
            error={e.memberHistory}
            onChange={value => set('memberHistory', value)}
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
              name='nameEn'
              label={f('nameEn')}
              hint={f('nameEnHint')}
              lang='en'
              value={v.nameEn}
              error={e.nameEn}
              onChange={value => set('nameEn', value)}
            />
            <TextField
              name='penName'
              label={f('penName')}
              value={v.penName}
              error={e.penName}
              onChange={value => set('penName', value)}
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
        </div>
      ) : null}

      {form.step === 2 ? (
        <div className='af-group'>
          <TextAreaField
            name='awards'
            label={f('awards')}
            hint={f('awardsHint')}
            required
            rows={6}
            maxLength={4000}
            value={v.awards}
            error={e.awards}
            onChange={value => set('awards', value)}
          />
          {regular ? (
            <TextAreaField
              name='requiredRecord'
              label={f('requiredRecord')}
              hint={f('requiredRecordHint')}
              required
              rows={5}
              maxLength={4000}
              value={v.requiredRecord}
              error={e.requiredRecord}
              onChange={value => set('requiredRecord', value)}
            />
          ) : null}
          {special ? (
            <TextAreaField
              name='specialReason'
              label={f('specialReason')}
              hint={f('specialReasonHint')}
              required
              rows={5}
              maxLength={4000}
              value={v.specialReason}
              error={e.specialReason}
              onChange={value => set('specialReason', value)}
            />
          ) : null}
          <TextAreaField
            name='payment'
            label={f('payment')}
            hint={f('paymentHint')}
            rows={2}
            maxLength={1000}
            value={v.payment}
            error={e.payment}
            onChange={value => set('payment', value)}
          />
          <AttachmentField
            name='portfolioPath'
            label={f('portfolio')}
            hint={f('portfolioHint')}
            required
            error={e.portfolioPath}
            file={
              v.portfolioPath
                ? { path: v.portfolioPath, name: v.portfolioName, size: v.portfolioSize }
                : null
            }
            onBusyChange={setUploading}
            onChange={file => {
              set('portfolioPath', file?.path ?? '')
              set('portfolioName', file?.name ?? '')
              set('portfolioSize', file?.size ?? 0)
            }}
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
                  { label: f('grade'), value: labelOf('grade', v.grade) },
                  { label: f('route'), value: labelOf('route', v.route) },
                  { label: f('track'), value: labelOf('track', v.track) },
                  {
                    label: f('genres'),
                    value: v.genres.map(g => labelOf('genres', g)).join(', '),
                  },
                  { label: f('membership'), value: labelOf('membership', v.membership) },
                  { label: f('memberHistory'), value: v.memberHistory },
                ],
              },
              {
                title: stepNames[1]!,
                step: 1,
                items: [
                  { label: f('name'), value: v.name },
                  { label: f('nameHanja'), value: v.nameHanja },
                  { label: f('nameEn'), value: v.nameEn },
                  { label: f('penName'), value: v.penName },
                  { label: f('email'), value: v.email },
                  { label: f('phone'), value: v.phone },
                  { label: f('birthDate'), value: v.birthDate },
                  { label: f('country'), value: v.country },
                  { label: f('address'), value: v.address },
                ],
              },
              {
                title: stepNames[2]!,
                step: 2,
                items: [
                  { label: f('awards'), value: v.awards },
                  ...(regular ? [{ label: f('requiredRecord'), value: v.requiredRecord }] : []),
                  ...(special ? [{ label: f('specialReason'), value: v.specialReason }] : []),
                  { label: f('payment'), value: v.payment },
                  { label: f('portfolio'), value: v.portfolioName },
                ],
              },
            ]}
          />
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
