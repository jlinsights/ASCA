'use client'

import { useMemo } from 'react'
import { ApplySectionHead, LedgerTable } from '@/components/apply/apply-parts'
import { localizeApplication } from '@/app/application/_components/application-copy'
import { KrwPayNote } from '@/components/contests/krw-pay-note'
import { OpenEntryNotice } from '@/components/contests/open-entry-notice'
import { useLanguage } from '@/contexts/language-context'
import type { Language } from '@/lib/i18n/types'
import { GUIDELINE_COPY, type CopyRule } from './contest-23-copy'
import { withAscaAbbr } from '@/components/brand/with-asca-abbr'

/**
 * 제23회 공모요강 요약 — 위 플립북(전문)을 읽지 않아도 출품에 필요한 것을 이 페이지에서 끝낼 수 있게.
 * 순서는 출품자가 묻는 순서: 언제 → 누가·무엇을 → 얼마 → 어떻게 → 무엇을 받나 → 주의할 점.
 * 문구는 언어별로 contest-23-copy 에서 읽는다.
 */

function NumberedRules({ items }: { items: readonly CopyRule[] }) {
  return (
    <ol className='asca-apply__numbered'>
      {items.map(item => (
        <li key={item.title}>
          <div>
            <strong>{item.title}</strong>
            <span>{withAscaAbbr(item.body)}</span>
            {item.points && (
              <ul className='asca-apply__dash-list asca-apply__rule-points'>
                {item.points.map((point, index) => (
                  <li key={index}>{withAscaAbbr(point)}</li>
                ))}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}

export function ContestGuidelines() {
  const { language, t } = useLanguage() as { t: (key: string) => string; language: Language }
  const copy = GUIDELINE_COPY[language]
  // 표구비 표는 출품원서(/application)와 같은 원본·번역을 쓴다 — 두 화면의 출품료 절을 같은 모양으로
  const framingFees = useMemo(() => localizeApplication(key => t(key)).framingFees, [t])
  const ui = (name: string) => t(`ap.ui.${name}`)
  const { next, entry, specs, fees, how, prizes, notice } = copy
  return (
    <>
      <section id='next' aria-labelledby='next-title' className='asca-apply__anchor'>
        <ApplySectionHead
          id='next-title'
          eyebrow={next.eyebrow}
          title={next.title}
          lede={withAscaAbbr(next.lede)}
        />
        <LedgerTable
          formatCell={withAscaAbbr}
          caption={next.caption}
          columns={next.columns.map(label => ({ label }))}
          rows={next.rows.map(row => ({ cells: [row.label, row.value], lead: row.lead }))}
        />
        <p className='asca-apply__note'>{withAscaAbbr(copy.nextNote)}</p>
      </section>

      <section id='entry' aria-labelledby='entry-title' className='asca-apply__anchor'>
        <ApplySectionHead
          id='entry-title'
          eyebrow={entry.eyebrow}
          title={entry.title}
          lede={withAscaAbbr(entry.lede)}
        />
        <NumberedRules items={entry.rules} />
        <ul className='asca-apply__divisions'>
          {entry.divisions.map(division => (
            <li key={division.mark} className='asca-apply__division'>
              <span className='asca-apply__division-mark' aria-hidden='true' lang='ko'>
                {division.mark}
              </span>
              <h3 className='asca-apply__division-title'>{division.title}</h3>
              <p className='asca-apply__division-body'>{withAscaAbbr(division.body)}</p>
            </li>
          ))}
        </ul>
        <p className='asca-apply__note'>{withAscaAbbr(entry.note)}</p>
      </section>

      <section id='specs' aria-labelledby='specs-title' className='asca-apply__anchor'>
        <ApplySectionHead
          id='specs-title'
          eyebrow={specs.eyebrow}
          title={specs.title}
          lede={withAscaAbbr(specs.lede)}
        />
        <dl className='asca-apply__sizes'>
          {specs.sizes.map(size => (
            <div key={size.size} className='asca-apply__size'>
              <dt>{size.name}</dt>
              <dd>{size.size}</dd>
            </div>
          ))}
        </dl>
        <LedgerTable
          formatCell={withAscaAbbr}
          caption={specs.caption}
          columns={next.columns.map(label => ({ label }))}
          rows={specs.rows.map(row => ({ cells: [row.label, row.value] }))}
        />
      </section>

      <section id='fees' aria-labelledby='fees-title' className='asca-apply__anchor'>
        <ApplySectionHead
          id='fees-title'
          eyebrow={fees.eyebrow}
          title={fees.title}
          lede={withAscaAbbr(fees.lede)}
        />
        <div className='asca-apply__split'>
          <div>
            <LedgerTable
              formatCell={withAscaAbbr}
              caption={fees.caption}
              columns={fees.columns}
              rows={fees.rows}
            />
            <p className='asca-apply__note'>{withAscaAbbr(copy.feesNote)}</p>
          </div>
          <div>
            <LedgerTable
              formatCell={withAscaAbbr}
              caption={ui('framingCaption')}
              columns={[
                { label: ui('colSize') },
                { label: ui('colNonMember'), numeric: true },
                { label: ui('colMember'), numeric: true },
              ]}
              rows={framingFees}
            />
            <p className='asca-apply__note'>{ui('framingNote')}</p>
          </div>
        </div>
        <KrwPayNote />
        {/* 해외 출품자 PayPal 안내 — 국내 출품료 안내 바로 아래 (맨 위에 두면 국내 작가가 헷갈린다, 2026-12-20) */}
        <OpenEntryNotice moreHref='#how' />
      </section>

      <section id='how' aria-labelledby='how-title' className='asca-apply__anchor'>
        <ApplySectionHead
          id='how-title'
          eyebrow={how.eyebrow}
          title={how.title}
          lede={withAscaAbbr(how.lede)}
        />
        <NumberedRules items={how.rules} />
        <p className='asca-apply__note'>{withAscaAbbr(copy.howNote)}</p>
      </section>

      <section id='prizes' aria-labelledby='prizes-title' className='asca-apply__anchor'>
        <ApplySectionHead
          id='prizes-title'
          eyebrow={prizes.eyebrow}
          title={prizes.title}
          lede={withAscaAbbr(prizes.lede)}
        />
        <LedgerTable
          formatCell={withAscaAbbr}
          caption={prizes.caption}
          columns={prizes.columns}
          rows={prizes.rows}
        />
        <p className='asca-apply__note'>{withAscaAbbr(copy.prizesNote)}</p>
      </section>

      <section id='notice' aria-labelledby='notice-title' className='asca-apply__anchor'>
        <ApplySectionHead id='notice-title' eyebrow={notice.eyebrow} title={notice.title} />
        <ol className='asca-apply__numbered'>
          {notice.items.map(item => (
            <li key={item}>
              <div>
                <span>{withAscaAbbr(item)}</span>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
