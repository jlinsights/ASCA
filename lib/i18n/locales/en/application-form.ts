// application-form 공통 번역 (en) — 온라인 신청서(추천·초대작가 신청, 위원 위촉 지원)의 단계·버튼·오류·첨부 문구. 네 언어를 모으는 곳은 lib/i18n/translations/application-form.ts 다.

const applicationForm: Record<string, string> = {
  'af.required': 'Required',
  'af.optional': 'Optional',
  'af.multiple': 'Choose any that apply',
  'af.err.required': 'Please fill in or choose this item.',
  'af.err.email': 'Please check the email address, e.g. name@example.com',
  'af.err.phone':
    'Please enter the phone number in digits. For numbers outside Korea, start with the country code, e.g. +81.',
  'af.err.date': 'Please check the date.',
  'af.err.consent': 'You need to agree before sending.',
  'af.err.file': 'Please upload a PDF file.',
  'af.err.invalid': 'Please check the selected value.',
  'af.err.perRole': 'Choose at least one qualification for each committee you selected.',
  'af.err.bot': 'Leave this field empty.',
  'af.file.choose': 'Choose a PDF file or drag it here',
  'af.file.limit': 'One PDF · up to 10 MB',
  'af.file.uploading': 'Uploading the file…',
  'af.file.done': 'Uploaded',
  'af.file.remove': 'Remove file',
  'af.file.errType': 'Only PDF files can be uploaded.',
  'af.file.errSize':
    'Only files up to 10 MB can be uploaded. Please reduce the size and try again.',
  'af.file.errRate': 'Please try again shortly. Too many uploads in a short time.',
  'af.file.errUnavailable':
    'The file could not be uploaded. Please try again shortly or email the office.',
  'af.stepCount': 'Step {n} of {total}',
  'af.back': 'Back',
  'af.next': 'Next',
  'af.submit': 'Send',
  'af.sending': 'Sending…',
  'af.reviewLede':
    'Please check your answers before sending. You can go back to any step to make changes.',
  'af.edit': 'Edit',
  'af.empty': 'Not given',
  'af.privacyLink': 'Privacy Policy',
  'af.sentTitle': 'Received',
  'af.sentBody':
    'The office will review your application and contact you at the email address you gave. You may close this page.',
  'af.receipt': 'Reference number',
  'af.failedTitle': 'Could not send',
  'af.failedBody':
    'Your answers are still here. Please try again shortly, and if it keeps failing, contact us below.',
  'af.failedRate':
    'You sent several times in a short period. Please try again in about an hour, or contact us below if it is urgent.',
  'af.failedNetwork':
    'Please check your internet connection and send again. Your answers are still here.',
  'af.failedUncertain':
    'Your application may already have reached the secretariat. To avoid a duplicate, please check with us using the contacts below before sending it again. If you cannot reach us, you may send it again.',
  'af.contactPage': 'Contact page',
}

export default applicationForm
