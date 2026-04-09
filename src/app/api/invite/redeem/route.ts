import { NextRequest, NextResponse } from "next/server"
import { adminAuth, adminDb } from "@/lib/firebase/admin"
import { FieldValue } from "firebase-admin/firestore"

export async function POST(req: NextRequest) {
  try {
    const idToken = req.headers.get("Authorization")?.replace("Bearer ", "") ?? ""
    const decoded = await adminAuth().verifyIdToken(idToken)
    const { uid } = decoded
    const displayName = decoded.name ?? decoded.phone_number ?? uid
    const photoURL = decoded.picture ?? null

    const body = await req.json()
    const { token } = body as { token: string }

    if (!token) {
      return NextResponse.json({ error: "Missing token" }, { status: 400 })
    }

    // Read invite token
    const tokenSnap = await adminDb().collection("inviteTokens").doc(token).get()
    if (!tokenSnap.exists) {
      return NextResponse.json({ error: "Invite not found" }, { status: 404 })
    }

    const tokenData = tokenSnap.data()!
    const now = Date.now()

    // Validate token
    if (tokenData.isRevoked) {
      return NextResponse.json({ error: "This invite has been revoked" }, { status: 410 })
    }
    if (tokenData.expiresAt !== null && tokenData.expiresAt < now) {
      return NextResponse.json({ error: "This invite has expired" }, { status: 410 })
    }
    if (tokenData.type === "one-time" && tokenData.usedAt !== null) {
      return NextResponse.json({ error: "This invite has already been used" }, { status: 410 })
    }

    const noteId = tokenData.noteId as string

    // Read note
    const noteSnap = await adminDb().collection("notes").doc(noteId).get()
    if (!noteSnap.exists) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 })
    }

    const noteData = noteSnap.data()!
    const members = noteData.members as Record<string, unknown> | undefined

    // Already a member — idempotent
    if (members && members[uid]) {
      return NextResponse.json({ alreadyMember: true, noteId })
    }

    // Batched write: add member + optionally mark token used
    const batch = adminDb().batch()

    const noteRef = adminDb().collection("notes").doc(noteId)
    const updates: Record<string, unknown> = {
      [`members.${uid}`]: {
        role: "editor",
        displayName,
        photoURL,
        joinedAt: FieldValue.serverTimestamp(),
      },
      updatedAt: FieldValue.serverTimestamp(),
    }

    // Ensure note is collaborative
    if (!noteData.isCollaborative) {
      updates.isCollaborative = true
    }

    batch.update(noteRef, updates)

    if (tokenData.type === "one-time") {
      const tokenRef = adminDb().collection("inviteTokens").doc(token)
      batch.update(tokenRef, { usedAt: now, usedBy: uid })
    }

    await batch.commit()

    return NextResponse.json({ noteId })
  } catch (err: unknown) {
    const e = err as { code?: string; message?: string }
    if (e.code === "auth/id-token-expired" || e.code === "auth/argument-error") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[invite/redeem]", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
