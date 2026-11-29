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
  type Choice,
} from '@/components/apply/form/form-fields'
import { FormShell, ReviewList } from '@/components/apply/form/form-shell'
import { useApplicationForm } from '@/components/apply/form/use-application-form'
import {
  AFFILIATIONS,
  COMMISSIONING_STEPS,
  commissioningCrossCheck,
  commissioningSchema,
  qualificationValue,
} from '@/lib/applications/commissioning-form'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import type { Language } from '@/lib/i18n/types'
import { ROLES } from './commissioning-data'
import { localizeCommissioning } from './commissioning-copy'
import '@/components/apply/form/application-form.css'

/**
 * 대한민국 동양서예대전 위원 위촉 온라인 지원서 — Tally(vGeXgl)를 대신한다. 질문은 협회 지원서
 * 양식(한글·PDF)과 같다. 위원·자격 값은 한국어 원문(ROLES)이고, 화면 라벨은 위원 위촉 지원
 * 페이지의 번역(cm.role.*)을 그대로 쓴다 — 페이지 본문의 자격 목록과 같은 글자가 보인다.
 */

interface Values extends Record<string, unknown> {
  roles: string[]
  qualifications: string[]
  affiliations: string[]
  name: string
  nameHanja: string
  nameEn: string
  penName: string
  email: string
  phone: string
  birthDate: string
  country: string
  address: string
  position: string
  career: string
  website: string
  recommenderName: string
  recommenderTitle: string
  attachmentPath: string
  attachmentName: string
  attachmentSize: number
  pledge: boolean
  consent: boolean
  language: Language
  nickname: string
}

const blank = (language: Language): Values => ({
  roles: [],
  qualifications: [],
  affiliations: [],
  name: '',
  nameHanja: '',
  nameEn: '',
  penName: '',
  email: '',
  phone: '',
  birthDate: '',
  country: '',
  address: '',
  position: '',
  career: '',
  website: '',
  recommenderName: '',
  recommenderTitle: '',
  attachmentPath: '',
  attachmentName: '',
  attachmentSize: 0,
  pledge: false,
  consent: false,
  language,
  nickname: '',
})

