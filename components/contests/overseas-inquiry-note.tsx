'use client'

import { useLanguage } from '@/contexts/language-context'
import type { Language } from '@/lib/i18n/types'
import { OPEN_ENTRY_EMAIL } from './open-entry-notice'
import './overseas-inquiry-note.css'

/**
 * 해외 방문자 문의 안내 — 전시·공모 페이지 맨 아래 한 줄(2026-12-25 벤치마킹 6항).
 * 한국어·일본어·중국어 화면에서는 그 언어 문장 아래 영어를 한 단계 작게 덧붙인다.
 * 영어가 그 페이지의 한국어 본문을 누르지 않도록 상자·강조색 없이 가는 선만 쓴다.
 */
const ENGLISH = {
  title: 'For visitors from abroad',
  body: 'Detailed inquiries about ASCA exhibitions and the open call are welcome by email at {email}. You may write in English, Japanese or Chinese.',
}

const LOCAL: Record<Exclude<Language, 'en'>, string> = {
  ko: '해외에서 전시 관람이나 공모전 출품을 문의하실 분은 이메일({email})로 연락해 주세요. 영어·일본어·중국어로도 자세히 안내합니다.',
  ja: '海外から展覧会のご観覧や公募展へのご出品についてお問い合わせの方は、メール（{email}）でご連絡ください。英語・日本語・中国語でも詳しくご案内します。',
  zh: '海外人士如欲洽詢觀展或公募展出品，請來信 {email}。可使用英文、日文或中文詳細諮詢。',
}

function WithEmail({ text }: { text: string }) {
  const [before, after = ''] = text.split('{email}')
  return (
    <>
      {before}
      <a href={`mailto:${OPEN_ENTRY_EMAIL}`}>{OPEN_ENTRY_EMAIL}</a>
      {after}
    </>
  )
}

export function OverseasInquiryNote() {
  const { language } = useLanguage()
  return (
    <aside className='asca-overseas-note' aria-label={ENGLISH.title}>
      {language === 'en' ? (
        <p lang='en'>
          <strong>{ENGLISH.title}.</strong> <WithEmail text={ENGLISH.body} />
        </p>
      ) : (
        <>
          <p>
            <WithEmail text={LOCAL[language]} />
          </p>
          <p lang='en' className='asca-overseas-note__en'>
            {ENGLISH.title}. {ENGLISH.body.replace('{email}', OPEN_ENTRY_EMAIL)}
          </p>
        </>
      )}
    </aside>
  )
}
