// profile-editor 화면 번역 (en). 네 언어를 모으는 곳은 lib/i18n/translations/profile-editor.ts 다.
const profileEditor: Record<string, string> = {
  profileEditorTitle: 'Edit artist profile',
  profileEditorIntro:
    'Edit your photo, biography and career, then save. Changes appear on your artist page right away, and the office reviews the edit history.',
  profileEditorName: 'Name',
  profileEditorNamePolicy:
    'The association manages your official name and grade. Ask the office if they need to change.',
  profileEditorNameEn: 'Name (English)',
  profileEditorBio: 'Biography',
  profileEditorBioEn: 'Biography (English)',
  profileEditorBirth: 'Year of birth',
  profileEditorSpecialties: 'Specialties',
  profileEditorSpecialtiesHelp: 'Separate entries with commas.',
  profileEditorVisibility: 'Visibility',
  profileEditorPublic: 'Public',
  profileEditorMembers: 'Members only',
  profileEditorHidden: 'Hidden',
  profileEditorVisibilityHelp: 'Visibility follows membership and dues rules.',
  profileEditorSaved: 'Profile saved.',
  profileEditorLoadError: 'The profile could not be loaded.',
  profileEditorOfficeFields: 'Managed by the association',
  profileEditorGrade: 'Grade',
  profileEditorRequest: 'Ask the office for a change',
  profileEditorArtNameKo: 'Art name (Korean)',
  profileEditorArtNameHanja: 'Art name (Hanja)',
  profileEditorBioJa: 'Biography (Japanese)',
  profileEditorBioZh: 'Biography (Traditional Chinese)',
  profileEditorAwards: 'Awards',
  profileEditorExhibitions: 'Exhibitions',
  profileEditorCareerHelp:
    'One entry per line. Example: 10th (2013) Korea Oriental Calligraphy Exhibition, Special Prize',
  profileEditorPhoto: 'Profile photo',
  profileEditorPhotoNone: 'No photo',
  profileEditorPhotoUpload: 'Upload a photo',
  profileEditorPhotoReplace: 'Replace photo',
  profileEditorPhotoHelp:
    'JPG, PNG or WebP. It changes as soon as you choose it. Location and other photo data are removed.',
  profileEditorPhotoSaved: 'Your profile photo has been changed.',
  profileEditorPhotoUnsupported:
    "This file can't be read as a photo. Choose a JPG, PNG or WebP photo.",
  profileEditorPhotoTooLarge: 'The photo is too large. Choose a smaller one.',
  profileEditorPhotoNotPublic:
    'You can upload a photo once your artist page is public. To replace the photo, ask the office.',
  profileEditorPhotoTooMany: "You've changed your photo too often. Try again later.",
}

export default profileEditor
