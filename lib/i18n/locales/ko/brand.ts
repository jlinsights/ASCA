// brand 화면 번역 (ko). 네 언어를 모으는 곳은 lib/i18n/translations/brand.ts 다.
const brand: Record<string, string> = {
  brandEyebrow: 'Brand & Style Guide',
  brandTitle: '브랜드 · 스타일 가이드',
  brandLede:
    '동양서예협회의 시각 언어 ASCA Ink System — 먹을 머금은 남색과 절제된 금색, 한지의 바탕, 낙관의 붉은 인장. 사이트와 인쇄물의 모든 화면이 이 규칙을 따릅니다.',
  brandSloganGloss: '옛 법을 익혀 새로움을 열고, 글씨와 사람이 함께 깊어집니다',
  brandOnThisPage: '이 페이지',
  brandNavEssence: '브랜드 정신',
  brandNavNames: '공식 명칭',
  brandNavLogo: '로고',
  brandNavColor: '색',
  brandNavType: '글꼴',
  brandNavVoice: '말투',
  brandNavElements: '형태 요소',
  brandNavComponents: '컴포넌트',
  brandNavImagery: '이미지',
  brandContact: '브랜드 가이드 문의',

  brandEssenceTitle: '브랜드 정신',
  brandEssenceLede:
    '협회의 이름과 슬로건, 네 개의 사자성어가 브랜드를 지탱합니다. 장식이 아니라 뜻을 전하는 말이므로, 처음 등장할 때 짧은 풀이를 붙입니다.',
  brandCompound1: '옛법을 본받아 새로움을 연다',
  brandCompound2: '글씨와 사람이 함께 무르익는다',
  brandCompound3: '동아시아의 서예',
  brandCompound4: '구름이 가고 물이 흐르듯 자연스러운 필세',

  brandNamesTitle: '공식 명칭',
  brandNamesLede:
    '모든 언어에서 아래 표기만 씁니다. 東洋을 東方으로 바꿔 쓰지 않습니다 — 법인명과 한국어 ‘동양’, 영문 ‘Oriental Calligraphy’에 맞춘 표준입니다.',
  brandNameKoFull: '한국어 정식',
  brandNameKoShort: '한국어 약칭',
  brandNameHanja: '한자 표준',
  brandNameHanjaFull: '한자 정식',
  brandNameEnFull: '영문 정식',
  brandNameEnShort: '영문 약칭',
  brandNameForm: '구분',
  brandNameValue: '표기',
  brandNameUse: '쓰임',
  brandNameUseLegal: '법인 문서·계약',
  brandNameUseGeneral: '일반 안내',
  brandNameUseCatalog: '도록·전시',
  brandNameUseOfficial: '공식 문서 한자 표기',
  brandNameUseEnglish: '공식 영문',
  brandNameUseShort: '로고·SNS·도메인',

  brandLogoTitle: '로고',
  brandLogoLede:
    '붓글씨 로고타입 ‘Oriental Calligraphy’에 영문 태그라인을 더한 표지입니다. 바탕에 따라 세 가지 색 중 하나를 고릅니다.',
  brandLogoNavy: '남색 — 한지 바탕',
  brandLogoWhite: '흰색 — 먹 바탕',
  brandLogoGold: '금색 — 먹 바탕, 의례용',
  brandLogoRule1: '로고 높이의 1/3 이상 여백을 사방에 둡니다.',
  brandLogoRule2: '화면에서는 너비 120px 이상으로 씁니다.',
  brandLogoRule3: '비율을 바꾸거나 기울이거나 그림자·윤곽선을 더하지 않습니다.',
  brandLogoRule4:
    '사진이나 무늬 위에 바로 올리지 않습니다. 먹 바탕에서는 흰색이나 금색 로고를 씁니다.',

  brandFaviconTitle: '파비콘',
  brandFaviconLede:
    '붓글씨 로고는 작게 줄이면 읽히지 않아, 브라우저 탭·앱 아이콘에는 남색 바탕에 금색 ASCA 를 두 줄로 쌓은 표지를 씁니다.',
  brandFaviconApp: '앱 아이콘',
  brandFaviconTab: '브라우저 탭',
  brandFaviconSmall: '최소 크기',
  brandFaviconRule1:
    '브라우저 탭·홈 화면 아이콘·SNS 프로필처럼 작은 정사각형 자리에만 씁니다. 그 밖에서는 붓글씨 로고를 씁니다.',
  brandFaviconRule2: '남색 바탕과 금색 글자를 바꾸거나 다른 글자를 더하지 않습니다.',

  brandColorTitle: '색',
  brandColorLede:
    '먹을 머금은 남색이 바탕이고 금색은 절제된 강조입니다. 한지색이 밝은 면을 이루고, 붉은 인장색은 낙관과 오류 표시에만 씁니다.',
  brandColorCore: '핵심 색',
  brandColorNavy: '남색 단계',
  brandColorGold: '금색 단계',
  brandColorStone: '중성색 단계',
  brandColorSemantic: '화면 역할',
  brandColorRole: '역할',
  brandColorLight: '라이트',
  brandColorDark: '다크',
  brandSwatchNavy: '본문 글자·먹 바탕',
  brandSwatchGold: '헤어라인·장식·큰 글자 — 작은 글자 금지',
  brandSwatchPaper: '밝은 바탕',
  brandSwatchSeal: '낙관·오류 전용',
  brandColorRule:
    '작은 금색 글자는 Gold 800(#8a661c)을 씁니다. Gold 500은 한지 위에서 대비가 부족합니다.',
  brandCopied: '복사됨',
  brandCopyHex: '색상값 복사',

  brandTypeTitle: '글꼴',
  brandTypeLede:
    '영문은 Playfair Display, 한글 본문과 UI는 Pretendard, 한자는 Noto Serif TC(본명조 번체), 한국어 제목은 Noto Serif KR로 씁니다.',
  brandTypeLatin: '영문 제목',
  brandTypeHanja: '한자',
  brandTypeKrSerif: '한국어 제목',
  brandTypeSans: '본문 · UI',
  brandTypeSample: '먹과 붓으로 이어온 동아시아의 글씨 문화',
  brandTypeScale: '크기 단계',
  brandTypeRule1: '한자 제목은 굵기 700, 자간 0.06–0.08em.',
  brandTypeRule2: '한자·한글 본문은 줄간격 1.8, 자간 0.04em.',
  brandTypeRule3: '한자는 기울임이나 밑줄로 강조하지 않습니다. 굵기와 자간으로 강조합니다.',

  brandVoiceTitle: '말투',
  brandVoiceLede:
    '전시 도록처럼 정확하고 절제된 학술 기관의 말투로 씁니다. 광고 문구처럼 쓰지 않습니다.',
  brandVoiceDo: '이렇게',
  brandVoiceDont: '이렇게 쓰지 않음',
  brandVoiceDo1: '협회는 3인칭(본회, the Society)으로 씁니다.',
  brandVoiceDo2: '도시와 연도는 두 언어로 병기합니다 — 臺北 · Taipei, 1997–2026.',
  brandVoiceDo3: '영문 눈썹 제목은 대문자와 넓은 자간으로 씁니다.',
  brandVoiceDont1: '이모지와 그림 문자를 쓰지 않습니다.',
  brandVoiceDont2: '느낌표와 과장된 수식어를 쓰지 않습니다.',
  brandVoiceDont3: '東洋을 東方으로 바꿔 쓰지 않습니다.',

  brandElementsTitle: '형태 요소',
  brandElementsLede:
    '금색 헤어라인이 구획을 나누고, 모서리는 작게, 그림자는 남색 기운으로 옅게 둡니다. 움직임은 먹이 가라앉듯 튀지 않고 멈춥니다.',
  brandHairline: '헤어라인',
  brandRadius: '모서리',
  brandShadow: '그림자',
  brandMotion: '움직임',
  brandMotionHover: '마우스를 올려 보세요',
  brandSeal: '낙관 인장',
  brandSealNote:
    '붉은 印 인장은 히어로 하단과 작품 카드에만 둡니다. 버튼이나 글자 위에 쓰지 않습니다.',
  brandIcons: '아이콘',
  brandIconsNote: 'Lucide 아이콘, 선 굵기 1.5, 16–22px. 방향 표시는 arrow-up-right를 씁니다.',

  brandComponentsTitle: '컴포넌트',
  brandComponentsLede:
    '사이트에서 실제로 쓰는 컴포넌트입니다. 색과 글꼴은 위의 토큰에서 옵니다. 테마를 바꿔 다크 모드도 확인해 보세요.',
  brandButtons: '버튼',
  brandBadges: '배지',
  brandInputs: '입력',
  brandCards: '카드',
  brandBtnPrimary: '관람 예약',
  brandBtnSecondary: '입회 안내',
  brandBtnOutline: '학회지',
  brandBtnGhost: '더 보기',
  brandBadgeExhibition: '전시',
  brandBadgeEvent: '행사',
  brandBadgeNotice: '공지',
  brandInputLabel: '이메일',
  brandCardPaperTitle: '정기 공모전',
  brandCardPaperBody: '서예·문인화·현대 서예 부문의 작품을 공모합니다.',
  brandCardInkTitle: '국제 교류전',
  brandCardInkBody: '서울·타이베이·도쿄·베이징을 잇는 교류 전시입니다.',
  brandCardArtwork: '작품 카드 (견본)',

  brandImageryTitle: '이미지',
  brandImageryLede:
    '사진은 서예를 다룬 것만 씁니다 — 붓, 벼루, 한지 위의 먹, 인장, 족자. 모든 사진에 세 가지 처리 중 하나를 적용하고, 획 중간에서 자르지 않습니다.',
  brandPhotoInk: '먹 — 히어로, 글자를 얹는 사진',
  brandPhotoPaper: '종이 — 밝은 구역·인쇄',
  brandPhotoWarm: '온기 — 편집용, 글자 얹기 금지',

  brandSource: '토큰 원본',
}

export default brand
