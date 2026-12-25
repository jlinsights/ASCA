'use client'

import Link from 'next/link'
import { Calendar, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { useLanguage } from '@/contexts/language-context'
import { typeConfig, type HistoryEvent } from '../_data/history-events'
import { historyEnglishTitle, localizeHistoryEvent } from '../_data/history-i18n'
import { EnglishTitle, englishSubtitle } from '@/components/brand/english-title'

interface HistoryTimelineCardProps {
  event: HistoryEvent
}

/**
 * Single timeline card rendering an event's type badge, title, subtitle, venue, and date.
 */
export function HistoryTimelineCard({ event: source }: HistoryTimelineCardProps) {
  const { language, t } = useLanguage()
  const event = localizeHistoryEvent(source, language)
  const config = typeConfig[event.type]
  const Icon = config.icon

  return (
    <div className='relative' data-reveal>
      <div className='absolute -left-[calc(2rem+5px)] top-4 w-3 h-3 rounded-full bg-scholar-red border-2 border-background' />

      <Card className='transition-shadow hover:shadow-md'>
        <CardContent className='p-5'>
          <div className='flex flex-wrap items-center gap-2 mb-2'>
            <Badge variant='outline' className={`text-xs ${config.color}`}>
              <Icon className='w-3 h-3 mr-1' />
              {t(config.labelKey)}
            </Badge>
          </div>

          <h3 className='text-base font-semibold mb-1'>
            {event.href ? (
              <Link href={event.href} className='underline-offset-4 hover:underline'>
                {event.title}
              </Link>
            ) : (
              event.title
            )}
          </h3>
          {/* 영문 부제는 전시 이름에만 — 총회·위촉식 같은 행사에는 달지 않는다 */}
          {source.type === 'exhibition' && (
            <EnglishTitle text={englishSubtitle(historyEnglishTitle(source), event)} />
          )}
          {event.subtitle && <p className='text-sm text-muted-foreground mb-2'>{event.subtitle}</p>}

          <div className='flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground'>
            {event.venue && (
              <span className='flex items-center gap-1'>
                <MapPin className='w-3 h-3' />
                {event.venue}
              </span>
            )}
            {event.date && (
              <span className='flex items-center gap-1'>
                <Calendar className='w-3 h-3' />
                {event.date}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
