import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Shield, User, AlertTriangle, Settings } from 'lucide-react'
import { PHONE } from '@/lib/content/contact-info'
import { AnalyticsOptOut } from '@/components/third-party/analytics-opt-out'

/** 제10조 이후: 정보주체 권리, 파기, 안전성 확보, 쿠키, 보호 책임자, 구제방법, 부칙, 연락처 */
export function PrivacyArticlesRights() {
  return (
    <>
      {/* 정보주체의 권리·의무 및 행사방법 */}
      <Card>
        <CardContent className='p-6 md:p-8'>
          <div className='flex items-center gap-3 mb-4'>
            <User className='h-5 w-5 text-success dark:text-foreground' />
            <h2 className='text-xl md:text-2xl font-bold'>
              제10조 정보주체의 권리·의무 및 행사방법
            </h2>
          </div>
          <div className='space-y-4 text-sm md:text-base text-muted-foreground'>
            <p>
              ① 정보주체는 회사에 대해 언제든지 다음 각 호의 개인정보 보호 관련 권리를 행사할 수
              있습니다.
            </p>
            <div className='bg-success/5 p-4 rounded-lg space-y-2 border border-success/30'>
              <p>1. 개인정보 처리현황 통지요구</p>
              <p>2. 개인정보 열람요구</p>
              <p>3. 오류 등이 있을 경우 정정·삭제요구</p>
              <p>4. 처리정지요구</p>
            </div>
            <p>
              ② 제1항에 따른 권리 행사는 회사에 대해 개인정보보호법 시행규칙 별지 제8호 서식에 따라
              서면, 전자우편, 모사전송(FAX) 등을 통하여 하실 수 있으며 회사는 이에 대해 지체없이
              조치하겠습니다.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 개인정보의 파기절차 및 파기방법 */}
      <Card>
        <CardContent className='p-6 md:p-8'>
          <h2 className='text-xl md:text-2xl font-bold mb-4'>
            제11조 개인정보의 파기절차 및 파기방법
          </h2>
          <div className='space-y-4 text-sm md:text-base text-muted-foreground'>
            <p>
              ① 회사는 개인정보 보유기간의 경과, 처리목적 달성 등 개인정보가 불필요하게 되었을
              때에는 지체없이 해당 개인정보를 파기합니다.
            </p>
            <div className='space-y-3'>
              <div className='bg-muted p-4 rounded-lg'>
                <h3 className='font-semibold text-foreground mb-2'>파기절차</h3>
                <p>
                  이용자가 입력한 정보는 목적 달성 후 별도의 DB에 옮겨져(종이의 경우 별도의 서류)
                  내부 방침 및 기타 관련 법령에 따라 일정기간 저장된 후 혹은 즉시 파기됩니다.
                </p>
              </div>
              <div className='bg-muted p-4 rounded-lg'>
                <h3 className='font-semibold text-foreground mb-2'>파기방법</h3>
                <p>전자적 파일 형태의 정보는 기록을 재생할 수 없는 기술적 방법을 사용합니다.</p>
                <p>종이에 적힌 정보(우편·방문으로 받은 출품원서 등)는 분쇄하거나 소각합니다.</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 개인정보의 안전성 확보조치 */}
      <Card>
        <CardContent className='p-6 md:p-8'>
          <div className='flex items-center gap-3 mb-4'>
            <Shield className='h-5 w-5 text-destructive' />
            <h2 className='text-xl md:text-2xl font-bold'>제12조 개인정보의 안전성 확보조치</h2>
          </div>
          <div className='space-y-4 text-sm md:text-base text-muted-foreground'>
            <p>
              회사는 개인정보보호법 제29조에 따라 다음과 같이 안전성 확보에 필요한 기술적/관리적 및
              물리적 조치를 하고 있습니다.
            </p>
            <div className='grid md:grid-cols-2 gap-4'>
              <div className='bg-seal/5 p-4 rounded-lg border border-seal/30'>
                <h3 className='font-semibold text-foreground mb-2'>기술적 조치</h3>
                <ul className='space-y-1 text-sm'>
                  <li>• 개인정보처리시스템 등의 접근권한 관리</li>
                  <li>• 접근통제시스템 설치</li>
                  <li>• 개인정보의 암호화</li>
                  <li>• 보안프로그램 설치 및 갱신</li>
                </ul>
              </div>
              <div className='bg-seal/5 p-4 rounded-lg border border-seal/30'>
                <h3 className='font-semibold text-foreground mb-2'>관리적 조치</h3>
                <ul className='space-y-1 text-sm'>
                  <li>• 개인정보 취급직원의 최소화 및 교육</li>
                  <li>• 정기적 자체 감사 실시</li>
                  <li>• 내부관리계획의 수립 및 시행</li>
                  <li>• 개인정보 취급직원에 대한 접근 권한 제한</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 쿠키에 관한 사항 */}
      <Card>
        <CardContent className='p-6 md:p-8'>
          <div className='flex items-center gap-3 mb-4'>
            <Settings className='h-5 w-5 text-warning dark:text-gold-400' />
            <h2 className='text-xl md:text-2xl font-bold'>
              제13조 개인정보 자동 수집 장치의 설치·운영 및 거부
            </h2>
          </div>
          <div className='space-y-4 text-sm md:text-base text-muted-foreground'>
            <p>
              ① 회사는 개별적인 맞춤서비스를 제공하기 위해 이용정보를 저장하고 수시로 불러오는
              '쿠키(cookie)'를 사용합니다.
            </p>
            <p>
              ② 쿠키는 웹사이트를 운영하는데 이용되는 서버(http)가 이용자의 컴퓨터 브라우저에게
              보내는 소량의 정보이며 이용자들의 PC 컴퓨터내의 하드디스크에 저장되기도 합니다.
            </p>
            <p>
              ③ 회사는 홈페이지 이용 현황 분석과 협회 행사·공모전 홍보의 효과 측정을 위하여 아래와
              같이 행태정보를 수집하는 도구를 홈페이지에 설치합니다. 행태정보는 해당 도구의 운영사가
              쿠키 등으로 직접 수집하며, 회사는 이를 이름·연락처 등 이용자를 알아볼 수 있는 정보와
              결합하지 않습니다.
            </p>
            <ul className='list-disc list-inside space-y-1'>
              <li>
                수집하는 행태정보: 방문한 페이지와 방문 시각, 유입 경로, 기기·브라우저 정보, 접속 IP
                주소, 쿠키 식별자
              </li>
              <li>수집 방법: 이용자가 홈페이지를 방문할 때 자동 수집</li>
            </ul>
            <ul className='list-disc list-inside space-y-1'>
              <li>
                행태정보 수집 도구(방문 분석): Google Analytics — Google LLC (1600 Amphitheatre
                Parkway, Mountain View, CA 94043, USA)
              </li>
              <li>
                이전되는 국가: 미국 / 이용 목적: 홈페이지 방문 통계 / 보유 기간: Google Analytics
                데이터 보관 설정에 따름(최대 14개월)
              </li>
            </ul>
            <ul className='list-disc list-inside space-y-1'>
              <li>
                행태정보 수집 도구(광고 측정): Meta 픽셀 — Meta Platforms, Inc. (1 Meta Way, Menlo
                Park, CA 94025, USA)
              </li>
              <li>
                이전되는 국가: 미국 / 이용 목적: Facebook·Instagram 홍보의 효과 측정 / 보유 기간:
                운영사의 보관 기준에 따름
              </li>
            </ul>
            <p>
              ④ 행태정보 수집을 원하지 않으면 아래 버튼으로 거부할 수 있으며, 거부해도 홈페이지
              이용에는 제한이 없습니다. 거부는 이 브라우저에 저장되고, 거부한 브라우저에서는 위 수집
              도구를 불러오지 않습니다. 브라우저의 Global Privacy Control(GPC) 설정을 켜도 수집하지
              않습니다. 이와 별도로 Google Analytics 차단 브라우저 부가
              기능(tools.google.com/dlpage/gaoptout)으로 Google Analytics 수집을 막을 수 있고, 아래
              방법으로 이미 저장된 쿠키를 지울 수 있습니다.
            </p>
            <AnalyticsOptOut />
            <div className='bg-warning/5 p-4 rounded-lg border border-warning/30'>
              <h3 className='font-semibold text-foreground mb-2'>쿠키 설정 거부 방법</h3>
              <div className='space-y-2 text-sm'>
                <p>
                  1. <strong>Edge:</strong> 웹브라우저 우측 상단의 설정 메뉴 &gt; 쿠키 및 사이트
                  권한 &gt; 쿠키 및 사이트 데이터 관리 및 삭제
                </p>
                <p>
                  2. <strong>Chrome:</strong> 웹브라우저 우측 상단의 설정 메뉴 &gt; 개인정보 및 보안
                  &gt; 쿠키 및 기타 사이트 데이터
                </p>
                <p>
                  3. <strong>Whale:</strong> 웹브라우저 우측 상단의 설정 메뉴 &gt; 개인정보 보호
                  &gt; 쿠키 및 기타 사이트 데이터
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* 개인정보 보호 책임자 */}
      <Card>
        <CardContent className='p-6 md:p-8'>
          <div className='flex items-center gap-3 mb-4'>
            <User className='h-5 w-5 text-scholar-red' />
            <h2 className='text-xl md:text-2xl font-bold'>제36조 개인정보 보호 책임자 지정</h2>
          </div>
          <div className='space-y-6 text-sm md:text-base text-muted-foreground'>
            <p>
              ① 회사는 이용자의 개인정보를 보호하고 개인정보와 관련한 불만을 처리하기 위하여 아래와
              같이 관련 부서 및 개인정보 보호 책임자를 지정하고 있습니다.
            </p>

            <div className='grid md:grid-cols-2 gap-6'>
              <div className='bg-scholar-red/5 p-4 rounded-lg border border-scholar-red/20'>
                <h3 className='font-semibold text-foreground mb-3'>개인정보 보호 책임자</h3>
                <div className='space-y-2 text-sm'>
                  <p>
                    <strong>성명:</strong> 임재홍
                  </p>
                  <p>
                    <strong>직책:</strong> 이사장
                  </p>
                  <p>
                    <strong>전화번호:</strong> ☎︎ <a href={PHONE.href}>{PHONE.display}</a>
                  </p>
                  <p>
                    <strong>이메일:</strong> ceo@orientalcalligraphy.org
                  </p>
                </div>
              </div>

              <div className='bg-muted p-4 rounded-lg'>
                <h3 className='font-semibold text-foreground mb-3'>개인정보 보호 담당자</h3>
                <div className='space-y-2 text-sm'>
                  <p>
                    <strong>담당부서:</strong> 사무국장
                  </p>
                  <p>
                    <strong>전화번호:</strong> ☎︎ <a href={PHONE.href}>{PHONE.display}</a>
                  </p>
                  <p>
                    <strong>이메일:</strong> info@orientalcalligraphy.org
                  </p>
                </div>
              </div>
            </div>

            <p>
              ② 회사는 개인정보의 보호를 위해 개인정보보호 전담부서를 운영하고 있으며,
              개인정보처리방침의 이행사항 및 담당자의 준수여부를 확인하여 문제가 발견될 경우 즉시
              해결하고 바로 잡을 수 있도록 최선을 다하고 있습니다.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 권익침해에 대한 구제방법 */}
      <Card>
        <CardContent className='p-6 md:p-8'>
          <div className='flex items-center gap-3 mb-4'>
            <AlertTriangle className='h-5 w-5 text-gold-700 dark:text-gold-400' />
            <h2 className='text-xl md:text-2xl font-bold'>제37조 권익침해에 대한 구제방법</h2>
          </div>
          <div className='space-y-4 text-sm md:text-base text-muted-foreground'>
            <p>
              ① 정보주체는 개인정보침해로 인한 구제를 받기 위하여 개인정보분쟁조정위원회,
              한국인터넷진흥원 개인정보침해신고센터 등에 분쟁해결이나 상담 등을 신청할 수 있습니다.
            </p>

            <div className='bg-highlight/5 p-4 rounded-lg border border-highlight/30'>
              <h3 className='font-semibold text-foreground mb-3'>관련 기관 연락처</h3>
              <div className='space-y-2 text-sm'>
                <p>
                  • <strong>개인정보분쟁조정위원회:</strong> (국번없이) 1833-6972 (www.kopico.go.kr)
                </p>
                <p>
                  • <strong>개인정보침해신고센터:</strong> (국번없이) 118 (privacy.kisa.or.kr)
                </p>
                <p>
                  • <strong>대검찰청:</strong> (국번없이) 1301 (www.spo.go.kr)
                </p>
                <p>
                  • <strong>경찰청:</strong> (국번없이) 182 (ecrm.cyber.go.kr)
                </p>
                <p>
                  • <strong>중앙행정심판위원회:</strong> (국번없이) 110 (www.simpan.go.kr)
                </p>
              </div>
            </div>

            <p>
              ② 회사는 정보주체의 개인정보자기결정권을 보장하고, 개인정보침해로 인한 상담 및 피해
              구제를 위해 노력하고 있으며, 신고나 상담이 필요한 경우 제1항의 담당부서로 연락해주시기
              바랍니다.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 부칙 */}
      <Card className='bg-muted'>
        <CardContent className='p-6 md:p-8'>
          <h2 className='text-xl md:text-2xl font-bold mb-4'>부칙</h2>
          <div className='space-y-2 text-sm md:text-base text-muted-foreground'>
            <p>
              <strong>제1조</strong> 본 방침은 2026.12.01.부터 시행됩니다.
            </p>
            <p>
              <strong>제2조</strong> 개정 전 개인정보처리방침은 공지사항을 통하여 확인할 수
              있습니다.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card className='bg-gradient-to-r from-info/5 to-info/10 border-info/20'>
        <CardContent className='p-6 md:p-8 text-center'>
          <h3 className='text-lg md:text-xl font-bold mb-4'>개인정보 관련 문의사항</h3>
          <p className='text-sm md:text-base text-muted-foreground mb-4'>
            개인정보처리방침에 대해 궁금한 사항이나 개인정보 관련 문의가 있으시면 언제든지 연락해
            주세요.
          </p>
          <div className='space-y-2 text-sm text-muted-foreground'>
            <p>📧 info@orientalcalligraphy.org</p>
            <p>
              ☎︎ <a href={PHONE.href}>{PHONE.display}</a>
            </p>
            <p>📍 〒02873 서울시 성북구 보문로 57-1, 6층 (보문동7가, 중앙빌딩)</p>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
