export interface User {
  uid: string
  displayName: string
  email: string | null
  phone: string | null
  photoURL: string | null
  createdAt: number
  authProviders: string[]
}

export interface NoteMember {
  role: "owner" | "editor"
  displayName: string
  photoURL: string | null
  joinedAt: number
}

export interface Note {
  id: string
  title: string
  contentSnapshot: string
  isCollaborative: boolean
  ownerId: string
  members: Record<string, NoteMember>
  createdAt: number
  updatedAt: number
  isPinned: boolean
  isArchived: boolean
}

export interface NoteContent {
  tiptapJSON: object | null
  updatedAt: number
}

export interface CanvasData {
  elements: unknown[]
  appState: unknown
  updatedAt: number
}

export type InviteMethod = "email" | "sms" | "link"
export type InviteType = "one-time" | "permanent"

export interface InviteToken {
  token: string
  noteId: string
  noteTitle: string
  createdBy: string
  createdByName: string
  inviteMethod: InviteMethod
  recipientEmail: string | null
  recipientPhone: string | null
  role: "editor"
  type: InviteType
  usedAt: number | null
  usedBy: string | null
  expiresAt: number | null
  createdAt: number
  isRevoked: boolean
}
