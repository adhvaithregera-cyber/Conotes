"use client"

import { useEffect, useRef, useCallback } from "react"
import { useEditor, EditorContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Placeholder from "@tiptap/extension-placeholder"
import Link from "@tiptap/extension-link"
import { subscribeToNoteContent, saveNoteContent } from "@/lib/firestore/notes"
import { EditorToolbar, FontSize, TextStyle } from "./EditorToolbar"

interface PersonalNoteEditorProps {
  noteId: string
}

export default function PersonalNoteEditor({ noteId }: PersonalNoteEditorProps) {
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isMounted = useRef(true)
  const pendingSaveRef = useRef<{ json: object; title: string; snapshot: string } | null>(null)

  const editor = useEditor({
    extensions: [
      StarterKit,
      TextStyle,
      FontSize,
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
      const json = editor.getJSON()
      const text = editor.getText()
      const lines = text.split("\n").filter(Boolean)
      const title = lines[0]?.slice(0, 60) ?? ""
      const snapshot = lines.slice(1).join(" ").slice(0, 120)

      // Always keep pending ref fresh for beforeunload
      pendingSaveRef.current = { json, title, snapshot }

      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        if (!isMounted.current) return
        saveNoteContent(noteId, json, title, snapshot)
        pendingSaveRef.current = null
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

  // Tab-close persistence via sendBeacon
  useEffect(() => {
    function handleBeforeUnload() {
      if (!pendingSaveRef.current) return
      const { json, title, snapshot } = pendingSaveRef.current
      navigator.sendBeacon(
        "/api/notes/save",
        new Blob(
          [JSON.stringify({ noteId, tiptapJSON: json, title, snapshot })],
          { type: "application/json" }
        )
      )
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [noteId])

  return (
    <div className="flex flex-col h-full">
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} className="px-8 pt-4 pb-16 flex-1 overflow-y-auto" />
    </div>
  )
}
