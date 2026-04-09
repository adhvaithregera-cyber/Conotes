import { adminDb } from "@/lib/firebase/admin"
import type { InviteToken } from "@/types"

type InviteMethod = InviteToken["inviteMethod"]
type InviteType = InviteToken["type"]

interface CreateParams {
  noteId: string
  callerId: string
  callerName: string
  method: InviteMethod
  type: InviteType
  recipientEmail?: string | null
  recipientPhone?: string | null
}

interface CreateResult {
  token: string
  inviteUrl: string
  noteTitle: string
  createdByName: string
}

export async function createInviteTokenRecord(params: CreateParams): Promise<CreateResult> {
  const { noteId, callerId, callerName, method, type, recipientEmail, recipientPhone } = params

  const noteSnap = await adminDb().collection("notes").doc(noteId).get()
  if (!noteSnap.exists) {
    throw Object.assign(new Error("Note not found"), { status: 404 })
  }

  const noteData = noteSnap.data()!
  const members = noteData.members as Record<string, { role: string }> | undefined
  if (!members || members[callerId]?.role !== "owner") {
    throw Object.assign(new Error("Only the note owner can create invites"), { status: 403 })
  }

  const token = crypto.randomUUID()
  const now = Date.now()
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  const inviteUrl = `${appUrl}/invite/${token}`
  const noteTitle = (noteData.title as string) || "Untitled"

  const inviteData: Omit<InviteToken, "token"> = {
    noteId,
    noteTitle,
    createdBy: callerId,
    createdByName: callerName,
    inviteMethod: method,
    recipientEmail: recipientEmail ?? null,
    recipientPhone: recipientPhone ?? null,
    role: "editor",
    type,
    usedAt: null,
    usedBy: null,
    expiresAt: type === "one-time" ? now + 7 * 24 * 60 * 60 * 1000 : null,
    createdAt: now,
    isRevoked: false,
  }

  await adminDb().collection("inviteTokens").doc(token).set(inviteData)

  return { token, inviteUrl, noteTitle, createdByName: callerName }
}
