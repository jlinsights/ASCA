'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar, MapPin, Eye, Star, Ticket, User, Users, ExternalLink } from 'lucide-react'
import type { Exhibition } from '@/lib/types/cms-legacy'
import { useLanguage } from '@/contexts/language-context'
import { statusColors, statusLabelKeys, formatExhibitionDate } from './exhibitions-meta'

interface ExhibitionCardProps {
  exhibition: Exhibition
  featured?: boolean
}

export function ExhibitionCard({ exhibition, featured = false }: ExhibitionCardProps) {
  const { t, metadata } = useLanguage()
  const locale = metadata.locale
  const statusKey = statusLabelKeys[exhibition.status as keyof typeof statusLabelKeys]
  return (
    <Card
      className={`group overflow-hidden shadow-sm hover:shadow-lg transition-[box-shadow,border-color] duration-300 ${
        featured ? 'border-warning/30 bg-warning/5' : 'border-border/50 hover:border-border'
      }`}
    >
      <div className='relative'>
        <Link href={`/exhibitions/${exhibition.id}`}>
          <div className='aspect-[4/3] relative overflow-hidden cursor-pointer'>
            <Image
              src={exhibition.featured_image_url || '/images/exhibitions/poster-20th.avif'}
              alt={exhibition.title}
              fill
              sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
              className='object-cover group-hover:scale-105 transition-transform duration-300'
            />
            <div className='absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent' />

            {/* 상태 배지 — 틴트 배경이 반투명이라 사진 위에서는 불투명 바탕을 깐다 */}
            <div className='absolute top-3 right-3 rounded-full bg-card'>
              <Badge className={statusColors[exhibition.status as keyof typeof statusColors]}>
                {statusKey ? t(statusKey) : exhibition.status}
              </Badge>
            </div>

            {/* 주요 전시회 표시 */}
            {exhibition.is_featured && (
              <div className='absolute top-3 left-3'>
                <Badge className='bg-highlight text-highlight-foreground border-0 shadow-md'>
                  <Star className='h-3 w-3 mr-1' />
                  {t('exCardFeatured')}
                </Badge>
              </div>
            )}

            {/* 조회수 */}
            <div className='absolute bottom-3 right-3 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1'>
              <div className='flex items-center gap-1 text-white text-sm'>
                <Eye className='h-3 w-3' />
                <span className='font-medium'>{exhibition.views}</span>
              </div>
            </div>
          </div>
        </Link>

        <CardContent className='p-6'>
          <div className='mb-3'>
            <Link href={`/exhibitions/${exhibition.id}`}>
              <h3 className='text-lg font-bold mb-2 text-foreground group-hover:text-primary cursor-pointer transition-colors line-clamp-2'>
                {exhibition.title}
              </h3>
            </Link>

            {exhibition.subtitle && (
              <p className='text-sm text-muted-foreground font-medium mb-2'>
                {exhibition.subtitle}
              </p>
            )}
          </div>

          <p className='text-muted-foreground mb-4 leading-relaxed line-clamp-3 text-sm'>
            {exhibition.description}
          </p>

          <div className='space-y-3 text-sm'>
            <div className='flex items-center gap-2 text-muted-foreground'>
              <Calendar className='h-4 w-4 text-primary' />
              <span className='font-medium'>
                {formatExhibitionDate(exhibition.start_date, locale)} -{' '}
                {formatExhibitionDate(exhibition.end_date, locale)}
              </span>
            </div>

            {exhibition.venue && (
              <div className='flex items-center gap-2 text-muted-foreground'>
                <MapPin className='h-4 w-4 text-primary' />
                <span className='line-clamp-1'>{exhibition.venue}</span>
              </div>
            )}

            {exhibition.curator && (
              <div className='flex items-center gap-2 text-muted-foreground'>
                <User className='h-4 w-4 text-primary' />
                <span>{t('exCardCurator').replace('{n}', exhibition.curator)}</span>
              </div>
            )}

            <div className='flex items-center justify-between pt-2 border-t border-border/30'>
              <div className='flex items-center gap-4'>
                {exhibition.max_capacity && (
                  <div className='flex items-center gap-1 text-muted-foreground'>
                    <Users className='h-4 w-4' />
                    <span className='text-xs'>
                      {t('exCardCapacity').replace('{n}', String(exhibition.max_capacity))}
                    </span>
                  </div>
                )}
                <Link href={`/exhibitions/${exhibition.id}`}>
                  <Button
                    variant='outline'
                    size='sm'
                    className='text-xs hover:bg-primary hover:text-primary-foreground transition-colors'
                  >
                    <ExternalLink className='h-3 w-3 mr-1' />
                    {t('exCardDetails')}
                  </Button>
                </Link>
              </div>

              {exhibition.ticket_price && (
                <div className='flex items-center gap-1 text-primary font-bold'>
                  <Ticket className='h-4 w-4' />
                  <span>
                    {t('exCardPrice').replace(
                      '{n}',
                      exhibition.ticket_price.toLocaleString(locale)
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </div>
    </Card>
  )
}
