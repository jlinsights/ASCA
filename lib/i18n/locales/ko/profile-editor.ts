// profile-editor 화면 번역 (ko). 네 언어를 모으는 곳은 lib/i18n/translations/profile-editor.ts 다.
const profileEditor: Record<string, string> = {
  profileEditorTitle: '작가 프로필 편집',
  profileEditorIntro:
    '사진·소개·경력을 직접 고치고 저장하세요. 저장하면 작가 페이지에 바로 반영되며, 사무국이 수정 기록을 확인합니다.',
  profileEditorPrivacyNotice:
    '공개되는 정보입니다. 휴대전화 번호, 집 주소, 개인 이메일, 주민등록번호, 계좌번호 같은 개인정보는 소개·경력·사진에 넣지 마세요. 연락이 필요한 분은 협회를 통해 안내합니다.',
  profileEditorName: '이름',
  profileEditorNamePolicy:
    '공식 이름과 등급은 협회에서 관리합니다. 바꿔야 하면 사무국에 요청해 주세요.',
  profileEditorNameEn: '이름 (영문)',
  profileEditorBio: '소개',
  profileEditorBioEn: '소개 (영문)',
  profileEditorBirth: '출생연도',
  profileEditorSpecialties: '전문 분야',
  profileEditorSpecialtiesHelp: '쉼표로 구분해 입력하세요.',
  profileEditorVisibility: '공개 상태',
  profileEditorPublic: '공개',
  profileEditorMembers: '회원 공개',
  profileEditorHidden: '비공개',
  profileEditorVisibilityHelp: '공개 상태는 회원 등급과 회비 규정에 따라 적용됩니다.',
  profileEditorSaved: '프로필을 저장했습니다.',
  profileEditorNoChanges: '바뀐 내용이 없습니다.',
  profileEditorLoadError: '프로필을 불러오지 못했습니다.',
  profileEditorOfficeFields: '협회 관리 항목',
  profileEditorGrade: '등급',
  profileEditorRequest: '사무국에 수정 요청하기',
  profileEditorArtNameKo: '아호 (한글)',
  profileEditorArtNameHanja: '아호 (한자)',
  profileEditorBioJa: '소개 (일본어)',
  profileEditorBioZh: '소개 (중국어 번체)',
  profileEditorAwards: '수상 경력',
  profileEditorExhibitions: '전시 경력',
  profileEditorCareerHelp:
    '한 줄에 하나씩 적어 주세요. 예: 제10회(2013) 대한민국 동양서예대전 특선',
  profileEditorPhoto: '프로필 사진',
  profileEditorPhotoNone: '사진 없음',
  profileEditorPhotoUpload: '사진 올리기',
  profileEditorPhotoReplace: '새 사진으로 바꾸기',
  profileEditorPhotoHelp:
    'JPG·PNG·WebP. 고르면 바로 바뀝니다. 위치 등 사진 정보는 지우고 저장합니다.',
  profileEditorPhotoSaved: '프로필 사진을 바꿨습니다.',
  profileEditorPhotoUnsupported:
    '이 파일은 사진으로 읽을 수 없습니다. JPG·PNG·WebP 사진을 골라 주세요.',
  profileEditorPhotoTooLarge: '사진이 너무 큽니다. 더 작은 사진을 골라 주세요.',
  profileEditorPhotoNotPublic:
    '작가 페이지가 공개 상태일 때 사진을 올릴 수 있습니다. 사진 교체는 사무국에 요청해 주세요.',
  profileEditorPhotoTooMany: '사진을 너무 자주 바꿨습니다. 잠시 뒤 다시 시도해 주세요.',
}

export default profileEditor
