"use client"

import { useEffect, useRef, useState } from "react"
import { useEditor, EditorContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Collaboration from "@tiptap/extension-collaboration"
import CollaborationCursor from "@tiptap/extension-collaboration-cursor"
import Placeholder from "@tiptap/extension-placeholder"
import Link from "@tiptap/extension-link"
import * as Y from "yjs"
import { FireProvider } from "y-fire"
import { db } from "@/lib/firebase/client"
import { colorFromUid } from "@/lib/utils/colors"
import { updateNoteTitle } from "@/lib/firestore/notes"
import { EditorToolbar, FontSize, TextStyle } from "./EditorToolbar"

interface CollaborativeNoteEditorProps {
  noteId: string
  uid: string
  displayName: string
}

export default function CollaborativeNoteEditor({ noteId, uid, displayName }: CollaborativeNoteEditorProps) {
  const ydocRef = useRef<Y.Doc | null>(null)
  const providerRef = useRef<FireProvider | null>(null)
  const [synced, setSynced] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  if (!ydocRef.current) {
    ydocRef.current = new Y.Doc()
  }

  useEffect(() => {
    const ydoc = ydocRef.current!
    const provider = new FireProvider({ firebaseApp: db.app, path: `collab-notes/${noteId}`, ydoc })
    providerRef.current = provider

    provider.on("synced", () => setSynced(true))

    return () => {
      provider.destroy()
      providerRef.current = null
    }
  }, [noteId])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ history: false }),
      TextStyle,
      FontSize,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: "Start writing…" }),
      Collaboration.configure({ document: ydocRef.current! }),
      CollaborationCursor.configure({
        provider: providerRef.current,
        user: { name: displayName, color: colorFromUid(uid) },
      }),
    ],
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "prose prose-sm max-w-none outline-none min-h-[calc(100vh-160px)] text-gray-800 leading-relaxed",
      },
    },
    onUpdate: ({ editor }) => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        const text = editor.getText()
        const lines = text.split("\n").filter(Boolean)
        const title = lines[0]?.slice(0, 60) ?? ""
        const snapshot = lines.slice(1).join(" ").slice(0, 120)
        updateNoteTitle(noteId, title, snapshot)
      }, 2000)
    },
  }, [synced])

  return (
    <div className="flex flex-col h-full relative">
      {!synced && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
          <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
        </div>
      )}
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} className="px-8 pt-4 pb-16 flex-1 overflow-y-auto" />
    </div>
  )
}
