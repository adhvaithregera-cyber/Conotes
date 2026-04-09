"use client"

import { useEffect, useRef, useCallback } from "react"
import { useEditor, EditorContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Placeholder from "@tiptap/extension-placeholder"
import Link from "@tiptap/extension-link"
import { subscribeToNoteContent, saveNoteContent } from "@/lib/firestore/notes"

interface PersonalNoteEditorProps {
  noteId: string
}

export default function PersonalNoteEditor({ noteId }: PersonalNoteEditorProps) {
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isMounted = useRef(true)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: "Start writing…" }),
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
        if (!isMounted.current) return
        const json = editor.getJSON()
        const text = editor.getText()
        const lines = text.split("\n").filter(Boolean)
        const title = lines[0]?.slice(0, 60) ?? ""
        const snapshot = lines.slice(1).join(" ").slice(0, 120)
        saveNoteContent(noteId, json, title, snapshot)
      }, 1500)
    },
  })

  // Load existing content
  useEffect(() => {
    isMounted.current = true
    const unsub = subscribeToNoteContent(noteId, (content) => {
      if (!isMounted.current || !editor || editor.isDestroyed) return
      if (content?.tiptapJSON) {
        editor.commands.setContent(content.tiptapJSON, false)
      }
    })
    return () => {
      isMounted.current = false
      unsub()
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [noteId, editor])

  return (
    <EditorContent editor={editor} className="px-8 pt-4 pb-16" />
  )
}
