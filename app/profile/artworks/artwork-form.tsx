'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  ARTWORK_ACCEPT,
  ARTWORK_STYLES,
  type ArtworkFieldsInput,
  type MyArtwork,
} from '@/lib/artworks/self-upload'

type Translate = (key: string) => string

const OTHER = '__other__'
const KNOWN_STYLES = new Set<string>(ARTWORK_STYLES.map(style => style.value))
const fieldClass =
  'flex h-12 w-full rounded-md border border-input bg-background px-3 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

interface FormState {
  title: string
  titleHanja: string
  titleEn: string
  styleChoice: string
  styleOther: string
  year: string
  width: string
  height: string
  description: string
}

function initialState(artwork: MyArtwork | null): FormState {
  const style = artwork?.style ?? ''
  const known = KNOWN_STYLES.has(style)
  return {
    title: artwork?.title ?? '',
    titleHanja: artwork?.titleHanja ?? '',
    titleEn: artwork?.titleEn ?? '',
    styleChoice: style ? (known ? style : OTHER) : '',
    styleOther: style && !known ? style : '',
    year: String(artwork?.year ?? new Date().getFullYear()),
    width: artwork?.width ? String(artwork.width) : '',
    height: artwork?.height ? String(artwork.height) : '',
    description: artwork?.description ?? '',
  }
}

const number = (value: string) => {
  const parsed = Number(value.replace(',', '.'))
  return value.trim() && Number.isFinite(parsed) ? parsed : null
}

/** 화면의 값 → 서버가 받는 칸. 제목·연도가 맞지 않으면 null */
function toFields(state: FormState): ArtworkFieldsInput | null {
  const title = state.title.trim()
  const year = Number(state.year)
  if (!title || !Number.isInteger(year) || year < 1000) return null
  const style = state.styleChoice === OTHER ? state.styleOther : state.styleChoice
  return {
    title,
    titleHanja: state.titleHanja,
    titleEn: state.titleEn,
    style: style || null,
    year,
    width: number(state.width),
    height: number(state.height),
    description: state.description,
  }
}

/**
 * 작품 올리기·고치기 — 고령 작가가 많아 세 단계(사진 → 정보 → 보내기)로 나누고 큰 글씨·큰 버튼을 쓴다.
 * 꼭 적을 칸은 제목과 제작 연도뿐이다.
 */
