'use client'
import { useLanguage } from '@/contexts/language-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { ProfilePhotoEditor } from '@/components/auth/profile-photo-editor'
import { PortraitImage } from '@/components/artists/portrait-image'
import { normalizeSocialLink } from '@/lib/profile/social-links'
import {
  SOCIAL_PLATFORMS,
  type ArtistProfileEditorData,
  type ArtistProfileUpdates,
} from '@/lib/types/profile-editor'
export type Form = Required<
  Pick<
    ArtistProfileUpdates,
    | 'name'
    | 'slug'
    | 'nameEn'
    | 'nameHanja'
    | 'artName'
    | 'artistMessage'
    | 'featuredArtworkId'
    | 'bio'
    | 'bioEn'
    | 'birthYear'
    | 'specialization'
    | 'careerEntries'
    | 'socialLinks'
  >
>

interface Props {
  form: Form
  profile: ArtistProfileEditorData
  change: <K extends keyof Form>(field: K, value: Form[K]) => void
  invalidFields: string[]
  specialties: string
  onSpecialtiesChange: (value: string) => void
  saving: boolean
  photo: {
    value: Blob | null
    removed: boolean
    key: string
    onChange: (value: Blob | null) => void
    onBusyChange: (value: boolean) => void
    onRemove: () => void
  }
}
export function ProfileEditorFields({
  form,
  profile,
  change,
  invalidFields,
  specialties,
  onSpecialtiesChange,
  saving,
  photo,
}: Props) {
  const { t } = useLanguage()
  const fieldError = (field: string) =>
    invalidFields.includes(field) ? (
      <p id={`error-${field}`} role='alert'>
        {t(field === 'slug' ? 'profileEditorSlugHelp' : 'profileEditorInvalid')}
      </p>
    ) : null
  const textFields = [
    ['name', 'profileEditorName', 200],
    ['nameEn', 'profileEditorNameEn', 200],
    ['nameHanja', 'profileEditorNameHanja', 200],
    ['artName', 'profileEditorArtName', 100],
  ] as const
  return (
    <fieldset disabled={saving} className='space-y-8'>
      <section id='photo' className='member-section'>
        <h2>{t('profileEditorPhoto')}</h2>
        <div className='member-fields'>
          {profile.profileImage && !photo.value && !photo.removed && (
            <PortraitImage
              src={profile.profileImage}
              alt={profile.name}
              width={240}
              height={320}
              className='object-cover aspect-[3/4]'
            />
          )}
          <ProfilePhotoEditor
            key={photo.key}
            onChange={photo.onChange}
            onBusyChange={photo.onBusyChange}
            disabled={saving}
          />
          {(profile.profileImage || photo.value) && (
            <Button variant='outline' type='button' onClick={photo.onRemove}>
              {t('profileEditorRemovePhoto')}
            </Button>
          )}
        </div>
      </section>
      <section id='address' className='member-section'>
        <h2>{t('profileEditorSlug')}</h2>
        <div className='member-fields'>
          <Label htmlFor='artist-slug'>{t('profileEditorSlug')}</Label>
          <Input
            id='artist-slug'
            value={form.slug ?? ''}
            maxLength={60}
            autoCapitalize='none'
            autoCorrect='off'
            spellCheck={false}
            aria-describedby='slug-help'
            aria-invalid={invalidFields.includes('slug')}
            onChange={e => change('slug', e.target.value)}
          />
          <p id='slug-help'>{t('profileEditorSlugHelp')}</p>
          <p className='break-all'>
            {form.slug?.trim()
              ? `/artists/${form.slug.trim().toLowerCase()}`
              : t('profileEditorSlugEmpty')}
          </p>
          {fieldError('slug')}
        </div>
      </section>
      <section id='names' className='member-section'>
        <h2>{t('profileEditorName')}</h2>
        <div className='member-fields'>
          {textFields.map(([field, label, max]) => (
            <div key={field}>
              <Label htmlFor={`artist-${field}`}>{t(label)}</Label>
              <Input
                id={`artist-${field}`}
                value={form[field] ?? ''}
                required={field === 'name'}
                maxLength={max}
                aria-invalid={invalidFields.includes(field)}
                aria-describedby={invalidFields.includes(field) ? `error-${field}` : undefined}
                onChange={e => change(field, e.target.value)}
              />
              {fieldError(field)}
            </div>
          ))}
          <p>{t('profileEditorNamePolicy')}</p>
          <div>
            <Label htmlFor='artist-birth-year'>{t('profileEditorBirth')}</Label>
            <Input
              id='artist-birth-year'
              type='number'
              inputMode='numeric'
              min={1000}
              max={new Date().getFullYear()}
              value={form.birthYear ?? ''}
              aria-invalid={invalidFields.includes('birthYear')}
              onChange={e => change('birthYear', e.target.value ? Number(e.target.value) : null)}
            />
            {fieldError('birthYear')}
          </div>
          <div>
            <Label htmlFor='artist-specialties'>{t('profileEditorSpecialties')}</Label>
            <Input
              id='artist-specialties'
              value={specialties}
              onChange={e => onSpecialtiesChange(e.target.value)}
              aria-describedby='specialties-help'
            />
            <p id='specialties-help'>{t('profileEditorSpecialtiesHelp')}</p>
            {fieldError('specialization')}
          </div>
        </div>
      </section>
      <section id='message' className='member-section'>
        <h2>{t('profileEditorMessage')}</h2>
        <div className='member-fields'>
          <Label htmlFor='artist-message'>{t('profileEditorMessage')}</Label>
          <Textarea
            id='artist-message'
            value={form.artistMessage ?? ''}
            rows={5}
            maxLength={1000}
            aria-describedby='message-help'
            onChange={e => change('artistMessage', e.target.value)}
          />
          <p id='message-help'>{t('profileEditorMessageHelp')}</p>
          <p>{(form.artistMessage ?? '').length} / 1,000</p>
          {fieldError('artistMessage')}
        </div>
      </section>
      <section id='featured' className='member-section'>
        <h2>{t('profileEditorFeatured')}</h2>
        <div className='member-fields'>
          <Label htmlFor='featured-work'>{t('profileEditorFeatured')}</Label>
          <select
            id='featured-work'
            className='w-full min-w-0 rounded-md border border-input bg-background px-3'
            value={form.featuredArtworkId ?? ''}
            aria-describedby='featured-help'
            onChange={e => change('featuredArtworkId', e.target.value || null)}
          >
            <option value=''>{t('profileEditorFeaturedNone')}</option>
            {form.featuredArtworkId &&
              !profile.publishedWorks?.some(work => work.id === form.featuredArtworkId) && (
                <option value={form.featuredArtworkId}>
                  {t('profileEditorFeaturedUnavailable')}
                </option>
              )}
            {profile.publishedWorks?.map(work => (
              <option key={work.id} value={work.id}>
                {work.title}
              </option>
            ))}
          </select>
          <p id='featured-help'>{t('profileEditorFeaturedHelp')}</p>
          {profile.publishedWorks?.find(work => work.id === form.featuredArtworkId)?.imageUrl && (
            <PortraitImage
              src={
                profile.publishedWorks.find(work => work.id === form.featuredArtworkId)!.imageUrl!
              }
              alt={profile.publishedWorks.find(work => work.id === form.featuredArtworkId)!.title}
              width={240}
              height={320}
              className='max-h-80 w-auto max-w-full object-contain'
            />
          )}
          {fieldError('featuredArtworkId')}
        </div>
      </section>
      <section id='bio' className='member-section'>
        <h2>{t('profileEditorBio')}</h2>
        <div className='member-fields'>
          {(['bio', 'bioEn'] as const).map(field => (
            <div key={field}>
              <Label htmlFor={`artist-${field}`}>
                {t(field === 'bio' ? 'profileEditorBio' : 'profileEditorBioEn')}
              </Label>
              <Textarea
                id={`artist-${field}`}
                rows={7}
                maxLength={10000}
                value={form[field] ?? ''}
                onChange={e => change(field, e.target.value)}
              />
              {fieldError(field)}
            </div>
          ))}
        </div>
      </section>
      <section id='career' className='member-section'>
        <h2>{t('profileEditorCareer')}</h2>
        <div className='member-fields'>
          {form.careerEntries.map((entry, index) => (
            <div className='member-career' key={index}>
              <div>
                <Label htmlFor={`career-year-${index}`}>
                  {index + 1}. {t('profileEditorYear')}
                </Label>
                <Input
                  id={`career-year-${index}`}
                  type='number'
                  inputMode='numeric'
                  min={1000}
                  max={2999}
                  value={entry.year ?? ''}
                  onChange={e =>
                    change(
                      'careerEntries',
                      form.careerEntries.map((item, i) =>
                        i === index
                          ? { ...item, year: e.target.value ? Number(e.target.value) : null }
                          : item
                      )
                    )
                  }
                />
              </div>
              <div>
                <Label htmlFor={`career-text-${index}`}>{t('profileEditorCareerText')}</Label>
                <Textarea
                  id={`career-text-${index}`}
                  rows={2}
                  maxLength={500}
                  value={entry.text}
                  onChange={e =>
                    change(
                      'careerEntries',
                      form.careerEntries.map((item, i) =>
                        i === index ? { ...item, text: e.target.value } : item
                      )
                    )
                  }
                />
              </div>
              <div className='flex flex-wrap gap-2 sm:col-span-2'>
                {([-1, 1] as const).map(direction => (
                  <Button
                    key={direction}
                    type='button'
                    variant='outline'
                    disabled={
                      index + direction < 0 || index + direction >= form.careerEntries.length
                    }
                    aria-label={`${index + 1}. ${t(direction === -1 ? 'profileEditorMoveUp' : 'profileEditorMoveDown')}`}
                    onClick={() => {
                      const entries = [...form.careerEntries]
                      const other = index + direction
                      const previous = entries[index]!
                      entries[index] = entries[other]!
                      entries[other] = previous
                      change('careerEntries', entries)
                      document.getElementById(`career-text-${other}`)?.focus()
                    }}
                  >
                    {t(direction === -1 ? 'profileEditorMoveUp' : 'profileEditorMoveDown')}
                  </Button>
                ))}
                <Button
                  type='button'
                  variant='outline'
                  aria-label={`${index + 1}. ${t('profileEditorRemoveCareer')}`}
                  onClick={() =>
                    change(
                      'careerEntries',
                      form.careerEntries.filter((_, i) => i !== index)
                    )
                  }
                >
                  {t('profileEditorRemoveCareer')}
                </Button>
              </div>
            </div>
          ))}
          {fieldError('careerEntries')}
          <Button
            type='button'
            variant='outline'
            disabled={form.careerEntries.length >= 50}
            onClick={() => {
              change('careerEntries', [...form.careerEntries, { year: null, text: '' }])
              requestAnimationFrame(() =>
                document.getElementById(`career-text-${form.careerEntries.length}`)?.focus()
              )
            }}
          >
            {t('profileEditorAddCareer')}
          </Button>
        </div>
      </section>
      <section id='social' className='member-section'>
        <h2>{t('profileEditorSocial')}</h2>
        <div className='member-fields'>
          <p>{t('profileEditorSocialHelp')}</p>
          {SOCIAL_PLATFORMS.map(platform => {
            let preview = ''
            try {
              preview = normalizeSocialLink(platform, form.socialLinks[platform] ?? '')
            } catch {
              /* Preserve incomplete input until save. */
            }
            return (
              <div key={platform}>
                <Label htmlFor={`social-${platform}`}>{t(`profileSocial${platform}`)}</Label>
                <Input
                  id={`social-${platform}`}
                  value={form.socialLinks[platform] ?? ''}
                  maxLength={500}
                  autoCapitalize='none'
                  onChange={e =>
                    change('socialLinks', { ...form.socialLinks, [platform]: e.target.value })
                  }
                />
                {preview && (
                  <a
                    className='break-all underline member-action inline-flex items-center'
                    href={preview}
                    target='_blank'
                    rel='noopener noreferrer'
                  >
                    {preview}
                  </a>
                )}
              </div>
            )
          })}
          {fieldError('socialLinks')}
        </div>
      </section>
    </fieldset>
  )
}
