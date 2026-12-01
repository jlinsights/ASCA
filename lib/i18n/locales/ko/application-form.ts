// application-form 공통 번역 (ko) — 온라인 신청서(추천·초대작가 신청, 위원 위촉 지원)의 단계·버튼·오류·첨부 문구. 네 언어를 모으는 곳은 lib/i18n/translations/application-form.ts 다.

const applicationForm: Record<string, string> = {
  'af.required': '필수',
  'af.optional': '선택',
  'af.multiple': '여러 개 고를 수 있음',
  'af.err.required': '이 항목을 입력하거나 골라 주세요.',
  'af.err.email': '이메일 주소 형식을 확인해 주세요. 예: name@example.com',
  'af.err.phone': '전화번호를 숫자로 적어 주세요. 해외 번호는 +81 처럼 국가 번호부터 적습니다.',
  'af.err.date': '날짜를 다시 확인해 주세요.',
  'af.err.consent': '동의해야 보낼 수 있습니다.',
  'af.err.file': 'PDF 파일을 올려 주세요.',
  'af.err.invalid': '고른 값을 다시 확인해 주세요.',
  'af.err.perRole': '고른 위원마다 해당하는 자격을 하나 이상 골라 주세요.',
  'af.err.bot': '이 칸은 비워 두세요.',
  'af.file.choose': 'PDF 파일 고르기 또는 여기로 끌어다 놓기',
  'af.file.limit': 'PDF 1개 · 10MB 이하',
  'af.file.uploading': '파일을 올리는 중…',
  'af.file.done': '올림 완료',
  'af.file.remove': '파일 빼기',
  'af.file.errType': 'PDF 파일만 올릴 수 있습니다.',
  'af.file.errSize': '10MB 이하 파일만 올릴 수 있습니다. 크기를 줄여 다시 올려 주세요.',
  'af.file.errRate': '잠시 뒤 다시 올려 주세요. 짧은 시간에 너무 많이 올렸습니다.',
  'af.file.errUnavailable':
    '파일을 올리지 못했습니다. 잠시 뒤 다시 시도하거나 사무국으로 메일을 보내 주세요.',
  'af.stepCount': '{n} / {total} 단계',
  'af.back': '이전',
  'af.next': '다음',
  'af.submit': '보내기',
  'af.sending': '보내는 중…',
  'af.reviewLede':
    '보내기 전에 적은 내용을 확인해 주세요. 고칠 곳이 있으면 그 단계로 돌아갈 수 있습니다.',
  'af.edit': '고치기',
  'af.empty': '적지 않음',
  'af.privacyLink': '개인정보처리방침',
  'af.sentTitle': '접수되었습니다',
  'af.sentBody':
    '사무국이 내용을 확인한 뒤 적어 주신 이메일로 연락드립니다. 이 화면은 닫아도 됩니다.',
  'af.receipt': '접수 번호',
  'af.failedTitle': '보내지 못했습니다',
  'af.failedBody':
    '적은 내용은 그대로 남아 있습니다. 잠시 뒤 다시 보내 주시고, 계속 안 되면 아래 연락처로 알려 주세요.',
  'af.failedRate':
    '짧은 시간에 여러 번 보냈습니다. 한 시간쯤 뒤에 다시 보내 주세요. 급하면 아래 연락처로 알려 주세요.',
  'af.failedNetwork': '인터넷 연결을 확인한 뒤 다시 보내 주세요. 적은 내용은 그대로 남아 있습니다.',
  'af.failedUncertain':
    '신청이 사무국에 이미 전달됐을 수 있습니다. 중복 접수를 막으려면 다시 보내기 전에 아래 연락처로 접수 여부를 확인해 주세요. 확인하기 어려우면 다시 보내셔도 됩니다.',
  'af.contactPage': '문의 페이지',
}

export default applicationForm
