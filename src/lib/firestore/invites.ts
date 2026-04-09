import { doc, getDoc, Timestamp } from "firebase/firestore"
import { db } from "@/lib/firebase/client"
import type { InviteToken } from "@/types"

function toInviteToken(id: string, data: Record<string, unknown>): InviteToken {
  const toMs = (v: unknown): number | null => {
    if (v === null || v === undefined) return null
    if (v instanceof Timestamp) return v.toMillis()
    if (typeof v === "number") return v
    return null
  }

  return {
    token: id,
    noteId: data.noteId as string,
    noteTitle: data.noteTitle as string,
    createdBy: data.createdBy as string,
    createdByName: data.createdByName as string,
    inviteMethod: data.inviteMethod as InviteToken["inviteMethod"],
    recipientEmail: (data.recipientEmail as string | null) ?? null,
    recipientPhone: (data.recipientPhone as string | null) ?? null,
    role: "editor",
    type: data.type as InviteToken["type"],
    usedAt: toMs(data.usedAt),
    usedBy: (data.usedBy as string | null) ?? null,
    expiresAt: toMs(data.expiresAt),
    createdAt: toMs(data.createdAt) ?? Date.now(),
    isRevoked: Boolean(data.isRevoked),
  }
}

export async function getInviteToken(token: string): Promise<InviteToken | null> {
  const snap = await getDoc(doc(db, "inviteTokens", token))
  if (!snap.exists()) return null
  return toInviteToken(snap.id, snap.data() as Record<string, unknown>)
}
