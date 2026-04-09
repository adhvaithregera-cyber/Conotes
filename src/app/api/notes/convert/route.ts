import { NextRequest, NextResponse } from "next/server"
import { adminAuth, adminDb } from "@/lib/firebase/admin"
import { FieldValue } from "firebase-admin/firestore"

export async function POST(req: NextRequest) {
  try {
    const idToken = req.headers.get("Authorization")?.replace("Bearer ", "") ?? ""
    const decoded = await adminAuth().verifyIdToken(idToken)

    const body = await req.json()
    const { noteId } = body as { noteId: string }

    if (!noteId) {
      return NextResponse.json({ error: "Missing noteId" }, { status: 400 })
    }

    const noteSnap = await adminDb().collection("notes").doc(noteId).get()
    if (!noteSnap.exists) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 })
    }

    const noteData = noteSnap.data()!
    const members = noteData.members as Record<string, { role: string }> | undefined
    if (!members || members[decoded.uid]?.role !== "owner") {
      return NextResponse.json({ error: "Only the note owner can convert this note" }, { status: 403 })
    }

    if (noteData.isCollaborative) {
      return NextResponse.json({ alreadyCollaborative: true })
    }

    await adminDb().collection("notes").doc(noteId).update({
      isCollaborative: true,
      updatedAt: FieldValue.serverTimestamp(),
    })

    return NextResponse.json({ success: true })
  } catch (err: unknown) {
    const e = err as { code?: string; message?: string }
    if (e.code === "auth/id-token-expired" || e.code === "auth/argument-error") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    console.error("[notes/convert]", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
