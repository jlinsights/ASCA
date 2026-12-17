// profile-editor 화면 번역 (ja). 네 언어를 모으는 곳은 lib/i18n/translations/profile-editor.ts 다.
const profileEditor: Record<string, string> = {
  profileEditorTitle: '作家プロフィールを編集',
  profileEditorIntro:
    '写真・紹介・経歴を直接編集して保存できます。保存すると作家ページにすぐ反映され、事務局が修正履歴を確認します。',
  profileEditorPrivacyNotice:
    'ここに入力した内容は公開されます。携帯電話番号・自宅住所・個人のメールアドレス・身分証番号・口座番号などの個人情報は、紹介・経歴・写真に含めないでください。連絡を希望する方には協会を通じてご案内します。',
  profileEditorName: '氏名',
  profileEditorNamePolicy:
    '正式な氏名と等級は協会が管理します。変更が必要な場合は事務局にご依頼ください。',
  profileEditorNameEn: '氏名（英語）',
  profileEditorBio: '紹介',
  profileEditorBioEn: '紹介（英語）',
  profileEditorBirth: '生年',
  profileEditorSpecialties: '専門分野',
  profileEditorSpecialtiesHelp: 'カンマで区切って入力してください。',
  profileEditorVisibility: '公開状態',
  profileEditorPublic: '公開',
  profileEditorMembers: '会員限定',
  profileEditorHidden: '非公開',
  profileEditorVisibilityHelp: '公開状態は会員等級と会費規定に従います。',
  profileEditorSaved: 'プロフィールを保存しました。',
  profileEditorNoChanges: '変更された内容はありません。',
  profileEditorLoadError: 'プロフィールを読み込めませんでした。',
  profileEditorOfficeFields: '協会が管理する項目',
  profileEditorGrade: '等級',
  profileEditorRequest: '事務局に修正を依頼する',
  profileEditorArtNameKo: '雅号（ハングル）',
  profileEditorArtNameHanja: '雅号（漢字）',
  profileEditorBioJa: '紹介（日本語）',
  profileEditorBioZh: '紹介（中国語繁体字）',
  profileEditorAwards: '受賞歴',
  profileEditorExhibitions: '展示歴',
  profileEditorCareerHelp:
    '1行に1件ずつ入力してください。例：第10回（2013）大韓民国東洋書芸大展 特選',
  profileEditorPhoto: 'プロフィール写真',
  profileEditorPhotoNone: '写真なし',
  profileEditorPhotoUpload: '写真をアップロード',
  profileEditorPhotoReplace: '新しい写真に変更',
  profileEditorPhotoHelp:
    'JPG・PNG・WebP。選ぶとすぐに変わります。位置などの写真情報は削除して保存します。',
  profileEditorPhotoSaved: 'プロフィール写真を変更しました。',
  profileEditorPhotoUnsupported:
    'このファイルは写真として読み込めません。JPG・PNG・WebPの写真を選んでください。',
  profileEditorPhotoTooLarge: '写真が大きすぎます。より小さい写真を選んでください。',
  profileEditorPhotoNotPublic:
    '作家ページが公開状態のときに写真をアップロードできます。写真の変更は事務局にご依頼ください。',
  profileEditorPhotoTooMany: '写真の変更回数が多すぎます。しばらくしてからもう一度お試しください。',
}

export default profileEditor
