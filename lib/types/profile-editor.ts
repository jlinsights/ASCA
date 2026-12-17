/** The self-service editor supports real artist columns only. */
export interface ArtistProfileUpdates {
  nameEn?: string | null
  artNameKo?: string | null
  artNameHanja?: string | null
  bio?: string | null
  bioEn?: string | null
  bioJa?: string | null
  bioZh?: string | null
  birthYear?: number | null
  specialization?: string[]
  awards?: string[]
  exhibitions?: string[]
}

export interface ArtistProfileEditorData {
  id: string
  readonly name: string
  /** Grade (e.g. 초대작가) — association-managed, shown read-only */
  readonly membershipType: string | null
  nameEn: string | null
  artNameKo: string | null
  artNameHanja: string | null
  bio: string | null
  bioEn: string | null
  bioJa: string | null
  bioZh: string | null
  birthYear: number | null
  specialization: string[]
  awards: string[]
  exhibitions: string[]
  /** Set only by the portrait upload route, never by the profile PATCH */
  readonly profileImage: string | null
  /** Membership/dues policy controls this value; it is never an editable field. */
  readonly visibility: 'public' | 'members' | 'hidden'
}