export function CommissioningForm() {
  const { t, language } = useLanguage() as { t: (key: string) => string; language: Language }
  const f = (name: string) => t(`cm.form.${name}`)
  const af = useFormCopy()
  const href = useLocalizedHref()
  const form = useApplicationForm<Values>({
    endpoint: '/api/applications/commissioning',
    schema: commissioningSchema,
    steps: COMMISSIONING_STEPS,
    initial: blank(language),
    crossCheck: commissioningCrossCheck,
  })
  const { values: v, set, errors: e } = form
  const [uploading, setUploading] = useState(false)
  // 화면 언어를 바꾸면 메일에 적을 작성 언어도 따라간다
  useEffect(() => set('language', language), [language, set])

  const copy = useMemo(() => localizeCommissioning(key => t(key)), [t])
  const options = useMemo(() => {
    const roles: Choice[] = ROLES.map((role, i) => ({
      value: role.title,
      label: copy.roles[i]?.title ?? role.title,
      detail: copy.roles[i]?.duty,
    }))
    const qualifications = ROLES.map((role, i) => ({
      role: role.title,
      choices: role.qualifications.map((q, j) => ({
        value: qualificationValue(role.title, q),
        label: copy.roles[i]?.qualifications[j] ?? q,
        detail: copy.roles[i]?.title,
      })),
    }))
    const affiliations: Choice[] = AFFILIATIONS.map((value, i) => ({
      value,
      label: t(`cm.form.aff${i}`),
    }))
    return { roles, qualifications, affiliations }
  }, [copy, t])

  const pickedQualifications = options.qualifications
    .filter(group => v.roles.includes(group.role))
    .flatMap(group => group.choices)
  const labelOf = (list: readonly Choice[], value: string) =>
    String(list.find(option => option.value === value)?.label ?? value)
  const allQualifications = options.qualifications.flatMap(group => group.choices)

  const stepNames = [f('step0'), f('step1'), f('step2'), f('step3')]
  const focus = (field: string | null) => {
    if (field) requestAnimationFrame(() => document.getElementById(`af-${field}`)?.focus())
  }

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
      <TrapField name='nickname' value={v.nickname} onChange={value => set('nickname', value)} />

      {form.step === 0 ? (
        <div className='af-group'>
          <ChoiceField
            name='roles'
            legend={f('roles')}
            required
            multiple
            columns={1}
            choices={options.roles}
            value={v.roles}
            error={e.roles}
            onChange={value => {
              const roles = value as string[]
              set('roles', roles)
              // 위원을 빼면 그 위원의 자격 선택도 지운다
              set(
                'qualifications',
                v.qualifications.filter(q => roles.includes(q.split(':')[0] ?? ''))
              )
            }}
          />
          {pickedQualifications.length > 0 ? (
            <ChoiceField
              name='qualifications'
              legend={f('qualifications')}
              hint={f('qualificationsHint')}
              required
              multiple
              columns={1}
              choices={pickedQualifications}
              value={v.qualifications}
              error={e.qualifications}
              onChange={value => set('qualifications', value as string[])}
            />
          ) : (
            <p className='af-step-lede' id='af-qualifications' tabIndex={-1}>
              {f('qualificationsEmpty')}
            </p>
          )}
          <ChoiceField
            name='affiliations'
            legend={f('affiliations')}
            hint={f('affiliationsHint')}
            required
            multiple
            compact
            columns={3}
            choices={options.affiliations}
            value={v.affiliations}
            error={e.affiliations}
            onChange={value => set('affiliations', value as string[])}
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
          <p className='af-step-lede'>{f('careerLede')}</p>
          <TextField
            name='position'
            label={f('position')}
            hint={f('positionHint')}
            required
            autoComplete='organization-title'
            value={v.position}
            error={e.position}
            onChange={value => set('position', value)}
          />
          <TextAreaField
            name='career'
            label={f('career')}
            hint={f('careerHint')}
            required
            rows={6}
            maxLength={4000}
            value={v.career}
            error={e.career}
            onChange={value => set('career', value)}
          />
          <TextField
            name='website'
            type='url'
            inputMode='url'
            autoComplete='url'
            label={f('website')}
            value={v.website}
            error={e.website}
            onChange={value => set('website', value)}
          />
          <div className='af-group af-group--pair'>
            <TextField
              name='recommenderName'
              label={f('recommenderName')}
              hint={f('recommenderNameHint')}
              value={v.recommenderName}
              error={e.recommenderName}
              onChange={value => set('recommenderName', value)}
            />
            <TextField
              name='recommenderTitle'
              label={f('recommenderTitle')}
              value={v.recommenderTitle}
              error={e.recommenderTitle}
              onChange={value => set('recommenderTitle', value)}
            />
          </div>
          <AttachmentField
            name='attachmentPath'
            label={f('attachment')}
            hint={f('attachmentHint')}
            error={e.attachmentPath}
            file={
              v.attachmentPath
                ? { path: v.attachmentPath, name: v.attachmentName, size: v.attachmentSize }
                : null
            }
            onBusyChange={setUploading}
            onChange={file => {
              set('attachmentPath', file?.path ?? '')
              set('attachmentName', file?.name ?? '')
              set('attachmentSize', file?.size ?? 0)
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
                  {
                    label: f('roles'),
                    value: v.roles.map(r => labelOf(options.roles, r)).join(', '),
                  },
                  {
                    label: f('qualifications'),
                    value: v.qualifications.map(q => labelOf(allQualifications, q)).join(' / '),
                  },
                  {
                    label: f('affiliations'),
                    value: v.affiliations.map(a => labelOf(options.affiliations, a)).join(', '),
                  },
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
                  { label: f('position'), value: v.position },
                  { label: f('career'), value: v.career },
                  { label: f('website'), value: v.website },
                  { label: f('recommenderName'), value: v.recommenderName },
                  { label: f('recommenderTitle'), value: v.recommenderTitle },
                  { label: f('attachment'), value: v.attachmentName },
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
