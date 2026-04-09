import { NextRequest, NextResponse } from "next/server"
import { adminAuth } from "@/lib/firebase/admin"
import { createInviteTokenRecord } from "@/lib/server/invites"
import { Resend } from "resend"

function buildInviteEmailHtml(params: {
  inviteUrl: string
  noteTitle: string
  createdByName: string
}): string {
  const { inviteUrl, noteTitle, createdByName } = params
  return `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:480px;margin:48px auto;padding:0 24px;">
    <div style="display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;background:#facc15;border-radius:12px;margin-bottom:24px;">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/>
      </svg>
    </div>
    <h1 style="font-size:20px;font-weight:600;color:#111;margin:0 0 8px;">${createdByName} invited you to collaborate</h1>
    <p style="font-size:15px;color:#555;margin:0 0 32px;">You&rsquo;ve been invited to join &ldquo;${noteTitle}&rdquo; as an editor.</p>
    <a href="${inviteUrl}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:500;">Accept invite</a>
    <p style="font-size:12px;color:#999;margin-top:32px;">Or copy this link: ${inviteUrl}</p>
  </div>
</body>
</html>`
}

export async function POST(req: NextRequest) {
  try {
    const idToken = req.headers.get("Authorization")?.replace("Bearer ", "") ?? ""
    const decoded = await adminAuth().verifyIdToken(idToken)
    const callerName = decoded.name ?? decoded.phone_number ?? decoded.uid

    const body = await req.json()
    const { noteId, email, type } = body as {
      noteId: string
      email: string
      type: "one-time" | "permanent"
    }

    if (!noteId || !email || !type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }
    if (!email.includes("@")) {
      return NextResponse.json({ error: "Invalid email address" }, { status: 400 })
    }

    const result = await createInviteTokenRecord({
      noteId,
      callerId: decoded.uid,
      callerName,
      method: "email",
      type,
      recipientEmail: email,
    })

    const resend = new Resend(process.env.RESEND_API_KEY)
    await resend.emails.send({
      from: "Notes <noreply@resend.dev>",
      to: email,
      subject: `${callerName} invited you to "${result.noteTitle}"`,
      html: buildInviteEmailHtml({
        inviteUrl: result.inviteUrl,
        noteTitle: result.noteTitle,
        createdByName: callerName,
      }),
    })

    return NextResponse.json({ success: true })
  } catch (err: unknown) {
    const e = err as { code?: string; status?: number; message?: string }
    if (e.code === "auth/id-token-expired" || e.code === "auth/argument-error") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (e.status === 403) return NextResponse.json({ error: e.message }, { status: 403 })
    if (e.status === 404) return NextResponse.json({ error: e.message }, { status: 404 })
    console.error("[invite/email]", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
