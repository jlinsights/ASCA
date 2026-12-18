'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import type { Language } from '@/lib/i18n/types'

/**
 * 국적과 관계없이 누구나 응모할 수 있다는 안내와 해외 출품 조건 요약 (2026-12-18 재홍님 결정).
 * 공모전 안내(/contests)와 출품원서(/application) 맨 앞에 같은 상자로 싣는다.
 * 자세한 조건은 공모요강 ‘출품 방법 › 해외 출품’(/contests#how)에 있고, 이 상자는 그 요약이다.
 */

interface OpenEntryCopy {
  title: string
  lead: string
  items: readonly (readonly [label: string, body: string])[]
  /** 문의 안내 — {email} 자리에 메일 주소 링크가 들어간다 */
  ask: string
  more: string
}

export const OPEN_ENTRY_EMAIL = 'info@orientalcalligraphy.org'

export const OPEN_ENTRY_COPY: Record<Language, OpenEntryCopy> = {
  ko: {
    title: '국적과 관계없이 누구나 응모할 수 있습니다',
    lead: '서예·문인화·전각을 하는 분이면 국적·거주지·나이와 관계없이 출품할 수 있습니다. 한국 밖에서 출품하는 분은 다음을 확인해 주세요.',
    items: [
      [
        '출품료',
        'PayPal로 미국 달러 결제 — 일반 1점 USD 50, 2점째부터 USD 42 · 학생·청년 USD 42·35',
      ],
      [
        '작품 접수',
        '원본 작품이 마감일(2027년 1월 31일)까지 사무국에 도착해야 하며, 사진 예선은 없습니다',
      ],
      ['심사', '3월 13일 2차 휘호 심사 참석은 면제받을 수 있고, 심사 기준은 같습니다'],
      [
        '작품 반송',
        '현장에서 찾아가기 어려우면 본인 부담으로 반송합니다. 협회가 EMS·UPS·DHL·FedEx 중 가장 저렴한 조건을 미리 안내하고, 반송비는 PayPal로 따로 받습니다',
      ],
      ['상금', '시상식 현장에서 지급합니다'],
    ],
    ask: '궁금한 점은 이메일({email})로 문의해 주세요. 한국어는 물론 영어·일본어·중국어로도 문의할 수 있습니다.',
    more: '해외 출품 안내 전체 보기',
  },
  en: {
    title: 'Open to everyone, whatever your nationality',
    lead: 'Anyone who practices calligraphy, literati painting or seal engraving may enter, whatever their nationality, country of residence or age. If you are entering from outside Korea, please note:',
    items: [
      [
        'Entry fee',
        'Paid by PayPal in US dollars — open call USD 50 for the first work and USD 42 for each further work; student and young artist USD 42 / USD 35',
      ],
      [
        'Submission',
        'The original work must reach the Society office by the deadline (31 January 2027); there is no photo preselection',
      ],
      [
        'Judging',
        'You may be exempted from attending the live brushwork judging on 13 March; the judging criteria are the same',
      ],
      [
        'Return of works',
        'If you cannot collect your work on site, it is returned at your expense. The Society tells you the cheapest of EMS, UPS, DHL and FedEx beforehand, and you pay the return cost separately by PayPal',
      ],
      ['Prize money', 'Paid at the award ceremony'],
    ],
    ask: 'Questions? Email us at {email}. You are welcome to write in English, Japanese or Chinese.',
    more: 'Full terms for entering from outside Korea',
  },
  ja: {
    title: '国籍を問わず、どなたでも応募できます',
    lead: '書道・文人画・篆刻に取り組む方であれば、国籍・居住地・年齢を問わず出品できます。韓国国外から出品される方は、次の点をご確認ください。',
    items: [
      [
        '出品料',
        'PayPalで米ドルにてお支払い — 一般 1点目 USD 50・2点目から各 USD 42、学生・青年作家 USD 42・35',
      ],
      [
        '作品の受付',
        '原本作品が締切日（2027年1月31日）までに事務局へ到着する必要があり、写真による予選はありません',
      ],
      ['審査', '3月13日の揮毫審査は参加を免除できます。審査基準は同じです'],
      [
        '作品の返送',
        '現地で受け取れない場合は出品者の負担で返送します。協会がEMS・UPS・DHL・FedExのうち最も安い条件を事前にお知らせし、返送費はPayPalで別途お支払いいただきます',
      ],
      ['賞金', '授賞式の会場で支給します'],
    ],
    ask: 'ご不明な点はメール（{email}）でお問い合わせください。英語・日本語・中国語でのお問い合わせも受け付けています。',
    more: '海外からの出品の詳しい条件',
  },
  zh: {
    title: '不限國籍，任何人皆可參展',
    lead: '凡從事書法、文人畫、篆刻者，不論國籍、居住地或年齡，皆可出品。自韓國境外出品者，請留意以下事項：',
    items: [
      [
        '出品費',
        '以 PayPal 美元支付 — 一般第1件 USD 50、第2件起每件 USD 42；學生・青年作家 USD 42・35',
      ],
      ['作品收件', '原件作品須於截止日（2027年1月31日）前寄達事務局，不設照片初審'],
      ['評審', '3月13日揮毫評審可申請免出席，評審標準相同'],
      [
        '作品退件',
        '若無法現場領回作品，由出品者自付費用寄回；協會將事先告知 EMS、UPS、DHL、FedEx 中最便宜的方案，退件運費另以 PayPal 支付',
      ],
      ['獎金', '於頒獎典禮現場發放'],
    ],
    ask: '如有疑問，請來信 {email}。可使用英文、日文或中文詢問。',
    more: '境外出品的完整規定',
  },
}

interface OpenEntryNoticeProps {
  /** 자세한 해외 출품 안내로 가는 주소 — 공모전 화면에서는 '#how', 다른 화면에서는 '/contests#how' */
  moreHref: string
}

export function OpenEntryNotice({ moreHref }: OpenEntryNoticeProps) {
  const { language } = useLanguage()
  const localized = useLocalizedHref()
  const copy = OPEN_ENTRY_COPY[language]
  const [askPre, askPost = ''] = copy.ask.split('{email}')

  return (
    <aside className='asca-apply__open-entry' aria-labelledby='open-entry-title'>
      <h2 id='open-entry-title' className='asca-apply__open-entry-title'>
        {copy.title}
      </h2>
      <p>{copy.lead}</p>
      <dl className='asca-apply__open-entry-list'>
        {copy.items.map(([label, body]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{body}</dd>
          </div>
        ))}
      </dl>
      <p className='asca-apply__open-entry-ask'>
        {askPre}
        <a href={`mailto:${OPEN_ENTRY_EMAIL}`}>{OPEN_ENTRY_EMAIL}</a>
        {askPost}
      </p>
      <Link href={localized(moreHref)} className='asca-apply__open-entry-more'>
        {copy.more}
      </Link>
    </aside>
  )
}
