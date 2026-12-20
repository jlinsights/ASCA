'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/language-context'
import { useLocalizedHref } from '@/lib/i18n/use-locale-path'
import type { Language } from '@/lib/i18n/types'
import './pay-notes.css'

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
  /** PayPal 출품료 결제 — 해외 출품자용 */
  pay: {
    title: string
    how: string
    general: string
    student: string
    newTab: string
    separate: string
    /** 별도 청구 금액 표 — 제목과, USD 표기 함수를 받아 [항목, 금액] 줄을 돌려주는 함수 */
    fees: {
      title: string
      rows: (usd: (krw: number) => string) => readonly (readonly [label: string, value: string])[]
    }
  }
}

export const OPEN_ENTRY_EMAIL = 'info@orientalcalligraphy.org'

/**
 * 해외 출품자 출품료 PayPal 결제 링크 (협회 PayPal 계정, 2026-12-18 생성·ACTIVE).
 * 옵션 금액(PayPal 수수료 포함)은 entryFeeTotals()와 같아야 한다 — 일반 1~9점 USD 53~405, 학생·청년 USD 45~338.
 * 결제 화면 언어는 PayPal이 방문자 브라우저·국가에 맞춰 바꾼다.
 */
export const PAYPAL_ENTRY_FEE_LINKS = {
  general: 'https://www.paypal.com/ncp/payment/MUR76Y6QACXK6',
  student: 'https://www.paypal.com/ncp/payment/Z645DL2QY4YMN',
} as const

/**
 * 별도 청구(PayPal 인보이스) 금액의 고정 환율 — 2026-12-18 재홍님 결정: 1,300원 = USD 1.
 * 원화 금액을 이 값으로 나눈 뒤 1달러 단위로 반올림한다.
 */
export const FIXED_KRW_PER_USD = 1300

/**
 * PayPal 수수료(한국 계정의 해외 결제 4.4% + USD 0.30)를 금액에 얹는다 — 2026-12-18 재홍님 결정.
 * 협회 실수령액이 원래 금액이 되도록 역산하고 1달러 단위로 올린다.
 */
export const PAYPAL_FEE_RATE = 0.044
export const PAYPAL_FIXED_FEE_USD = 0.3

export function withPayPalFee(netUsd: number): number {
  return Math.ceil((netUsd + PAYPAL_FIXED_FEE_USD) / (1 - PAYPAL_FEE_RATE) - 1e-9)
}

/** 원화 금액 → 고정 환율로 환산하고 PayPal 수수료를 얹은 USD (1달러 단위 올림) */
export function toUsd(krw: number): number {
  return withPayPalFee(krw / FIXED_KRW_PER_USD)
}

/**
 * 해외 출품료 — PayPal 수수료를 얹기 전 금액(USD). 일반 1점 50·2점째부터 42, 학생·청년 42·35.
 * 점수별 합계(1~9점)에 수수료를 얹은 값이 결제 링크 옵션 금액이다.
 */
export const ENTRY_FEE_NET_USD = { general: [50, 42], student: [42, 35] } as const

export function entryFeeTotals(kind: keyof typeof ENTRY_FEE_NET_USD): number[] {
  const [first, further] = ENTRY_FEE_NET_USD[kind]
  return Array.from({ length: 9 }, (_, i) => withPayPalFee(first + further * i))
}

const GENERAL_TOTALS = entryFeeTotals('general').join('·')
const STUDENT_TOTALS = entryFeeTotals('student').join('·')

const usdLabel = (krw: number) => `USD ${toUsd(krw)}`

/**
 * 별도 청구 원화 금액 — 제23회 공모요강(플립북) 출품료·표구비·「書境」 부스 표.
 * 표구비와 부스는 [비회원(일반), 회원] 순서. 초대작가전은 [1점, 추가 1점마다].
 */
