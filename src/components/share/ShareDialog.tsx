"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { auth } from "@/lib/firebase/client"

interface ShareDialogProps {
  open: boolean
  onClose: () => void
  noteId: string
  noteTitle: string
}

type Tab = "link" | "email" | "sms"

export default function ShareDialog({ open, onClose, noteId, noteTitle }: ShareDialogProps) {
  const [tab, setTab] = useState<Tab>("link")
  const [linkType, setLinkType] = useState<"one-time" | "permanent">("permanent")
  const [generatedLink, setGeneratedLink] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState("")
  const [error, setError] = useState("")

  async function getToken(body: object): Promise<string | null> {
    const idToken = await auth.currentUser?.getIdToken()
    const res = await fetch("/api/invite/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify(body),
    })
    if (!res.ok) { const d = await res.json(); throw new Error(d.error ?? "Failed"); }
    const data = await res.json()
    return data.inviteUrl as string
  }

  async function handleGenerateLink() {
    setLoading(true); setError(""); setSuccess("")
    try {
      const url = await getToken({ noteId, method: "link", type: linkType })
      setGeneratedLink(url!)
    } catch (e: unknown) { setError((e as Error).message) }
    finally { setLoading(false) }
  }

  async function handleCopyLink() {
    await navigator.clipboard.writeText(generatedLink)
    setSuccess("Link copied!")
    setTimeout(() => setSuccess(""), 2000)
  }

  async function handleSendEmail() {
    setLoading(true); setError(""); setSuccess("")
    try {
      const idToken = await auth.currentUser?.getIdToken()
      const res = await fetch("/api/invite/email", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ noteId, email, type: "permanent" }),
      })
      if (!res.ok) { const d = await res.json(); throw new Error(d.error ?? "Failed") }
      setSuccess(`Invite sent to ${email}`); setEmail("")
    } catch (e: unknown) { setError((e as Error).message) }
    finally { setLoading(false) }
  }

  async function handleSendSms() {
    setLoading(true); setError(""); setSuccess("")
    try {
      const idToken = await auth.currentUser?.getIdToken()
      const res = await fetch("/api/invite/sms", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ noteId, phone, type: "permanent" }),
      })
      if (!res.ok) { const d = await res.json(); throw new Error(d.error ?? "Failed") }
      setSuccess(`Invite sent to ${phone}`); setPhone("")
    } catch (e: unknown) { setError((e as Error).message) }
    finally { setLoading(false) }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-gray-100">
          <DialogTitle className="text-base font-semibold text-gray-900">
            Invite to &ldquo;{noteTitle || "Untitled"}&rdquo;
          </DialogTitle>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex border-b border-gray-100">
          {([["link", "Link"], ["email", "Email"], ["sms", "Phone"]] as [Tab, string][]).map(([t, label]) => (
            <button
              key={t}
              onClick={() => { setTab(t); setSuccess(""); setError("") }}
              className={cn(
                "flex-1 py-2.5 text-sm font-medium transition-colors",
                tab === t
                  ? "text-gray-900 border-b-2 border-gray-900 -mb-px"
                  : "text-gray-400 hover:text-gray-600"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Link tab */}
          {tab === "link" && (
            <>
              <div className="flex items-center gap-2">
                {(["permanent", "one-time"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => { setLinkType(t); setGeneratedLink("") }}
                    className={cn(
                      "px-3 py-1 text-xs rounded-full border transition-colors",
                      linkType === t
                        ? "bg-gray-900 text-white border-gray-900"
                        : "border-gray-200 text-gray-500 hover:border-gray-400"
                    )}
                  >
                    {t === "permanent" ? "Reusable" : "One-time"}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400">
                {linkType === "permanent"
                  ? "Anyone with this link can join the note."
                  : "This link works once, then expires."}
              </p>
              {generatedLink ? (
                <div className="flex gap-2">
                  <Input value={generatedLink} readOnly className="text-xs text-gray-600 bg-gray-50 border-gray-200 h-9" />
                  <Button onClick={handleCopyLink} variant="outline" className="h-9 px-3 shrink-0 text-xs">
                    Copy
                  </Button>
                </div>
              ) : (
                <Button onClick={handleGenerateLink} disabled={loading} className="w-full h-9 bg-gray-900 hover:bg-gray-800 text-white text-sm">
                  {loading ? "Generating…" : "Generate link"}
                </Button>
              )}
            </>
          )}

          {/* Email tab */}
          {tab === "email" && (
            <>
              <Input
                type="email"
                placeholder="friend@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 border-gray-200 text-gray-800 placeholder:text-gray-300"
              />
              <Button
                onClick={handleSendEmail}
                disabled={!email.includes("@") || loading}
                className="w-full h-9 bg-gray-900 hover:bg-gray-800 text-white text-sm"
              >
                {loading ? "Sending…" : "Send invite"}
              </Button>
            </>
          )}

          {/* SMS tab */}
          {tab === "sms" && (
            <>
              <Input
                type="tel"
                placeholder="+1 555 000 0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 border-gray-200 text-gray-800 placeholder:text-gray-300"
              />
              <Button
                onClick={handleSendSms}
                disabled={phone.length < 8 || loading}
                className="w-full h-9 bg-gray-900 hover:bg-gray-800 text-white text-sm"
              >
                {loading ? "Sending…" : "Send invite"}
              </Button>
            </>
          )}

          {success && <p className="text-xs text-green-600 text-center">{success}</p>}
          {error && <p className="text-xs text-red-500 text-center">{error}</p>}
        </div>
      </DialogContent>
    </Dialog>
  )
}
