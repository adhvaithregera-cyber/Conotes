import { NextRequest, NextResponse } from "next/server"
import { adminAuth } from "@/lib/firebase/admin"
import { createInviteTokenRecord } from "@/lib/server/invites"

export async function POST(req: NextRequest) {
  try {
    const idToken = req.headers.get("Authorization")?.replace("Bearer ", "") ?? ""
    const decoded = await adminAuth().verifyIdToken(idToken)
    const callerName = decoded.name ?? decoded.phone_number ?? decoded.uid

    const body = await req.json()
    const { noteId, method, type } = body as {
      noteId: string
      method: "link"
      type: "one-time" | "permanent"
    }

    if (!noteId || !method || !type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const result = await createInviteTokenRecord({
      noteId,
      callerId: decoded.uid,
      callerName,
      method,
      type,
    })

    return NextResponse.json({ token: result.token, inviteUrl: result.inviteUrl })
  } catch (err: unknown) {
    const e = err as { code?: string; status?: number; message?: string }
    if (e.code === "auth/id-token-expired" || e.code === "auth/argument-error") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (e.status === 403) return NextResponse.json({ error: e.message }, { status: 403 })
    if (e.status === 404) return NextResponse.json({ error: e.message }, { status: 404 })
    console.error("[invite/create]", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
