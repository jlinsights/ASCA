// native-auth 화면 번역 (ja). 네 언어를 모으는 곳은 lib/i18n/translations/native-auth.ts 다.
const nativeAuth: Record<string, string> = {
  authNativeReturningTitle: '旧ホームページのパスワードは引き継がれていません。',
  authNativeReturningSignup: '旧ホームページの会員でしたか？',
  authNativeReturningBody:
    '新しいホームページを初めてお使いの方は「アカウント作成」、すでに新しいアカウントを作成済みの方は「パスワードを新しく作る」を押してください。',
  authNativeNewPassword: 'パスワードを新しく作る',
  authNativeExisting:
    'すでにアカウントがあるメールの場合は、再登録せずパスワードを新しく作ってください。',
  authNativeArtistLink:
    'メールの確認後、氏名と雅号を事務局に伝えて作家情報との連携をご依頼ください。本人確認後に事務局が連携します。',
  authNativeMailTitle: '案内メールをご確認ください',
  authNativeMailAddress: 'この受信箱をご確認ください。入力を間違えた場合は下で変更できます。',
  authNativeMailSubject: '次の件名のメールを探してください：',
  authNativeMailOpen: 'メール内の「新しいパスワードを作る」ボタンを押してください。',
  authNativeMailExpiry:
    'リンクは1時間のあいだ一度だけ使えます。いまこの画面を開いている端末と同じインターネットアプリ（ブラウザ）でメールのボタンを押してください。',
  authNativeSignupMail:
    'メール内の登録確認ボタンから作家スペースに入れます。メールを申請したブラウザで開いてください。',
  authNativeMailMissing: 'メールが届きませんか？',
  authNativeSpam: '迷惑メールとプロモーションのフォルダもご確認ください。',
  authNativeNaverSpam: 'NAVERメール：全メニュー（≡）から「스팸메일함」を開いてください。',
  authNativeDaumSpam: 'Daumメール：メニュー（≡）から「스팸편지함」を開いてください。',
  authNativeMailWait: '5分たっても届かない場合は再送してください。再送は60秒後から利用できます。',
  authNativeSendAgain: '案内メールをもう一度送る',
  authNativeChangeEmail: 'メールアドレスを変更',
  authNativeMailOffice:
    '登録したアドレスを思い出せない場合や届かない場合は、下の事務局にご連絡ください。',
  authNativeCaptcha: '上のセキュリティ確認を済ませてから、もう一度お試しください。',
  authNativeCaptchaLoad: 'セキュリティ確認を読み込めませんでした。',
  authNativeCaptchaRetry: '再読み込み',
  authNativeTooSoon: 'メールの申請が多すぎます。少し待ってからお試しください。',
  authNativeOffice: '事務局',
  authNativeHelp: 'お困りの際は事務局にご連絡ください。',
  authNativeShow: '表示',
  authNativeHide: '隠す',
  authNativeEmailError: 'メールに@と完全なアドレスがあるかご確認ください。例：artist@example.com',
  authNativePasswordRequired:
    'パスワードを入力してください。不明な場合は新しいパスワードを作ってください。',
  authNativePasswordUpdated:
    '新しいパスワードを保存しました。ログインしたまま作家スペースに入りました。',
  authNativeNameRequired: 'お使いの氏名を入力してください。',
  authNativeConsentRequired: '利用規約とプライバシーポリシーを確認し、同意にチェックしてください。',
  authNativeMfaRecovery: 'パスワード変更の前に2段階認証を完了してください。',
  authNativeSave: '保存',
  authNativeEmail: 'メールアドレス',
  authNativePassword: 'パスワード',
  authNativeConfirm: 'パスワードの確認',
  authNativeName: '氏名',
  authNativeSignIn: 'ログイン',
  authNativeSignUp: 'アカウント作成',
  authNativeForgot: 'パスワードをお忘れですか？',
  authNativeRecover: '再設定メールを送信',
  authNativeReset: '新しいパスワードを保存',
  authNativeResetTitle: 'パスワード再設定',
  authNativeResetLede: 'メールで本人確認をしてから、新しいパスワードを作成します。',
  authNativeForgotTitle: 'アカウントの復旧',
  authNativeForgotLede:
    '新しいホームページに登録したメールアドレスを入力してください。未登録の場合は、先にアカウントを作成してください。',
  authNativePasswordHint: '新しいパスワードは8文字以上で入力してください。',
  authNativeAgree: '利用規約とプライバシーポリシーを確認し、同意します。',
  authNativeMembership: 'アカウント登録と協会会員資格・作家登録は別の手続きです。',
  authNativeBusy: '処理中…',
  authNativeInvalid: 'メールアドレスとパスワードをご確認ください。',
  authNativeUnavailable: '認証サービスを利用できません。しばらくしてからお試しください。',
  authNativeUnconfirmed: '先にメール認証を完了してください。',
  authNativeEmailSent:
    '送信可能なアカウントの場合、案内メールを送ります。受信箱と迷惑メールをご確認ください。',
  authNativeMismatch: 'パスワードが一致しません。',
  authNativeCallback: '認証リンクは期限切れか使用済みです。新しいリンクを申請してください。',
  authNativeResend: '認証メールを再送信',
  authNativeBack: 'ログインに戻る',
  authNativeMfaTitle: '2段階認証',
  authNativeMfaLede: '認証アプリのワンタイムコードを入力してください。',
  authNativeMfaEnroll: '認証アプリを登録',
  authNativeMfaCode: '6桁の認証コード',
  authNativeMfaVerify: '認証する',
  authNativeMfaScan: '認証アプリでQRコードを読み取るか、下の登録キーを入力してください。',
  authNativeMfaError: 'コードを確認して再度お試しください。',
  authNativeDenied: 'このアカウントに管理者権限はありません。',
  authNativeUnlinked: '作家情報が未連携です。事務局に作家アカウントの連携を依頼してください。',
  authNativeSessionError: 'ログイン状態を確認できませんでした。もう一度お試しください。',
  authNativeRetry: '再確認',
  authNativeAccount: '作家スペース',
  authNativeArchive: '作品を記録',
  authAcProfileTitle: 'マイ情報',
  authAcArtistTitle: '作家情報',
  authAcSecurityTitle: 'アカウント管理',
  authAcChangePassword: 'パスワードを変更',
  authAcAdminLink: '管理画面',
  authNativeResetStep1: '新しいパスワードを8文字以上で入力してください。',
  authNativeResetStep2: '同じパスワードを下の欄にもう一度入力してください。',
  authNativeResetStep3: '「新しいパスワードを保存」ボタンを押してください。',
  authNativeNewPasswordLabel: '新しいパスワード',
  authNativeNewPasswordConfirm: '新しいパスワード（再入力）',
  authNativeResetSavedTitle: '新しいパスワードを保存しました。',
  authNativeResetSavedBody:
    '次回のログインからこのパスワードをお使いください。現在はログインした状態です。',
  authNativeResetContinue: 'マイ作家スペースへ',
  authNativeResetNotSaved:
    'パスワードはまだ変更されていません。このアカウントは2段階認証を完了してから保存できます。',
  authNativeHangulTyping:
    'ハングルで入力されています。キーボードの韓/英キーで英字に切り替えてから入力し直してください。',
  authNativeCapsLock: 'Caps Lock がオンになっています。パスワードは大文字と小文字を区別します。',
  authNativeBeforeTitle: '手順',
  authNativeBeforeStep1: '登録時のメールアドレスを下に入力し、送信ボタンを押します。',
  authNativeBeforeStep2: '届いたメールの「新しいパスワードを作成」ボタンを押します。',
  authNativeBeforeStep3: '開いた画面で新しいパスワードを2回入力して保存します。',
  authNativeSameDevice:
    'メールのボタンは、いまこの画面を開いている端末の同じインターネットアプリ（ブラウザ）で押してください。セキュリティのため、メールを申請したブラウザだけがこのボタンを開けます。例：パソコンのChromeで申請した場合はそのパソコンのChromeで、スマートフォンのSamsung Internetで申請した場合はそのスマートフォンのSamsung Internetで開いてください。',
  authNativeMailStillWaiting: 'まだメールが届いていない場合は、下を順に確認してください。',
  authNativeLatestMail:
    'メールを再送した場合は、最後に届いたメールのボタンを押してください。先に届いたメールのボタンは使えません。',
  authNativeCopyLink:
    'スマートフォンのメールアプリでボタンが開かない場合は、メール下部のアドレスを長押ししてコピーし、この画面を開いているブラウザ(Chrome・Samsung Internet・Safari など)のアドレス欄に貼り付けてください。',
  authNativeLinkFailedTitle: 'メールのリンクが開きませんでした',
  authNativeLinkFailedBody:
    'ご心配はいりません。下で新しいリンクを受け取れば続けられます。リンクが開かない主な理由は次のとおりです。',
  authNativeLinkCauseDevice:
    '申請したところとは別の端末や別のインターネットアプリ（例：スマートフォンのメールアプリ内の画面）でボタンを押した場合',
  authNativeLinkCauseTime: 'メールが届いてから1時間が過ぎた場合',
  authNativeLinkCauseUsed: 'すでに一度押したリンクの場合',
  authNativeLinkCauseOld: 'メールを何度か受け取り、先に届いたメールのボタンを押した場合',
  authNativeLinkFailedAction: '新しいリンクを受け取る',
  authNativeResetChecking: 'メールの確認状態を調べています。少々お待ちください。',
  authNativeResetReady:
    'メールの確認が完了しました。下のアカウントの新しいパスワードを入力してください。',
  authNativeResetAccount: 'パスワードを変更するアカウント：',
  authNativeResetNotFromMailTitle: 'この画面はパスワード再設定メールからのみ開けます',
  authNativeResetSignedInAs: '現在ログイン中のアカウント：',
  authNativeResetNotFromMailBody:
    '別のアカウントのパスワードが変わらないよう、メールで本人確認をした後にのみ新しいパスワードを保存します。パスワードを変更するには、下から案内メールを受け取ってください。',
  authNativeResetBackToAccount: '作家スペースに戻る',
  authNativeResetCheckFailed:
    '接続の問題でメールの確認状態を調べられませんでした。パスワードは変更されていません。',
  authNativeResetAccountChanged:
    '別のタブで別のアカウントの本人確認が完了したため、変更するアカウントが変わりました。パスワードは変更されていません。上に表示されたアカウントを確認してから、新しいパスワードをもう一度入力してください。',
  authNativeCodeTitle: '別の端末でメールをご覧ですか？',
  authNativeCodeBody:
    'セキュリティのため、メールのボタンはいまこの画面を開いているブラウザでのみ開きます。スマートフォンなど別の端末や別のインターネットアプリでメールをご覧の場合は、ボタンを押さずに、メールに記載された6桁の認証番号を下に入力してください。',
  authNativeCodeLabel: 'メールの6桁の認証番号',
  authNativeCodeSubmit: '認証番号を確認',
  authNativeCodeFormat: 'メールに記載された6桁の数字を入力してください。',
  authNativeCodeInvalid:
    '認証番号が一致しないか、1時間を過ぎたか、すでに使用された番号です。メールを複数受け取った場合は最後に届いたメールの番号を入力し、それでも使えない場合は案内メールを再度受け取ってください。',
  authNativeCodeTooMany:
    '入力回数が多すぎます。数分後に再度入力するか、案内メールを再度受け取ってください。',
}

export default nativeAuth
