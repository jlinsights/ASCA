import { Card, CardContent } from '@/components/ui/card'
import { Lock, Eye, User, FileText, Database } from 'lucide-react'

/** 제1조~제9조: 목적, 원칙, 수집·이용 목적과 항목, 보유기간, 제3자 제공, 위탁 */
export function PrivacyArticlesCollection() {
  return (
    <>
      {/* 목적 */}
      <Card>
        <CardContent className='p-6 md:p-8'>
          <div className='flex items-center gap-3 mb-4'>
            <FileText className='h-5 w-5 text-info dark:text-navy-300' />
            <h2 className='text-xl md:text-2xl font-bold'>제1조 목적</h2>
          </div>
          <p className='text-sm md:text-base text-muted-foreground'>
            사단법인 동양서예협회(이하 '회사'라고 함)는 회사가 제공하고자 하는 서비스(이하 '회사
            서비스')를 이용하는 개인(이하 '이용자' 또는 '개인')의 정보(이하 '개인정보')를 보호하기
            위해, 개인정보보호법, 정보통신망 이용촉진 및 정보보호 등에 관한 법률(이하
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
            개인정보 관련 법령 및 본 방침에 따라 회사는 이용자의 개인정보를 수집할 수 있으며 수집된
            개인정보는 개인의 동의가 있는 경우에 한해 제3자에게 제공될 수 있습니다. 단, 법령의 규정
            등에 의해 적법하게 강제되는 경우 회사는 수집한 이용자의 개인정보를 사전에 개인의 동의
            없이 제3자에게 제공할 수도 있습니다.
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
              ① 회사는 이용자가 언제든지 쉽게 본 방침을 확인할 수 있도록 회사 홈페이지 첫 화면 또는
              첫 화면과의 연결화면을 통해 본 방침을 공개하고 있습니다.
            </p>
            <p>
              ② 회사는 제1항에 따라 본 방침을 공개하는 경우 글자 크기, 색상 등을 활용하여 이용자가
              본 방침을 쉽게 확인할 수 있도록 합니다.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 개인정보의 수집 및 처리 목적 */}
      <Card>
        <CardContent className='p-6 md:p-8'>
          <div className='flex items-center gap-3 mb-4'>
            <Database className='h-5 w-5 text-gold-700 dark:text-gold-400' />
            <h2 className='text-xl md:text-2xl font-bold'>제5조 개인정보의 수집 및 처리 목적</h2>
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
              <p>4. 문의 답변 (문의서로 받은 문의에 답하기 위한 이름·이메일·전화번호·문의 내용)</p>
              <p>
                5. 공모전 출품과 작가·위원 신청의 접수 (출품원서, 추천·초대작가 신청, 위원 위촉
                지원의 접수·심사·결과 안내 및 출품인 연락)
              </p>
              <p>6. 의견 조사 (2027 하반기 교류 기행의 기획과 참가 안내)</p>
              <p>7. 서예강좌 입회 접수와 안내 (온라인 입회원서)</p>
              <p>
                8. 2027 캘린더 증정 행사 운영 (참여 확인과 입금 대조, 증정품 발송, 행사 안내 및
                동의한 분의 도록 명단 게재)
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
                  <strong>회원가입시:</strong> 필수항목 - 아이디, 비밀번호, 이름, 생년월일, 성별,
                  전화번호, 휴대전화번호, 이메일, 주소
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
                ③ 공모전 출품원서는 우편·방문으로 내는 종이 원서와 홈페이지의 온라인 원서 모두 아래
                항목을 받습니다.
              </h3>
              <div className='bg-muted p-4 rounded-lg'>
                <p>
                  이름, 한자 성명, 아호, 생년월일, 전화번호, 이메일, 거주 국가, 주소, 주요 경력,
                  출품 작품 정보(부문·작품명·서체·크기 등)
                </p>
              </div>
            </div>
            <div>
              <h3 className='font-semibold text-foreground mb-2'>
                ④ 2027 하반기 교류 기행 의견 조사에서는 아래 항목을 받습니다.
              </h3>
              <div className='bg-muted p-4 rounded-lg'>
                <p>필수항목 - 이름, 휴대전화번호, 협회와의 관계 / 선택항목 - 이메일</p>
              </div>
            </div>
            <div>
              <h3 className='font-semibold text-foreground mb-2'>
                ⑤ 서예강좌 온라인 입회원서에서는 아래 항목을 받습니다.
              </h3>
              <div className='bg-muted p-4 rounded-lg'>
                <p>
                  필수항목 - 이름, 이메일, 휴대전화번호, 주소 / 선택항목 - 한자 이름, 아호 또는 영문
                  이름, 생년월일, 사진
                </p>
              </div>
            </div>
            <div>
              <h3 className='font-semibold text-foreground mb-2'>
                ⑥ 2027 캘린더 증정 행사 신청서(2026년 12월 15일 접수 마감)에서는 아래 항목을
                받았습니다.
              </h3>
              <div className='bg-muted p-4 rounded-lg'>
                <p>
                  필수항목 - 이름, 휴대전화번호, 회원 구분, 참여 경로와 세부 내용, 입금 정보(납부
                  방법·입금일·입금자명·입금액), 배송지(택배 수령 시) / 선택항목 - 아호, 이메일,
                  동반자·수령인의 이름과 연락처(해당하는 경우)
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 개인정보의 처리 및 보유기간 */}
      <Card>
        <CardContent className='p-6 md:p-8'>
          <h2 className='text-xl md:text-2xl font-bold mb-4'>제7조 개인정보의 처리 및 보유기간</h2>
          <div className='space-y-4 text-sm md:text-base text-muted-foreground'>
            <p>
              ① 회사는 법령에 따른 개인정보 보유, 이용 기간 또는 정보주체로부터 개인정보를 수집시에
              동의 받은 개인정보 보유, 이용 기간 내에서 개인정보를 처리, 보유합니다.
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
                지나면 홈페이지에 남은 신청 기록과 첨부 파일은 자동으로 삭제하고, 사무국 메일함의
                신청 메일은 사무국이 삭제하며, 본인이 삭제를 요청하면 지체 없이 파기)
              </p>
              <p>
                <strong>공모전 출품원서(우편·방문·온라인 공통):</strong> 해당 공모전 종료일로부터
                3년 (종이 원서는 사무국이 보관하고, 온라인 원서는 홈페이지에 저장하지 않고 사무국
                메일함에만 보관합니다. 기간이 지나거나 본인이 삭제를 요청하면 사무국이 지체 없이
                파기)
              </p>
              <p>
                <strong>2027 하반기 교류 기행 의견 조사:</strong> 기행 종료 후 1년 또는 동의 철회
                시까지
              </p>
              <p>
                <strong>서예강좌 온라인 입회원서:</strong> 수집일로부터 5년
              </p>
              <p>
                <strong>2027 캘린더 증정 행사 신청서:</strong> 2027년 3월 31일까지 (연회비·후원금·
                출품료 납부 기록은 관계 법령과 협회 회계 규정에 따른 기간 동안 별도 보관)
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
              <li>위탁하는 항목: 회원 가입 시 수집한 이름·이메일 및 회사가 관리하는 회원 정보</li>
            </ul>
            <ul className='list-disc list-inside space-y-1'>
              <li>수탁자(신청서 메일 발송): Brevo SAS(프랑스, brevo.com)</li>
              <li>
                위탁업무: 홈페이지에서 온라인으로 낸 추천·초대작가 신청, 위원 위촉 지원 및 공모전
                출품원서 내용을 사무국 이메일로 전달하는 메일 발송 (우편·방문으로 낸 종이 원서는
                위탁하지 않음)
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
                위탁업무: 회원 계정·로그인 인증과 회원 정보, 추천·초대작가 신청 기록 및 신청서 첨부
                파일의 보관 (데이터는 대한민국 서울 리전에 저장)
              </li>
              <li>
                위탁하는 항목: 회원 가입 정보(이름·이메일·암호화된 비밀번호 등), 회원이 입력한 정보,
                신청 기록과 첨부 파일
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
                위탁업무: 회원 가입·로그인·비밀번호 찾기·확인 메일 재발송 화면에서 사람의 요청인지
                확인(자동 가입 방지)
              </li>
              <li>
                위탁하는 항목: 해당 화면에 접속한 기기의 IP 주소와 브라우저 정보(User-Agent 등 접속
                환경 정보)
              </li>
            </ul>
            <ul className='list-disc list-inside space-y-1'>
              <li>수탁자(온라인 양식): Tally BV(벨기에, tally.so)</li>
              <li>
                위탁업무: 2027 하반기 교류 기행 의견 조사, 서예강좌 온라인 입회원서, 2027 캘린더
                증정 행사 신청서의 접수와 보관
              </li>
              <li>위탁하는 항목: 각 양식에 적은 제6조 제4항부터 제6항까지의 항목과 응답 내용</li>
            </ul>
            <p>
              ② 위 위탁에 따라 개인정보가 다음과 같이 국외로 이전됩니다(개인정보보호법 제28조의8).
              이전은 해당 서비스를 이용할 때마다 암호화된 통신(HTTPS·TLS)으로 이루어지며, 이전되는
              항목은 제1항의 해당 위탁 항목입니다.
            </p>
            <ul className='list-disc list-inside space-y-1'>
              <li>
                이전받는 자(신청서 메일): Brevo SAS (17 rue Salneuve, 75017 Paris, France, 개인정보
                보호책임자 dpo@brevo.com)
              </li>
              <li>이전되는 국가: 프랑스 / 이용 목적: 신청 내용의 사무국 이메일 발송</li>
              <li>보유·이용 기간: 발송 완료 시까지, 발송 기록은 수탁자의 보관 기준에 따름</li>
            </ul>
            <ul className='list-disc list-inside space-y-1'>
              <li>
                이전받는 자(인증 메일): Plus Five Five, Inc.(Resend) (2261 Market Street #5039, San
                Francisco, CA 94114, USA, privacy@resend.com)
              </li>
              <li>이전되는 국가: 미국 / 이용 목적: 회원 인증 메일 발송</li>
              <li>보유·이용 기간: 발송 완료 시까지, 발송 기록은 수탁자의 보관 기준에 따름</li>
            </ul>
            <ul className='list-disc list-inside space-y-1'>
              <li>
                이전받는 자(회원 DB): Supabase Pte. Ltd. (65 Chulia Street #38-02/03, OCBC Centre,
                Singapore 049513, privacy@supabase.io)
              </li>
              <li>
                이전되는 국가: 싱가포르(운영사 소재지, 데이터 저장 위치는 대한민국 서울) / 이용
                목적: 회원 계정과 신청 기록의 보관
              </li>
              <li>보유·이용 기간: 회원 탈퇴 시 또는 제7조의 보유기간까지</li>
            </ul>
            <ul className='list-disc list-inside space-y-1'>
              <li>
                이전받는 자(홈페이지 서버): Vercel Inc. (440 N Barranca Ave #4133, Covina, CA 91723,
                USA, privacy@vercel.com)
              </li>
              <li>이전되는 국가: 미국 / 이용 목적: 홈페이지 운영과 요청 처리</li>
              <li>보유·이용 기간: 요청 처리 완료 시까지, 접속 기록은 수탁자의 보관 기준에 따름</li>
            </ul>
            <ul className='list-disc list-inside space-y-1'>
              <li>
                이전받는 자(자동 가입 방지): Cloudflare, Inc. (101 Townsend St, San Francisco, CA
                94107, USA, 개인정보 보호책임자 dpo@cloudflare.com)
              </li>
              <li>이전되는 국가: 미국 / 이용 목적: 회원 가입·로그인 화면의 자동 가입 방지 확인</li>
              <li>보유·이용 기간: 확인 완료 시까지, 이후 처리는 수탁자의 보관 기준에 따름</li>
            </ul>
            <ul className='list-disc list-inside space-y-1'>
              <li>
                이전받는 자(온라인 양식): Tally BV (Sint-Pietersnieuwstraat 11, 9000 Gent, Belgium,
                hello@tally.so)
              </li>
              <li>
                이전되는 국가: 벨기에(운영사 소재지, 데이터 저장 위치는 유럽연합) / 이용 목적:
                온라인 양식의 접수와 보관
              </li>
              <li>
                보유·이용 기간: 제7조의 보유기간까지, 삭제한 응답은 수탁자의 백업에서 90일 안에 삭제
              </li>
            </ul>
            <p>
              거부 방법: 국외 이전을 원하지 않으면 온라인 신청서 대신 양식을 내려받아 우편·방문 또는
              사무국 이메일(info@orientalcalligraphy.org)로 낼 수 있습니다. 의견 조사는 응답하지
              않아도 불이익이 없으며, 의견은 같은 이메일로도 보낼 수 있습니다. 서예강좌 입회는
              사무국 이메일로 문의할 수 있습니다. 회원 계정·인증 메일·홈페이지 서버·자동 가입 방지
              확인은 회원 서비스에 필요하므로, 거부하면 홈페이지 회원 서비스를 이용할 수 없습니다.
            </p>
            <p>
              ③ 회사는 위탁계약 체결 시 개인정보보호법 제26조에 따라 위탁업무 수행 목적 외 개인정보
              처리 금지, 기술적·관리적 보호조치, 재위탁 제한, 수탁자에 대한 관리·감독, 손해배상 등
              책임에 관한 사항을 계약서 등 문서에 명시하고, 수탁자가 개인정보를 안전하게
              처리하는지를 감독합니다.
            </p>
            <p>
              ④ 위탁업무의 내용이나 수탁자가 변경될 경우에는 지체 없이 본 개인정보처리방침을 통하여
              공개합니다.
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
