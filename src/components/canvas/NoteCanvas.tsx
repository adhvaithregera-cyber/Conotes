"use client"

import dynamic from "next/dynamic"

const ExcalidrawWrapper = dynamic(
  () => import("./ExcalidrawWrapper"),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex items-center justify-center" style={{ minHeight: "calc(100vh - 120px)" }}>
        <div className="w-4 h-4 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin" />
      </div>
    ),
  }
)

interface NoteCanvasProps {
  noteId: string
}

export default function NoteCanvas({ noteId }: NoteCanvasProps) {
  return <ExcalidrawWrapper noteId={noteId} />
}
