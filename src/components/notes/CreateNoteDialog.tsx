"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { createNote } from "@/lib/firestore/notes"
import { auth } from "@/lib/firebase/client"

interface CreateNoteDialogProps {
  open: boolean
  onClose: () => void
  uid: string
  displayName: string
  photoURL: string | null
  onCreated: (noteId: string) => void
}

export default function CreateNoteDialog({
  open,
  onClose,
  uid,
  displayName,
  photoURL,
  onCreated,
}: CreateNoteDialogProps) {
  const [title, setTitle] = useState("")
  const [isCollaborative, setIsCollaborative] = useState(false)
  const [accessLevel, setAccessLevel] = useState<"invite-only" | "anyone">("invite-only")
  const [creating, setCreating] = useState(false)
  const [generatedLink, setGeneratedLink] = useState<string | null>(null)
  const [createdNoteId, setCreatedNoteId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState("")

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setTitle("")
      setIsCollaborative(false)
      setAccessLevel("invite-only")
      setGeneratedLink(null)
      setCreatedNoteId(null)
      setCopied(false)
      setError("")
    }
  }, [open])

  async function handleCreate() {
    if (!title.trim()) return
    setCreating(true)
    setError("")
    try {
      const noteId = await createNote(uid, displayName, photoURL, {
        title: title.trim(),
        isCollaborative,
      })
      setCreatedNoteId(noteId)

      if (isCollaborative && accessLevel === "anyone") {
        const idToken = await auth.currentUser?.getIdToken()
        const res = await fetch("/api/invite/create", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ noteId, method: "link", type: "permanent" }),
        })
        if (!res.ok) throw new Error("Failed to generate invite link")
        const data = await res.json()
        setGeneratedLink(data.inviteUrl)
      } else {
        onCreated(noteId)
      }
    } catch (e: unknown) {
      setError((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  async function handleCopy() {
    if (!generatedLink) return
    await navigator.clipboard.writeText(generatedLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-gray-100">
          <DialogTitle className="text-base font-semibold text-gray-900">
            New note
          </DialogTitle>
        </DialogHeader>

        <div className="px-6 py-5 space-y-4">
          {!generatedLink ? (
            <>
              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-500">Title</label>
                <Input
                  autoFocus
                  placeholder="Note title…"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleCreate() }}
                  className="h-10 border-gray-200 text-gray-800 placeholder:text-gray-300 focus-visible:ring-1 focus-visible:ring-gray-400"
                />
              </div>

              {/* Collaborative toggle */}
              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-sm font-medium text-gray-700">Collaborative</p>
                  <p className="text-xs text-gray-400 mt-0.5">Allow others to edit this note</p>
                </div>
                <button
                  role="switch"
                  aria-checked={isCollaborative}
                  onClick={() => setIsCollaborative((v) => !v)}
                  className={cn(
                    "relative w-9 h-5 rounded-full transition-colors shrink-0",
                    isCollaborative ? "bg-gray-900" : "bg-gray-200"
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform",
                      isCollaborative && "translate-x-4"
                    )}
                  />
                </button>
              </div>

              {/* Access level — only when collaborative */}
              {isCollaborative && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-gray-500">Access</p>
                  <div className="flex gap-2">
                    {([
                      ["invite-only", "Invite only"],
                      ["anyone", "Anyone with link"],
                    ] as const).map(([val, label]) => (
                      <button
                        key={val}
                        onClick={() => setAccessLevel(val)}
                        className={cn(
                          "flex-1 py-2 text-xs rounded-lg border transition-colors",
                          accessLevel === val
                            ? "bg-gray-900 text-white border-gray-900"
                            : "border-gray-200 text-gray-500 hover:border-gray-400"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400">
                    {accessLevel === "anyone"
                      ? "A permanent invite link will be generated after creation."
                      : "Invite people via email or SMS from the note after creation."}
                  </p>
                </div>
              )}

              {error && <p className="text-xs text-red-500">{error}</p>}

              <Button
                onClick={handleCreate}
                disabled={!title.trim() || creating}
                className="w-full h-9 bg-gray-900 hover:bg-gray-800 text-white text-sm font-normal"
              >
                {creating ? "Creating…" : "Create note"}
              </Button>
            </>
          ) : (
            /* Phase 2: show link */
            <div className="space-y-3">
              <p className="text-sm text-gray-600">
                Note created. Share this link with collaborators:
              </p>
              <div className="flex gap-2">
                <Input
                  value={generatedLink}
                  readOnly
                  className="text-xs text-gray-600 bg-gray-50 border-gray-200 h-9"
                />
                <Button
                  onClick={handleCopy}
                  variant="outline"
                  className="h-9 px-3 shrink-0 text-xs border-gray-200"
                >
                  {copied ? "Copied!" : "Copy"}
                </Button>
              </div>
              <Button
                onClick={() => onCreated(createdNoteId!)}
                className="w-full h-9 bg-gray-900 hover:bg-gray-800 text-white text-sm font-normal"
              >
                Go to note
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
