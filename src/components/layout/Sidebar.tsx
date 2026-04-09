"use client"

import { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { signOut } from "firebase/auth"
import { auth } from "@/lib/firebase/client"
import { togglePin, archiveNote } from "@/lib/firestore/notes"
import CreateNoteDialog from "@/components/notes/CreateNoteDialog"
import { useNotes } from "@/lib/hooks/useNotes"
import { formatRelativeTime } from "@/lib/utils/time"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { Note } from "@/types"
import { cn } from "@/lib/utils"

interface SidebarProps {
  uid: string
  displayName: string
  photoURL: string | null
  onClose?: () => void
}

export default function Sidebar({ uid, displayName, photoURL, onClose }: SidebarProps) {
  const router = useRouter()
  const params = useParams()
  const activeNoteId = params?.noteId as string | undefined
  const { notes, loading } = useNotes(uid)
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)

  const filtered = notes.filter((n) =>
    n.title.toLowerCase().includes(search.toLowerCase()) ||
    n.contentSnapshot.toLowerCase().includes(search.toLowerCase())
  )

  const pinned = filtered.filter((n) => n.isPinned)
  const regular = filtered.filter((n) => !n.isPinned)

  function handleNew() {
    setDialogOpen(true)
  }

  function handleNoteCreated(noteId: string) {
    setDialogOpen(false)
    router.push(`/notes/${noteId}`)
    onClose?.()
  }

  async function handlePin(e: React.MouseEvent, note: Note) {
    e.stopPropagation()
    await togglePin(note.id, note.isPinned)
  }

  async function handleArchive(e: React.MouseEvent, note: Note) {
    e.stopPropagation()
    await archiveNote(note.id)
    if (activeNoteId === note.id) router.push("/notes")
  }

  function NoteItem({ note }: { note: Note }) {
    const isActive = note.id === activeNoteId
    return (
      <div
        onClick={() => { router.push(`/notes/${note.id}`); onClose?.() }}
        className={cn(
          "group px-4 py-3 cursor-pointer border-b border-gray-100 hover:bg-gray-50 transition-colors",
          isActive && "bg-yellow-50 border-l-2 border-l-yellow-400"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {note.title || "Untitled"}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs text-gray-400 shrink-0">{formatRelativeTime(note.updatedAt)}</span>
              {note.contentSnapshot && (
                <>
                  <span className="text-xs text-gray-300">·</span>
                  <span className="text-xs text-gray-400 truncate">{note.contentSnapshot}</span>
                </>
              )}
            </div>
            {note.isCollaborative && (
              <span className="inline-flex items-center gap-1 mt-1 text-xs text-blue-500">
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
                shared
              </span>
            )}
          </div>
          <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 shrink-0">
            <button
              onClick={(e) => handlePin(e, note)}
              className="p-1 rounded hover:bg-gray-200 text-gray-400 hover:text-gray-700"
              title={note.isPinned ? "Unpin" : "Pin"}
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill={note.isPinned ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
            </button>
            <button
              onClick={(e) => handleArchive(e, note)}
              className="p-1 rounded hover:bg-gray-200 text-gray-400 hover:text-red-500"
              title="Delete"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-100">
      {/* Header */}
      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center justify-between mb-3">
          <span className="text-base font-semibold text-gray-900">Notes</span>
          <button
            onClick={handleNew}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors"
            title="New note (⌘N)"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <svg className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            className="w-full h-8 pl-8 pr-3 text-sm bg-gray-100 rounded-lg border-0 outline-none placeholder:text-gray-400 text-gray-700"
          />
        </div>
      </div>

      {/* Notes list */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-px mt-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="px-4 py-3 border-b border-gray-100">
                <div className="h-3 bg-gray-100 rounded w-3/4 mb-2 animate-pulse" />
                <div className="h-2.5 bg-gray-100 rounded w-1/2 animate-pulse" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 px-4">
            <p className="text-sm text-gray-400 text-center">
              {search ? "No notes match your search" : "No notes yet. Tap ✏ to start."}
            </p>
          </div>
        ) : (
          <>
            {pinned.length > 0 && (
              <>
                <p className="px-4 pt-3 pb-1 text-xs font-medium text-gray-400 uppercase tracking-wide">Pinned</p>
                {pinned.map((n) => <NoteItem key={n.id} note={n} />)}
                {regular.length > 0 && <p className="px-4 pt-3 pb-1 text-xs font-medium text-gray-400 uppercase tracking-wide">Notes</p>}
              </>
            )}
            {regular.map((n) => <NoteItem key={n.id} note={n} />)}
          </>
        )}
      </div>

      <CreateNoteDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        uid={uid}
        displayName={displayName}
        photoURL={photoURL}
        onCreated={handleNoteCreated}
      />

      {/* Footer */}
      <div className="p-3 border-t border-gray-100">
        <button
          onClick={() => router.push("/account")}
          className="flex items-center gap-2.5 w-full p-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
        >
          <Avatar className="w-7 h-7">
            <AvatarImage src={photoURL ?? ""} />
            <AvatarFallback className="bg-yellow-100 text-yellow-800 text-xs">
              {displayName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm text-gray-600 truncate">{displayName}</span>
        </button>
      </div>
    </div>
  )
}
