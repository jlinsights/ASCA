// application-form 공통 번역 (ja) — 온라인 신청서(추천·초대작가 신청, 위원 위촉 지원)의 단계·버튼·오류·첨부 문구. 네 언어를 모으는 곳은 lib/i18n/translations/application-form.ts 다.

const applicationForm: Record<string, string> = {
  'af.required': '必須',
  'af.optional': '任意',
  'af.multiple': '複数選択できます',
  'af.err.required': 'この項目を入力または選択してください。',
  'af.err.email': 'メールアドレスの形式をご確認ください。例：name@example.com',
  'af.err.phone':
    '電話番号を数字で入力してください。韓国以外の番号は +81 のように国番号から入力します。',
  'af.err.date': '日付をご確認ください。',
  'af.err.consent': '同意すると送信できます。',
  'af.err.file': 'PDFファイルをアップロードしてください。',
  'af.err.invalid': '選択内容をご確認ください。',
  'af.err.perRole': '選んだ委員ごとに、該当する資格を一つ以上選んでください。',
  'af.err.bot': 'この欄は空欄のままにしてください。',
  'af.file.choose': 'PDFファイルを選ぶか、ここにドラッグ',
  'af.file.limit': 'PDF 1件・10MB以下',
  'af.file.uploading': 'アップロード中…',
  'af.file.done': 'アップロード完了',
  'af.file.remove': 'ファイルを外す',
  'af.file.errType': 'PDFファイルのみアップロードできます。',
  'af.file.errSize':
    '10MB以下のファイルのみアップロードできます。サイズを小さくして再度お試しください。',
  'af.file.errRate': 'しばらくしてから再度お試しください。短時間にアップロードが多すぎます。',
  'af.file.errUnavailable':
    'ファイルをアップロードできませんでした。しばらくしてから再度お試しいただくか、事務局へメールでお送りください。',
  'af.stepCount': 'ステップ {n} / {total}',
  'af.back': '戻る',
  'af.next': '次へ',
  'af.submit': '送信する',
  'af.sending': '送信中…',
  'af.reviewLede': '送信前に入力内容をご確認ください。修正が必要な場合はそのステップに戻れます。',
  'af.edit': '修正',
  'af.empty': '未記入',
  'af.privacyLink': '個人情報処理方針',
  'af.sentTitle': '受け付けました',
  'af.sentBody':
    '事務局が内容を確認し、ご記入のメールアドレスへご連絡いたします。この画面は閉じて構いません。',
  'af.receipt': '受付番号',
  'af.failedTitle': '送信できませんでした',
  'af.failedBody':
    '入力内容はそのまま残っています。しばらくしてから再度送信し、それでもうまくいかない場合は下記の連絡先までお知らせください。',
  'af.failedRate':
    '短時間に何度も送信されました。1時間ほどしてから再度送信してください。お急ぎの場合は下記の連絡先までお知らせください。',
  'af.failedNetwork':
    'インターネット接続をご確認のうえ、再度送信してください。入力内容はそのまま残っています。',
  'af.failedUncertain':
    '申請はすでに事務局に届いている可能性があります。重複を避けるため、再送の前に下記の連絡先で受付状況をご確認ください。確認が難しい場合は再送しても構いません。',
  'af.contactPage': 'お問い合わせページ',
}

export default applicationForm
