'use client'
import Image, { type ImageProps } from 'next/image'
import { isProtectedPortraitUrl } from '@/lib/profile/portrait'

export function PortraitImage(props: ImageProps) {
  const { alt, ...rest } = props
  return (
    <Image
      {...rest}
      alt={alt}
      unoptimized={
        props.unoptimized || (typeof props.src === 'string' && isProtectedPortraitUrl(props.src))
      }
    />
  )
}
