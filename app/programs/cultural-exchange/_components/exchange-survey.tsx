import Link from 'next/link'
import { TallyEmbed } from '@/components/apply/tally-embed'
import { EXCHANGE_TRIP_SURVEY } from '@/lib/surveys/exchange-trip-2027'
import styles from './exchange-survey.module.css'

/** 첫 쪽(인사말과 참가 의향)이 다 보이는 높이 — 스크립트가 뜨면 실제 높이로 맞춘다 */
const INITIAL_HEIGHT = 720

/** 2027 하반기 교류 기행 의견 조사 — 제목과 안내는 사이트 글자로, 문항은 Tally 양식으로 */
export function ExchangeSurvey() {
  return (
    <section
      id={EXCHANGE_TRIP_SURVEY.anchor}
      aria-labelledby='exchange-survey-title'
      className={`asca-apply ${styles.survey}`}
    >
      <h2 id='exchange-survey-title' className={styles.title}>
        2027 하반기 교류 기행 의견 조사
      </h2>
      <p className={styles.lede}>
        행선지와 시기를 정하기에 앞서 의견을 듣습니다. 회원이 아니어도 참여할 수 있으며, 2027년 2월
        15일(월)에 마감합니다. 적어 주신 개인정보의 처리는{' '}
        <Link href='/privacy-policy'>개인정보처리방침</Link>
        에서 볼 수 있습니다.
      </p>
      {/* 양식 글자가 남색으로 고정돼 있어, 어두운 화면에서도 종이 바탕 위에 올린다 */}
      <div className={styles.sheet}>
        <TallyEmbed
          formId={EXCHANGE_TRIP_SURVEY.formId}
          title='2027 하반기 교류 기행 의견 조사'
          initialHeight={INITIAL_HEIGHT}
        />
      </div>
    </section>
  )
}
