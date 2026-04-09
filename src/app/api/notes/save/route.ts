import { NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/firebase/admin"
import { FieldValue } from "firebase-admin/firestore"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { noteId, tiptapJSON, title, snapshot } = body as {
      noteId: string
      tiptapJSON: object
      title: string
      snapshot: string
    }

    if (!noteId || !tiptapJSON) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 })
    }

    const noteRef = adminDb().collection("notes").doc(noteId)
    const noteSnap = await noteRef.get()
    if (!noteSnap.exists) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 })
    }

    await adminDb()
      .collection("notes").doc(noteId)
      .collection("content").doc("body")
      .set({ tiptapJSON, updatedAt: FieldValue.serverTimestamp() })

    await noteRef.update({
      title: title ?? "",
      contentSnapshot: snapshot ?? "",
      updatedAt: FieldValue.serverTimestamp(),
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("[notes/save]", err)
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
