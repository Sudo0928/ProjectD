import { Timestamp } from "firebase/firestore"
import type { Locale } from "./locale"

export interface UserDoc {
  uid: string
  displayName: string
  email: string | null
  locale: Locale
  createdGroupCount: number
  isAnonymous: boolean
  createdAt: Timestamp
}

export interface GroupDoc {
  id: string
  name: string
  adminUid: string
  memberUids: string[]
  memberCount: number
  timezone: string
  themeEnabledDefault: boolean
  inviteCode: string
  createdAt: Timestamp
}

export type DayMode = 'theme' | 'free-with-vote' | 'free-no-vote'

export interface DayDoc {
  date: string
  mode: DayMode
  themes: Record<Locale, string> | null
  themeSource: 'ai' | 'fallback' | null
  uploadDeadline: Timestamp
  voteDeadline: Timestamp
}

export interface PhotoDoc {
  userId: string
  storageURL: string
  caption: string | null
  yesCount: number
  noCount: number
  uploadedAt: Timestamp
  replaceCount: number
}

export interface VoteDoc {
  voterId: string
  value: 'yes' | 'no'
  votedAt: Timestamp
}
