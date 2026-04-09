"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAuthState } from "@/lib/firebase/auth"
import { getNoteById } from "@/lib/firestore/notes"
import PersonalNoteEditor from "@/components/editor/PersonalNoteEditor"
import CollaborativeNoteEditor from "@/components/editor/CollaborativeNoteEditor"
import NoteCanvas from "@/components/canvas/NoteCanvas"
import CollaboratorAvatars from "@/components/presence/CollaboratorAvatars"
import ShareDialog from "@/components/share/ShareDialog"
import { db } from "@/lib/firebase/client"
import { updateDoc as fsUpdateDoc, doc as fsDoc, serverTimestamp } from "firebase/firestore"
import { cn } from "@/lib/utils"
import type { Note } from "@/types"

export default function NotePage() {
  const { noteId } = useParams() as { noteId: string }
  const { user } = useAuthState()
  const router = useRouter()
  const [note, setNote] = useState<Note | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [converting, setConverting] = useState(false)
  const [mode, setMode] = useState<"text" | "canvas">("text")

  useEffect(() => {
    if (!noteId) return
    getNoteById(noteId).then((n) => {
      if (!n) { router.replace("/notes"); return }
      setNote(n)
    })
  }, [noteId, router])

  if (!user || !note) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-4 h-4 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin" />
      </div>
    )
  }

  const isMember = note.members[user.uid] !== undefined

  if (!isMember) {
    return (
      <div className="h-full flex items-center justify-center px-8 text-center">
        <div>
          <p className="text-sm text-gray-600 font-medium">You don&apos;t have access to this note.</p>
          <button onClick={() => router.push("/notes")} className="mt-3 text-sm text-gray-400 hover:text-gray-700 underline">
            Back to notes
          </button>
        </div>
      </div>
    )
  }

  async function handleConvert() {
    setConverting(true)
    await fsUpdateDoc(fsDoc(db, "notes", noteId), {
      isCollaborative: true,
      updatedAt: serverTimestamp(),
    })
    setNote((prev) => prev ? { ...prev, isCollaborative: true } : prev)
    setConverting(false)
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-2.5 border-b border-gray-100 shrink-0">
        <div className="flex items-center gap-2">
          {note.isCollaborative && (
            <CollaboratorAvatars
              noteId={noteId}
              uid={user.uid}
              displayName={user.displayName ?? "User"}
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* Canvas toggle */}
          <button
            onClick={() => setMode((m) => m === "text" ? "canvas" : "text")}
            className={cn(
              "flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg transition-colors",
              mode === "canvas"
                ? "bg-gray-900 text-white"
                : "text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            )}
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
            </svg>
            {mode === "canvas" ? "Text" : "Canvas"}
          </button>

          {!note.isCollaborative && note.ownerId === user.uid && (
            <button
              onClick={handleConvert}
              disabled={converting}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              {converting ? "Enabling…" : "Collaborate"}
            </button>
          )}
          {note.isCollaborative && (
            <button
              onClick={() => setShareOpen(true)}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
              Share
            </button>
          )}
        </div>
      </div>

      {/* Editor / Canvas */}
      <div className="flex-1 overflow-y-auto">
        {mode === "canvas" ? (
          <NoteCanvas noteId={noteId} />
        ) : note.isCollaborative ? (
          <CollaborativeNoteEditor
            noteId={noteId}
            uid={user.uid}
            displayName={user.displayName ?? "User"}
          />
        ) : (
          <PersonalNoteEditor noteId={noteId} />
        )}
      </div>

      <ShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        noteId={noteId}
        noteTitle={note.title}
      />
    </div>
  )
}
