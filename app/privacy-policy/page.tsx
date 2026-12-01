'use client'

import { LayoutFooter } from '@/components/layout/layout-footer'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Shield, Lock, Eye, User, FileText, AlertTriangle, Database, Settings } from 'lucide-react'
import { PageHero, HeroFacts } from '@/components/layout/page-hero'
import { PAGE_HERO_MARKS } from '@/components/layout/page-hero-marks'
import { PHONE } from '@/lib/content/contact-info'
import { AnalyticsOptOut } from '@/components/third-party/analytics-opt-out'

export default function PrivacyPolicyPage() {
  return (
    <div className='min-h-screen bg-transparent'>
      <PageHero
        {...PAGE_HERO_MARKS.privacy}
        title='개인정보처리방침'
        lede='사단법인 동양서예협회 개인정보처리방침'
      >
        <HeroFacts facts={[{ label: '시행일', value: '2026년 12월 1일' }]} />
      </PageHero>

      {/* Privacy Policy Content */}
      <section className='container py-10 md:py-16'>
        <div className='max-w-4xl mx-auto space-y-8'>
          {/* 목적 */}
          <Card>
            <CardContent className='p-6 md:p-8'>
              <div className='flex items-center gap-3 mb-4'>
                <FileText className='h-5 w-5 text-info dark:text-navy-300' />
                <h2 className='text-xl md:text-2xl font-bold'>제1조 목적</h2>
              </div>
              <p className='text-sm md:text-base text-muted-foreground'>
                사단법인 동양서예협회(이하 '회사'라고 함)는 회사가 제공하고자 하는 서비스(이하 '회사
                서비스')를 이용하는 개인(이하 '이용자' 또는 '개인')의 정보(이하 '개인정보')를
                보호하기 위해, 개인정보보호법, 정보통신망 이용촉진 및 정보보호 등에 관한 법률(이하
                '정보통신망법') 등 관련 법령을 준수하고, 서비스 이용자의 개인정보 보호 관련한 고충을
                신속하고 원활하게 처리할 수 있도록 하기 위하여 다음과 같이 개인정보처리방침(이하 '본
                방침')을 수립합니다.
              </p>
            </CardContent>
          </Card>

          {/* 개인정보 처리의 원칙 */}
          <Card>
            <CardContent className='p-6 md:p-8'>
              <div className='flex items-center gap-3 mb-4'>
                <Lock className='h-5 w-5 text-success dark:text-foreground' />
                <h2 className='text-xl md:text-2xl font-bold'>제2조 개인정보 처리의 원칙</h2>
              </div>
              <p className='text-sm md:text-base text-muted-foreground'>
                개인정보 관련 법령 및 본 방침에 따라 회사는 이용자의 개인정보를 수집할 수 있으며
                수집된 개인정보는 개인의 동의가 있는 경우에 한해 제3자에게 제공될 수 있습니다. 단,
                법령의 규정 등에 의해 적법하게 강제되는 경우 회사는 수집한 이용자의 개인정보를
                사전에 개인의 동의 없이 제3자에게 제공할 수도 있습니다.
              </p>
            </CardContent>
          </Card>

          {/* 본 방침의 공개 */}
          <Card>
            <CardContent className='p-6 md:p-8'>
              <div className='flex items-center gap-3 mb-4'>
                <Eye className='h-5 w-5 text-warning dark:text-gold-400' />
                <h2 className='text-xl md:text-2xl font-bold'>제3조 본 방침의 공개</h2>
              </div>
              <div className='space-y-4 text-sm md:text-base text-muted-foreground'>
                <p>
                  ① 회사는 이용자가 언제든지 쉽게 본 방침을 확인할 수 있도록 회사 홈페이지 첫 화면
                  또는 첫 화면과의 연결화면을 통해 본 방침을 공개하고 있습니다.
                </p>
                <p>
                  ② 회사는 제1항에 따라 본 방침을 공개하는 경우 글자 크기, 색상 등을 활용하여
                  이용자가 본 방침을 쉽게 확인할 수 있도록 합니다.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* 개인정보의 수집 및 처리 목적 */}
          <Card>
            <CardContent className='p-6 md:p-8'>
              <div className='flex items-center gap-3 mb-4'>
                <Database className='h-5 w-5 text-gold-700 dark:text-gold-400' />
                <h2 className='text-xl md:text-2xl font-bold'>
                  제5조 개인정보의 수집 및 처리 목적
                </h2>
              </div>
              <div className='space-y-4 text-sm md:text-base text-muted-foreground'>
                <p>
                  회사는 다음의 목적을 위하여 개인정보를 처리합니다. 처리하고 있는 개인정보는 다음의
                  목적 이외의 용도로는 이용되지 않으며, 이용 목적이 변경되는 경우에는 개인정보보호법
                  제18조에 따라 별도의 동의를 받는 등 필요한 조치를 이행할 예정입니다.
                </p>
                <div className='bg-highlight/5 p-4 rounded-lg space-y-2 border border-highlight/30'>
                  <p>1. 홈페이지 회원 가입 및 관리</p>
                  <p>2. 재화 또는 서비스 제공</p>
                  <p>3. 마케팅 및 광고에의 활용</p>
                  <p>
                    4. 문의 답변 (문의서로 받은 문의에 답하기 위한 이름·이메일·전화번호·문의 내용)
                  </p>
                  <p>
                    5. 공모전 출품과 작가·위원 신청의 접수 (출품원서, 추천·초대작가 신청, 위원 위촉
                    지원의 접수·심사·결과 안내 및 출품인 연락)
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 수집하는 개인정보 항목 */}
          <Card>
            <CardContent className='p-6 md:p-8'>
              <h2 className='text-xl md:text-2xl font-bold mb-4'>제6조 수집하는 개인정보 항목</h2>
              <div className='space-y-6 text-sm md:text-base text-muted-foreground'>
                <div>
                  <h3 className='font-semibold text-foreground mb-2'>
                    ① 회사는 회원가입, 상담, 서비스 신청 등을 위해 아래와 같은 개인정보를 수집하고
                    있습니다.
                  </h3>
                  <div className='bg-muted p-4 rounded-lg space-y-2'>
                    <p>
                      <strong>회원가입시:</strong> 필수항목 - 아이디, 비밀번호, 이름, 생년월일,
                      성별, 전화번호, 휴대전화번호, 이메일, 주소
                    </p>
                    <p>
                      <strong>선택항목:</strong> 직업, 취미, 기타 등
                    </p>
                  </div>
                </div>
                <div>
                  <h3 className='font-semibold text-foreground mb-2'>
                    ② 서비스 이용과정이나 사업처리 과정에서 아래와 같은 정보들이 생성되어 수집될 수
                    있습니다.
                  </h3>
                  <div className='bg-muted p-4 rounded-lg'>
                    <p>
                      서비스 이용기록, 접속 로그, 쿠키, 접속 IP 정보, 결제기록, 브라우저
                      정보(가입·로그인 시 자동 가입 방지 확인)
                    </p>
                  </div>
                </div>
                <div>
                  <h3 className='font-semibold text-foreground mb-2'>
                    ③ 공모전 출품원서는 우편·방문으로 내는 종이 원서와 홈페이지의 온라인 원서 모두
                    아래 항목을 받습니다.
                  </h3>
                  <div className='bg-muted p-4 rounded-lg'>
                    <p>
                      이름, 한자 성명, 아호, 생년월일, 전화번호, 이메일, 거주 국가, 주소, 주요 경력,
                      출품 작품 정보(부문·작품명·서체·크기 등)
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 개인정보의 처리 및 보유기간 */}
          <Card>
            <CardContent className='p-6 md:p-8'>
              <h2 className='text-xl md:text-2xl font-bold mb-4'>
                제7조 개인정보의 처리 및 보유기간
              </h2>
              <div className='space-y-4 text-sm md:text-base text-muted-foreground'>
                <p>
                  ① 회사는 법령에 따른 개인정보 보유, 이용 기간 또는 정보주체로부터 개인정보를
                  수집시에 동의 받은 개인정보 보유, 이용 기간 내에서 개인정보를 처리, 보유합니다.
                </p>
                <p>② 각각의 개인정보 처리 및 보유 기간은 다음과 같습니다.</p>
                <div className='bg-muted p-4 rounded-lg space-y-2'>
                  <p>
                    <strong>홈페이지 회원가입 및 관리:</strong> 사업자/단체 홈페이지 탈퇴시까지
                  </p>
                  <p>
                    <strong>재화 또는 서비스 제공:</strong> 재화·서비스 공급완료 및 요금결제·정산
                    완료시까지
                  </p>
                  <p>
                    <strong>문의 답변:</strong> 문의 처리 완료 후 1년 (기간이 지나거나 본인이 삭제를
                    요청하면 지체 없이 파기)
                  </p>
                  <p>
                    <strong>추천·초대작가 신청 및 위원 위촉 지원:</strong> 접수일로부터 1년 (기간이
                    지나면 홈페이지에 남은 신청 기록과 첨부 파일은 자동으로 삭제하고, 사무국
                    메일함의 신청 메일은 사무국이 삭제하며, 본인이 삭제를 요청하면 지체 없이 파기)
                  </p>
                  <p>
                    <strong>공모전 출품원서(우편·방문·온라인 공통):</strong> 해당 공모전
                    종료일로부터 3년 (종이 원서는 사무국이 보관하고, 온라인 원서는 홈페이지에
                    저장하지 않고 사무국 메일함에만 보관합니다. 기간이 지나거나 본인이 삭제를
                    요청하면 사무국이 지체 없이 파기)
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 개인정보의 제3자 제공 */}
          <Card>
            <CardContent className='p-6 md:p-8'>
              <h2 className='text-xl md:text-2xl font-bold mb-4'>제8조 개인정보의 제3자 제공</h2>
              <p className='text-sm md:text-base text-muted-foreground'>
                ① 회사는 정보주체의 개인정보를 제1조(개인정보의 처리 목적)에서 명시한 범위 내에서만
                처리하며, 정보주체의 동의, 법률의 특별한 규정 등 개인정보보호법 제17조 및 제18조에
                해당하는 경우에만 개인정보를 제3자에게 제공합니다.
              </p>
            </CardContent>
          </Card>

          {/* 개인정보 처리업무의 위탁 */}
          <Card>
            <CardContent className='p-6 md:p-8'>
              <h2 className='text-xl md:text-2xl font-bold mb-4'>제9조 개인정보 처리업무의 위탁</h2>
              <div className='space-y-3 text-sm md:text-base text-muted-foreground'>
                <p>
                  ① 회사는 원활한 회원 관리와 신청 접수, 홈페이지 운영을 위하여 다음과 같이 개인정보
                  처리업무를 위탁하고 있습니다.
                </p>
                <ul className='list-disc list-inside space-y-1'>
                  <li>수탁자: 도너스(Donus, cloud.donus.org)</li>
                  <li>위탁업무: 회원 명부 관리 및 회비 납부 관리</li>
                  <li>
                    위탁하는 항목: 회원 가입 시 수집한 이름·이메일 및 회사가 관리하는 회원 정보
                  </li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>수탁자(신청서 메일 발송): Brevo SAS(프랑스, brevo.com)</li>
                  <li>
                    위탁업무: 홈페이지에서 온라인으로 낸 추천·초대작가 신청, 위원 위촉 지원 및
                    공모전 출품원서 내용을 사무국 이메일로 전달하는 메일 발송 (우편·방문으로 낸 종이
                    원서는 위탁하지 않음)
                  </li>
                  <li>
                    위탁하는 항목: 신청서에 적은 이름·연락처·생년월일·주소·경력 등 신청 내용(공모전
                    출품원서는 한자 성명·아호·거주 국가와 출품 작품 정보 포함)과 첨부 파일 내려받기
                    링크(첨부가 있는 신청서만)
                  </li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>수탁자(인증 메일 발송): Resend(Plus Five Five, Inc., 미국, resend.com)</li>
                  <li>위탁업무: 회원 가입 확인·비밀번호 재설정 등 인증 메일 발송</li>
                  <li>위탁하는 항목: 인증 메일을 받는 회원의 이메일 주소</li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>수탁자(회원 DB): Supabase Pte. Ltd.(싱가포르, supabase.com)</li>
                  <li>
                    위탁업무: 회원 계정·로그인 인증과 회원 정보, 추천·초대작가 신청 기록 및 신청서
                    첨부 파일의 보관 (데이터는 대한민국 서울 리전에 저장)
                  </li>
                  <li>
                    위탁하는 항목: 회원 가입 정보(이름·이메일·암호화된 비밀번호 등), 회원이 입력한
                    정보, 신청 기록과 첨부 파일
                  </li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>수탁자(홈페이지 서버): Vercel Inc.(미국, vercel.com)</li>
                  <li>위탁업무: 홈페이지 운영과 요청 처리(서버 호스팅)</li>
                  <li>
                    위탁하는 항목: 홈페이지로 주고받는 정보(회원 가입·로그인·신청서 내용 등)와 접속
                    기록(IP 주소·접속 로그)
                  </li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>수탁자(자동 가입 방지): Cloudflare, Inc.(미국, cloudflare.com)</li>
                  <li>
                    위탁업무: 회원 가입·로그인·비밀번호 찾기·확인 메일 재발송 화면에서 사람의
                    요청인지 확인(자동 가입 방지)
                  </li>
                  <li>
                    위탁하는 항목: 해당 화면에 접속한 기기의 IP 주소와 브라우저 정보(User-Agent 등
                    접속 환경 정보)
                  </li>
                </ul>
                <p>
                  ② 위 위탁에 따라 개인정보가 다음과 같이 국외로 이전됩니다(개인정보보호법
                  제28조의8). 이전은 해당 서비스를 이용할 때마다 암호화된 통신(HTTPS·TLS)으로
                  이루어지며, 이전되는 항목은 제1항의 해당 위탁 항목입니다.
                </p>
                <ul className='list-disc list-inside space-y-1'>
                  <li>
                    이전받는 자(신청서 메일): Brevo SAS (17 rue Salneuve, 75017 Paris, France,
                    개인정보 보호책임자 dpo@brevo.com)
                  </li>
                  <li>이전되는 국가: 프랑스 / 이용 목적: 신청 내용의 사무국 이메일 발송</li>
                  <li>보유·이용 기간: 발송 완료 시까지, 발송 기록은 수탁자의 보관 기준에 따름</li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>
                    이전받는 자(인증 메일): Plus Five Five, Inc.(Resend) (2261 Market Street #5039,
                    San Francisco, CA 94114, USA, privacy@resend.com)
                  </li>
                  <li>이전되는 국가: 미국 / 이용 목적: 회원 인증 메일 발송</li>
                  <li>보유·이용 기간: 발송 완료 시까지, 발송 기록은 수탁자의 보관 기준에 따름</li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>
                    이전받는 자(회원 DB): Supabase Pte. Ltd. (65 Chulia Street #38-02/03, OCBC
                    Centre, Singapore 049513, privacy@supabase.io)
                  </li>
                  <li>
                    이전되는 국가: 싱가포르(운영사 소재지, 데이터 저장 위치는 대한민국 서울) / 이용
                    목적: 회원 계정과 신청 기록의 보관
                  </li>
                  <li>보유·이용 기간: 회원 탈퇴 시 또는 제7조의 보유기간까지</li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>
                    이전받는 자(홈페이지 서버): Vercel Inc. (440 N Barranca Ave #4133, Covina, CA
                    91723, USA, privacy@vercel.com)
                  </li>
                  <li>이전되는 국가: 미국 / 이용 목적: 홈페이지 운영과 요청 처리</li>
                  <li>
                    보유·이용 기간: 요청 처리 완료 시까지, 접속 기록은 수탁자의 보관 기준에 따름
                  </li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>
                    이전받는 자(자동 가입 방지): Cloudflare, Inc. (101 Townsend St, San Francisco,
                    CA 94107, USA, 개인정보 보호책임자 dpo@cloudflare.com)
                  </li>
                  <li>
                    이전되는 국가: 미국 / 이용 목적: 회원 가입·로그인 화면의 자동 가입 방지 확인
                  </li>
                  <li>보유·이용 기간: 확인 완료 시까지, 이후 처리는 수탁자의 보관 기준에 따름</li>
                </ul>
                <p>
                  거부 방법: 국외 이전을 원하지 않으면 온라인 신청서 대신 양식을 내려받아 우편·방문
                  또는 사무국 이메일(info@orientalcalligraphy.org)로 낼 수 있습니다. 회원 계정·인증
                  메일·홈페이지 서버·자동 가입 방지 확인은 회원 서비스에 필요하므로, 거부하면
                  홈페이지 회원 서비스를 이용할 수 없습니다.
                </p>
                <p>
                  ③ 회사는 위탁계약 체결 시 개인정보보호법 제26조에 따라 위탁업무 수행 목적 외
                  개인정보 처리 금지, 기술적·관리적 보호조치, 재위탁 제한, 수탁자에 대한 관리·감독,
                  손해배상 등 책임에 관한 사항을 계약서 등 문서에 명시하고, 수탁자가 개인정보를
                  안전하게 처리하는지를 감독합니다.
                </p>
                <p>
                  ④ 위탁업무의 내용이나 수탁자가 변경될 경우에는 지체 없이 본 개인정보처리방침을
                  통하여 공개합니다.
                </p>
              </div>
            </CardContent>
          </Card>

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
                  ② 제1항에 따른 권리 행사는 회사에 대해 개인정보보호법 시행규칙 별지 제8호 서식에
                  따라 서면, 전자우편, 모사전송(FAX) 등을 통하여 하실 수 있으며 회사는 이에 대해
                  지체없이 조치하겠습니다.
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
                      이용자가 입력한 정보는 목적 달성 후 별도의 DB에 옮겨져(종이의 경우 별도의
                      서류) 내부 방침 및 기타 관련 법령에 따라 일정기간 저장된 후 혹은 즉시
                      파기됩니다.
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
                  회사는 개인정보보호법 제29조에 따라 다음과 같이 안전성 확보에 필요한 기술적/관리적
                  및 물리적 조치를 하고 있습니다.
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
                  ③ 회사는 홈페이지 이용 현황 분석과 협회 행사·공모전 홍보의 효과 측정을 위하여
                  아래와 같이 행태정보를 수집하는 도구를 홈페이지에 설치합니다. 행태정보는 해당
                  도구의 운영사가 쿠키 등으로 직접 수집하며, 회사는 이를 이름·연락처 등 이용자를
                  알아볼 수 있는 정보와 결합하지 않습니다.
                </p>
                <ul className='list-disc list-inside space-y-1'>
                  <li>
                    수집하는 행태정보: 방문한 페이지와 방문 시각, 유입 경로, 기기·브라우저 정보,
                    접속 IP 주소, 쿠키 식별자
                  </li>
                  <li>수집 방법: 이용자가 홈페이지를 방문할 때 자동 수집</li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>
                    행태정보 수집 도구(방문 분석): Google Analytics — Google LLC (1600 Amphitheatre
                    Parkway, Mountain View, CA 94043, USA)
                  </li>
                  <li>
                    이전되는 국가: 미국 / 이용 목적: 홈페이지 방문 통계 / 보유 기간: Google
                    Analytics 데이터 보관 설정에 따름(최대 14개월)
                  </li>
                </ul>
                <ul className='list-disc list-inside space-y-1'>
                  <li>
                    행태정보 수집 도구(광고 측정): Meta 픽셀 — Meta Platforms, Inc. (1 Meta Way,
                    Menlo Park, CA 94025, USA)
                  </li>
                  <li>
                    이전되는 국가: 미국 / 이용 목적: Facebook·Instagram 홍보의 효과 측정 / 보유
                    기간: 운영사의 보관 기준에 따름
                  </li>
                </ul>
                <p>
                  ④ 행태정보 수집을 원하지 않으면 아래 버튼으로 거부할 수 있으며, 거부해도 홈페이지
                  이용에는 제한이 없습니다. 거부는 이 브라우저에 저장되고, 거부한 브라우저에서는 위
                  수집 도구를 불러오지 않습니다. 브라우저의 Global Privacy Control(GPC) 설정을 켜도
                  수집하지 않습니다. 이와 별도로 Google Analytics 차단 브라우저 부가
                  기능(tools.google.com/dlpage/gaoptout)으로 Google Analytics 수집을 막을 수 있고,
                  아래 방법으로 이미 저장된 쿠키를 지울 수 있습니다.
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
                      2. <strong>Chrome:</strong> 웹브라우저 우측 상단의 설정 메뉴 &gt; 개인정보 및
                      보안 &gt; 쿠키 및 기타 사이트 데이터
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
                  ① 회사는 이용자의 개인정보를 보호하고 개인정보와 관련한 불만을 처리하기 위하여
                  아래와 같이 관련 부서 및 개인정보 보호 책임자를 지정하고 있습니다.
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
                  개인정보처리방침의 이행사항 및 담당자의 준수여부를 확인하여 문제가 발견될 경우
                  즉시 해결하고 바로 잡을 수 있도록 최선을 다하고 있습니다.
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
                  한국인터넷진흥원 개인정보침해신고센터 등에 분쟁해결이나 상담 등을 신청할 수
                  있습니다.
                </p>

                <div className='bg-highlight/5 p-4 rounded-lg border border-highlight/30'>
                  <h3 className='font-semibold text-foreground mb-3'>관련 기관 연락처</h3>
                  <div className='space-y-2 text-sm'>
                    <p>
                      • <strong>개인정보분쟁조정위원회:</strong> (국번없이) 1833-6972
                      (www.kopico.go.kr)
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
                  ② 회사는 정보주체의 개인정보자기결정권을 보장하고, 개인정보침해로 인한 상담 및
                  피해 구제를 위해 노력하고 있으며, 신고나 상담이 필요한 경우 제1항의 담당부서로
                  연락해주시기 바랍니다.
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
                개인정보처리방침에 대해 궁금한 사항이나 개인정보 관련 문의가 있으시면 언제든지
                연락해 주세요.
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
        </div>
      </section>

      <LayoutFooter />
    </div>
  )
}
