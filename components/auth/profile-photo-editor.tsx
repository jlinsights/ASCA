'use client'
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '@/contexts/language-context'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

export function ProfilePhotoEditor({
  onChange,
  onBusyChange,
  disabled,
}: {
  onChange: (photo: Blob | null) => void
  onBusyChange: (busy: boolean) => void
  disabled: boolean
}) {
  const { t } = useLanguage()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [crop, setCrop] = useState({ zoom: 1, x: 50, y: 50 })
  const [error, setError] = useState(false)
  const [decoding, setDecoding] = useState(false)
  const generation = useRef(0)
  useEffect(
    () => () => {
      generation.current++
    },
    []
  )
  useEffect(() => {
    if (!image || !canvas.current) return
    const version = ++generation.current
    onBusyChange(true)
    const target = canvas.current
    const context = target.getContext('2d')
    if (!context) {
      setError(true)
      onBusyChange(false)
      return
    }
    context.clearRect(0, 0, 900, 1200)
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, 900, 1200)
    const scale = Math.max(900 / image.naturalWidth, 1200 / image.naturalHeight) * crop.zoom
    const width = 900 / scale,
      height = 1200 / scale
    context.drawImage(
      image,
      ((image.naturalWidth - width) * crop.x) / 100,
      ((image.naturalHeight - height) * crop.y) / 100,
      width,
      height,
      0,
      0,
      900,
      1200
    )
    target.toBlob(
      blob => {
        if (version !== generation.current) return
        if (!blob) {
          setError(true)
          setImage(null)
        }
        onChange(blob)
        onBusyChange(false)
      },
      'image/jpeg',
      0.88
    )
  }, [image, crop, onChange, onBusyChange])
  async function choose(file: File | undefined) {
    if (!file) return
    const version = ++generation.current
    onBusyChange(true)
    setDecoding(true)
    setError(false)
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 20 * 1024 * 1024
    ) {
      setError(true)
      onBusyChange(false)
      setDecoding(false)
      return
    }
    const url = URL.createObjectURL(file)
    const next = new window.Image()
    try {
      next.src = url
      await next.decode()
      if (version !== generation.current) return
      if (next.naturalWidth * next.naturalHeight > 40_000_000) throw new Error('IMAGE_TOO_LARGE')
      setImage(next)
      setCrop({ zoom: 1, x: 50, y: 50 })
    } catch {
      if (version === generation.current) {
        setError(true)
        onBusyChange(false)
      }
    } finally {
      URL.revokeObjectURL(url)
      if (version === generation.current) setDecoding(false)
    }
  }
  return (
    <div className='space-y-4'>
      <Label htmlFor='portrait-file'>{t('profileEditorChoosePhoto')}</Label>
      <input
        id='portrait-file'
        type='file'
        accept='image/jpeg,image/png,image/webp'
        disabled={disabled}
        aria-describedby='portrait-help'
        onChange={e => {
          void choose(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <p id='portrait-help'>{t('profileEditorPhotoHelp')}</p>
      <canvas
        ref={canvas}
        width={900}
        height={1200}
        role='img'
        aria-label={t('profileEditorPhoto')}
        className={image ? 'member-portrait' : 'hidden'}
      />
      {image && (
        <div className='space-y-3'>
          {(['zoom', 'x', 'y'] as const).map(key => (
            <div key={key}>
              <Label htmlFor={`crop-${key}`}>
                {t(
                  key === 'zoom'
                    ? 'profileEditorZoom'
                    : key === 'x'
                      ? 'profileEditorHorizontal'
                      : 'profileEditorVertical'
                )}
              </Label>
              <input
                id={`crop-${key}`}
                type='range'
                min={key === 'zoom' ? 1 : 0}
                max={key === 'zoom' ? 3 : 100}
                step={key === 'zoom' ? 0.05 : 1}
                value={crop[key]}
                disabled={disabled || decoding}
                onChange={e => {
                  onBusyChange(true)
                  setCrop({ ...crop, [key]: Number(e.target.value) })
                }}
              />
            </div>
          ))}
          <Button
            type='button'
            variant='outline'
            disabled={disabled}
            onClick={() => {
              generation.current++
              setImage(null)
              onChange(null)
              onBusyChange(false)
            }}
          >
            {t('cancel')}
          </Button>
        </div>
      )}
      {error && <p role='alert'>{t('profileEditorPhotoError')}</p>}
    </div>
  )
}