export function ArtworkForm({
  artwork,
  busy,
  error,
  t,
  onSubmit,
  onCancel,
}: {
  /** 고칠 작품. 없으면 새로 올리기 */
  artwork: MyArtwork | null
  busy: boolean
  error: string | null
  t: Translate
  onSubmit: (fields: ArtworkFieldsInput, file: File | null) => void
  onCancel: () => void
}) {
  const idPrefix = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [state, setState] = useState<FormState>(() => initialState(artwork))
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(artwork?.imageUrl ?? null)
  const [problem, setProblem] = useState<string | null>(null)
  const editing = Boolean(artwork)
  const field = (name: string) => `${idPrefix}-${name}`

  useEffect(() => {
    heading.current?.focus()
  }, [])
  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const set = (key: keyof FormState) => (value: string) =>
    setState(current => ({ ...current, [key]: value }))

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (!editing && !file) {
      setProblem('myArtworksPhotoMissing')
      return
    }
    const fields = toFields(state)
    if (!fields) {
      setProblem('myArtworksErrorFields')
      return
    }
    setProblem(null)
    onSubmit(fields, file)
  }

  const message = problem ?? error
  return (
    <form
      onSubmit={submit}
      aria-busy={busy}
      className='space-y-8 rounded-lg border border-border bg-card p-5 text-base sm:p-6'
    >
      <h2
        ref={heading}
        tabIndex={-1}
        className='font-serif text-2xl text-foreground focus:outline-none'
      >
        {t(editing ? 'myArtworksFormEditTitle' : 'myArtworksNew')}
      </h2>
      <fieldset disabled={busy} className='space-y-8'>
        <section aria-labelledby={field('photo-step')} className='space-y-3'>
          <h3 id={field('photo-step')} className='text-lg font-semibold text-foreground'>
            {t('myArtworksPhotoStep')}
          </h3>
          <div className='flex flex-wrap items-start gap-5'>
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- 고른 사진·몇 분짜리 주소의 미리 보기
              <img
                src={preview}
                alt={t('myArtworksPhotoPreview')}
                className='h-48 w-auto max-w-[12rem] rounded border border-border bg-muted object-contain'
              />
            ) : (
              <div
                aria-hidden='true'
                className='flex h-48 w-36 items-center justify-center rounded border border-dashed border-border bg-muted text-sm text-muted-foreground'
              >
                {t('myArtworksNoImage')}
              </div>
            )}
            <div className='max-w-md space-y-3'>
              <input
                ref={fileInput}
                id={field('file')}
                type='file'
                accept={ARTWORK_ACCEPT}
                className='sr-only'
                tabIndex={-1}
                aria-hidden='true'
                onChange={event => {
                  const chosen = event.target.files?.[0] ?? null
                  event.target.value = ''
                  if (chosen) {
                    setFile(chosen)
                    setProblem(null)
                  }
                }}
              />
              <Button
                type='button'
                variant='outline'
                className='min-h-12 px-5 text-base'
                onClick={() => fileInput.current?.click()}
                aria-describedby={field('photo-help')}
              >
                {t(preview ? 'myArtworksPhotoChange' : 'myArtworksPhotoChoose')}
              </Button>
              <p id={field('photo-help')} className='text-sm leading-relaxed text-muted-foreground'>
                {t('myArtworksPhotoHelp')}
                {editing && ` ${t('myArtworksPhotoKeep')}`}
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby={field('info-step')} className='space-y-5'>
          <h3 id={field('info-step')} className='text-lg font-semibold text-foreground'>
            {t('myArtworksInfoStep')}
          </h3>
          <div className='space-y-2'>
            <Label htmlFor={field('title')} className='text-base'>
              {t('myArtworksTitleLabel')}{' '}
              <span className='text-sm font-normal text-muted-foreground'>
                ({t('myArtworksRequired')})
              </span>
            </Label>
            <Input
              id={field('title')}
              className='h-12 text-base md:text-base'
              value={state.title}
              onChange={event => set('title')(event.target.value)}
              maxLength={200}
              required
              aria-required='true'
            />
          </div>
          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor={field('title-hanja')} className='text-base'>
                {t('myArtworksTitleHanja')}{' '}
                <span className='text-sm font-normal text-muted-foreground'>
                  ({t('myArtworksOptional')})
                </span>
              </Label>
              <Input
                id={field('title-hanja')}
                lang='zh-Hant'
                className='h-12 text-base md:text-base'
                value={state.titleHanja}
                onChange={event => set('titleHanja')(event.target.value)}
                maxLength={200}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor={field('title-en')} className='text-base'>
                {t('myArtworksTitleEn')}{' '}
                <span className='text-sm font-normal text-muted-foreground'>
                  ({t('myArtworksOptional')})
                </span>
              </Label>
              <Input
                id={field('title-en')}
                lang='en'
                className='h-12 text-base md:text-base'
                value={state.titleEn}
                onChange={event => set('titleEn')(event.target.value)}
                maxLength={200}
              />
            </div>
          </div>
          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor={field('style')} className='text-base'>
                {t('myArtworksStyle')}{' '}
                <span className='text-sm font-normal text-muted-foreground'>
                  ({t('myArtworksOptional')})
                </span>
              </Label>
              <select
                id={field('style')}
                className={fieldClass}
                value={state.styleChoice}
                onChange={event => set('styleChoice')(event.target.value)}
              >
                <option value=''>{t('myArtworksStyleChoose')}</option>
                {ARTWORK_STYLES.map(style => (
                  <option key={style.value} value={style.value}>
                    {t(`myArtworksStyle${style.key}`)}
                  </option>
                ))}
                <option value={OTHER}>{t('myArtworksStyleOther')}</option>
              </select>
            </div>
            {state.styleChoice === OTHER && (
              <div className='space-y-2'>
                <Label htmlFor={field('style-other')} className='text-base'>
                  {t('myArtworksStyleOtherLabel')}
                </Label>
                <Input
                  id={field('style-other')}
                  className='h-12 text-base md:text-base'
                  value={state.styleOther}
                  onChange={event => set('styleOther')(event.target.value)}
                  maxLength={200}
                />
              </div>
            )}
          </div>
          <div className='grid gap-4 sm:grid-cols-3'>
            <div className='space-y-2'>
              <Label htmlFor={field('year')} className='text-base'>
                {t('myArtworksYear')}{' '}
                <span className='text-sm font-normal text-muted-foreground'>
                  ({t('myArtworksRequired')})
                </span>
              </Label>
              <Input
                id={field('year')}
                type='number'
                inputMode='numeric'
                min={1000}
                max={new Date().getFullYear() + 1}
                className='h-12 text-base md:text-base'
                value={state.year}
                onChange={event => set('year')(event.target.value)}
                required
                aria-required='true'
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor={field('width')} className='text-base'>
                {t('myArtworksWidth')}{' '}
                <span className='text-sm font-normal text-muted-foreground'>
                  ({t('myArtworksOptional')})
                </span>
              </Label>
              <Input
                id={field('width')}
                type='number'
                inputMode='decimal'
                min={0.1}
                step='any'
                className='h-12 text-base md:text-base'
                value={state.width}
                onChange={event => set('width')(event.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor={field('height')} className='text-base'>
                {t('myArtworksHeight')}{' '}
                <span className='text-sm font-normal text-muted-foreground'>
                  ({t('myArtworksOptional')})
                </span>
              </Label>
              <Input
                id={field('height')}
                type='number'
                inputMode='decimal'
                min={0.1}
                step='any'
                className='h-12 text-base md:text-base'
                value={state.height}
                onChange={event => set('height')(event.target.value)}
              />
            </div>
          </div>
          <div className='space-y-2'>
            <Label htmlFor={field('description')} className='text-base'>
              {t('myArtworksDescription')}{' '}
              <span className='text-sm font-normal text-muted-foreground'>
                ({t('myArtworksOptional')})
              </span>
            </Label>
            <Textarea
              id={field('description')}
              className='text-base md:text-base'
              value={state.description}
              onChange={event => set('description')(event.target.value)}
              maxLength={5000}
              rows={5}
              aria-describedby={field('description-help')}
            />
            <p id={field('description-help')} className='text-sm text-muted-foreground'>
              {t('myArtworksDescriptionHelp')}
            </p>
          </div>
        </section>

        <section aria-labelledby={field('send-step')} className='space-y-3'>
          <h3 id={field('send-step')} className='text-lg font-semibold text-foreground'>
            {t('myArtworksSendStep')}
          </h3>
          <p className='text-sm leading-relaxed text-muted-foreground'>{t('myArtworksSendHelp')}</p>
          {message && (
            <p role='alert' className='text-base font-medium text-destructive'>
              {t(message)}
            </p>
          )}
          <div className='flex flex-wrap gap-3'>
            <Button type='submit' className='min-h-12 px-6 text-base'>
              {t(busy ? 'authNativeBusy' : editing ? 'myArtworksSaveEdit' : 'myArtworksSend')}
            </Button>
            <Button
              type='button'
              variant='outline'
              className='min-h-12 px-6 text-base'
              onClick={onCancel}
            >
              {t('myArtworksCancel')}
            </Button>
          </div>
        </section>
      </fieldset>
    </form>
  )
}