export const SEPARATE_INVOICE_KRW = {
  invited: { recommended: [100_000, 90_000], invited: [200_000, 190_000] },
  mounting: {
    exhibition: [120_000, 100_000],
    full: [100_000, 80_000],
    half: [80_000, 60_000],
  },
  booth: {
    from10: [180_000, 160_000],
    from20: [160_000, 140_000],
    from30: [140_000, 120_000],
    from40: [120_000, 100_000],
  },
} as const

const K = SEPARATE_INVOICE_KRW
type Usd = (krw: number) => string
/** [비회원, 회원] 원화 쌍을 'USD 92/77' 꼴로 */
const pair = (u: Usd, [a, b]: readonly [number, number]) => `${u(a)}/${toUsd(b)}`

export const OPEN_ENTRY_COPY: Record<Language, OpenEntryCopy> = {
  ko: {
    title: '국적과 관계없이 누구나 응모할 수 있습니다',
    lead: '서예·문인화·전각을 하는 분이면 국적·거주지·나이와 관계없이 출품할 수 있습니다. 한국 밖에서 출품하는 분은 다음을 확인해 주세요.',
    items: [
      [
        '출품료',
        `PayPal로 미국 달러 결제(PayPal 수수료 포함, 1~9점 합계) — 일반 USD ${GENERAL_TOTALS} · 학생·청년 USD ${STUDENT_TOTALS}`,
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
    pay: {
      title: '해외 출품자 출품료 결제 (PayPal)',
      how: '부문(일반 또는 학생·청년)에 맞는 버튼을 누르고 출품 점수(1~9점)를 고른 뒤, 출품원서에 쓴 이름을 그대로 적어 주세요. 한국 안에서 출품하는 분은 공모요강의 계좌 납부를 따릅니다.',
      general: '일반 출품료 결제',
      student: '학생·청년 출품료 결제',
      newTab: '새 창에서 PayPal 결제 화면이 열립니다',
      separate:
        '초대작가전 출품비(추천·초대작가), 「書境」 개인·단체 부스(승인 후), 표구비(입선 이상 작품만)는 아래 고정 환율로 미국 달러로 환산하고 PayPal 수수료를 더해 PayPal 인보이스로 따로 청구합니다. 반송비도 지금처럼 따로 청구합니다.',
      fees: {
        title: `따로 청구하는 금액 (고정 환율 ${FIXED_KRW_PER_USD.toLocaleString('en-US')}원 = USD 1, PayPal 수수료 포함)`,
        rows: u => [
          [
            '초대작가전 출품비',
            `추천작가 1점 ${u(K.invited.recommended[0])}, 추가 1점마다 ${u(K.invited.recommended[1])} · 초대작가 1점 ${u(K.invited.invited[0])}, 추가 1점마다 ${u(K.invited.invited[1])}`,
          ],
          [
            '표구비 (입선 이상, 비회원/회원)',
            `국전지 ${pair(u, K.mounting.exhibition)} · 전지 ${pair(u, K.mounting.full)} · 반절 ${pair(u, K.mounting.half)}`,
          ],
          [
            '「書境」 부스 (1점당, 비회원/회원)',
            `10~19점 ${pair(u, K.booth.from10)} · 20~29점 ${pair(u, K.booth.from20)} · 30~39점 ${pair(u, K.booth.from30)} · 40점 이상 ${pair(u, K.booth.from40)}`,
          ],
        ],
      },
    },
  },
  en: {
    title: 'Open to everyone, whatever your nationality',
    lead: 'Anyone who practices calligraphy, literati painting or seal engraving may enter, whatever their nationality, country of residence or age. If you are entering from outside Korea, please note:',
    items: [
      [
        'Entry fee',
        `Paid by PayPal in US dollars, PayPal fee included. Total for 1 to 9 works — open call USD ${GENERAL_TOTALS.replaceAll('·', ', ')}; student and young artist USD ${STUDENT_TOTALS.replaceAll('·', ', ')}`,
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
    pay: {
      title: 'Pay the entry fee by PayPal',
      how: 'Choose the button for your category (open call, or student and young artist), select the number of works (1–9), and enter your name exactly as on your entry form.',
      general: 'Pay open-call entry fee',
      student: 'Pay student / young artist entry fee',
      newTab: 'opens PayPal in a new window',
      separate:
        'Entry fees for the Invited Artists Exhibition (recommended and invited artists), Seokyeong (書境) solo or group booths (after approval) and mounting fees (Selected works and above only) are invoiced separately by PayPal in US dollars, at the fixed rate below, with the PayPal fee included. Return shipping is also invoiced separately, as before.',
      fees: {
        title: `Amounts invoiced separately (fixed rate KRW ${FIXED_KRW_PER_USD.toLocaleString('en-US')} = USD 1, PayPal fee included)`,
        rows: u => [
          [
            'Invited Artists Exhibition entry fee',
            `Recommended artist ${u(K.invited.recommended[0])} for the first work, ${u(K.invited.recommended[1])} for each further work · Invited artist ${u(K.invited.invited[0])} / ${u(K.invited.invited[1])}`,
          ],
          [
            'Mounting (Selected and above, non-member/member)',
            `70×200 cm ${pair(u, K.mounting.exhibition)} · 70×136 cm ${pair(u, K.mounting.full)} · 35×136 cm ${pair(u, K.mounting.half)}`,
          ],
          [
            'Seokyeong (書境) booth (per work, non-member/member)',
            `10–19 works ${pair(u, K.booth.from10)} · 20–29 ${pair(u, K.booth.from20)} · 30–39 ${pair(u, K.booth.from30)} · 40 or more ${pair(u, K.booth.from40)}`,
          ],
        ],
      },
    },
  },
  ja: {
    title: '国籍を問わず、どなたでも応募できます',
    lead: '書道・文人画・篆刻に取り組む方であれば、国籍・居住地・年齢を問わず出品できます。韓国国外から出品される方は、次の点をご確認ください。',
    items: [
      [
        '出品料',
        `PayPalで米ドルにてお支払い（PayPal手数料込み、1〜9点の合計額）— 一般 USD ${GENERAL_TOTALS.replaceAll('·', '・')}、学生・青年作家 USD ${STUDENT_TOTALS.replaceAll('·', '・')}`,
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
    pay: {
      title: '出品料のお支払い（PayPal）',
      how: '部門（一般、または学生・青年作家）に合ったボタンを押し、出品点数（1〜9点）を選んで、出品申込書に書いたお名前をそのままご入力ください。',
      general: '一般 出品料を支払う',
      student: '学生・青年作家 出品料を支払う',
      newTab: '新しいウィンドウでPayPalの支払い画面が開きます',
      separate:
        '招待作家展の出品料（推薦・招待作家）、「書境」個人・団体ブース（承認後）、表具費（入選以上の作品のみ）は、下記の固定為替レートで米ドルに換算し、PayPal手数料を加えて、PayPalの請求書で別途ご請求します。返送費も従来どおり別途ご請求します。',
      fees: {
        title: `別途ご請求する金額（固定為替レート ${FIXED_KRW_PER_USD.toLocaleString('en-US')}ウォン = USD 1、PayPal手数料込み）`,
        rows: u => [
          [
            '招待作家展の出品料',
            `推薦作家 1点目 ${u(K.invited.recommended[0])}・2点目から各 ${u(K.invited.recommended[1])} / 招待作家 1点目 ${u(K.invited.invited[0])}・2点目から各 ${u(K.invited.invited[1])}`,
          ],
          [
            '表具費（入選以上、非会員/会員）',
            `国展紙 ${pair(u, K.mounting.exhibition)}・全紙 ${pair(u, K.mounting.full)}・半切 ${pair(u, K.mounting.half)}`,
          ],
          [
            '「書境」ブース（1点あたり、非会員/会員）',
            `10〜19点 ${pair(u, K.booth.from10)}・20〜29点 ${pair(u, K.booth.from20)}・30〜39点 ${pair(u, K.booth.from30)}・40点以上 ${pair(u, K.booth.from40)}`,
          ],
        ],
      },
    },
  },
  zh: {
    title: '不限國籍，任何人皆可參展',
    lead: '凡從事書法、文人畫、篆刻者，不論國籍、居住地或年齡，皆可出品。自韓國境外出品者，請留意以下事項：',
    items: [
      [
        '出品費',
        `以 PayPal 美元支付（含 PayPal 手續費，1–9件合計）— 一般 USD ${GENERAL_TOTALS.replaceAll('·', '・')}；學生・青年作家 USD ${STUDENT_TOTALS.replaceAll('·', '・')}`,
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
    pay: {
      title: '以 PayPal 支付出品費',
      how: '請依類別（一般，或學生・青年作家）點選按鈕，選擇出品件數（1–9件），並填寫與出品申請表相同的姓名。',
      general: '支付一般出品費',
      student: '支付學生・青年作家出品費',
      newTab: '將於新視窗開啟 PayPal 付款頁面',
      separate:
        '邀請作家展出品費（推薦・邀請作家）、「書境」個人・團體展位（核准後）及裝裱費（僅限入選以上作品），將依下列固定匯率換算為美元並加計 PayPal 手續費，另以 PayPal 帳單請款。退件運費亦照舊另行請款。',
      fees: {
        title: `另行請款金額（固定匯率 ${FIXED_KRW_PER_USD.toLocaleString('en-US')} 韓元 = USD 1，含 PayPal 手續費）`,
        rows: u => [
          [
            '邀請作家展出品費',
            `推薦作家第1件 ${u(K.invited.recommended[0])}、第2件起每件 ${u(K.invited.recommended[1])}；邀請作家第1件 ${u(K.invited.invited[0])}、第2件起每件 ${u(K.invited.invited[1])}`,
          ],
          [
            '裝裱費（入選以上，非會員/會員）',
            `國展紙 ${pair(u, K.mounting.exhibition)}・全紙 ${pair(u, K.mounting.full)}・半切 ${pair(u, K.mounting.half)}`,
          ],
          [
            '「書境」展位（每件，非會員/會員）',
            `10–19件 ${pair(u, K.booth.from10)}・20–29件 ${pair(u, K.booth.from20)}・30–39件 ${pair(u, K.booth.from30)}・40件以上 ${pair(u, K.booth.from40)}`,
          ],
        ],
      },
    },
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
      <section className='asca-apply__open-entry-pay' aria-labelledby='open-entry-pay-title'>
        <h3 id='open-entry-pay-title' className='asca-apply__open-entry-pay-title'>
          {copy.pay.title}
        </h3>
        <p>{copy.pay.how}</p>
        <div className='asca-apply__open-entry-pay-actions'>
          <a
            href={PAYPAL_ENTRY_FEE_LINKS.general}
            target='_blank'
            rel='noopener noreferrer'
            className='asca-apply__open-entry-pay-btn'
          >
            {copy.pay.general}
            <span className='sr-only'> ({copy.pay.newTab})</span>
          </a>
          <a
            href={PAYPAL_ENTRY_FEE_LINKS.student}
            target='_blank'
            rel='noopener noreferrer'
            className='asca-apply__open-entry-pay-btn'
          >
            {copy.pay.student}
            <span className='sr-only'> ({copy.pay.newTab})</span>
          </a>
        </div>
        <p className='asca-apply__open-entry-pay-note'>{copy.pay.separate}</p>
        <div className='asca-apply__open-entry-fees'>
          <p className='asca-apply__open-entry-fees-title'>{copy.pay.fees.title}</p>
          <dl>
            {copy.pay.fees.rows(usdLabel).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <Link href={localized(moreHref)} className='asca-apply__open-entry-more'>
        {copy.more}
      </Link>
    </aside>
  )
}
