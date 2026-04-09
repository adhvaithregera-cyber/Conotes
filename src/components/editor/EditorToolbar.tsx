"use client"

import { Extension } from "@tiptap/core"
import TextStyle from "@tiptap/extension-text-style"
import type { Editor } from "@tiptap/react"
import { cn } from "@/lib/utils"

// FontSize Tiptap extension built on top of TextStyle
const FontSize = Extension.create({
  name: "fontSize",
  addGlobalAttributes() {
    return [
      {
        types: ["textStyle"],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) =>
              (element as HTMLElement).style.fontSize || null,
            renderHTML: (attributes) => {
              if (!attributes.fontSize) return {}
              return { style: `font-size: ${attributes.fontSize}` }
            },
          },
        },
      },
    ]
  },
})

export { FontSize, TextStyle }

const FONT_SIZES = [
  { label: "Small", value: "12px" },
  { label: "Normal", value: "16px" },
  { label: "Large", value: "20px" },
  { label: "Huge", value: "28px" },
]

interface EditorToolbarProps {
  editor: Editor | null
}

export function EditorToolbar({ editor }: EditorToolbarProps) {
  if (!editor) return null

  const currentFontSize =
    editor.getAttributes("textStyle")?.fontSize ?? "16px"

  function handleFontSize(value: string) {
    if (value === "16px") {
      editor.chain().focus().unsetMark("textStyle").run()
    } else {
      editor
        .chain()
        .focus()
        .setMark("textStyle", { fontSize: value })
        .run()
    }
  }

  return (
    <div className="flex items-center gap-1 px-8 py-1.5 border-b border-gray-100 bg-white shrink-0">
      {/* Font size */}
      <select
        value={currentFontSize}
        onChange={(e) => handleFontSize(e.target.value)}
        className="text-xs text-gray-500 bg-transparent border-0 outline-none cursor-pointer hover:text-gray-900 pr-1 py-0.5 rounded"
      >
        {FONT_SIZES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>

      <div className="w-px h-3.5 bg-gray-200 mx-0.5" />

      {/* Bold */}
      <button
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="Bold (⌘B)"
        className={cn(
          "w-6 h-6 rounded flex items-center justify-center text-xs font-bold transition-colors",
          editor.isActive("bold")
            ? "bg-gray-900 text-white"
            : "text-gray-400 hover:text-gray-900 hover:bg-gray-100"
        )}
      >
        B
      </button>

      {/* Italic */}
      <button
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="Italic (⌘I)"
        className={cn(
          "w-6 h-6 rounded flex items-center justify-center text-xs italic transition-colors",
          editor.isActive("italic")
            ? "bg-gray-900 text-white"
            : "text-gray-400 hover:text-gray-900 hover:bg-gray-100"
        )}
      >
        I
      </button>
    </div>
  )
}
