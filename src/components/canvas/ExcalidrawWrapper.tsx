"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Excalidraw } from "@excalidraw/excalidraw"
import "@excalidraw/excalidraw/index.css"
import { subscribeToCanvasData, saveCanvasData } from "@/lib/firestore/canvas"

interface ExcalidrawWrapperProps {
  noteId: string
}

export default function ExcalidrawWrapper({ noteId }: ExcalidrawWrapperProps) {
  const [initialData, setInitialData] = useState<{
    elements: readonly object[]
    appState: Record<string, unknown>
  } | null>(null)
  const [loaded, setLoaded] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isMounted = useRef(true)

  useEffect(() => {
    isMounted.current = true
    let didLoad = false

    const unsub = subscribeToCanvasData(noteId, (data) => {
      if (!isMounted.current || didLoad) return
      didLoad = true
      setInitialData({
        elements: (data?.elements as readonly object[]) ?? [],
        appState: (data?.appState as Record<string, unknown>) ?? {},
      })
      setLoaded(true)
    })

    // Show empty canvas if no data after 2s
    const timeout = setTimeout(() => {
      if (!didLoad && isMounted.current) {
        didLoad = true
        setLoaded(true)
      }
    }, 2000)

    return () => {
      isMounted.current = false
      unsub()
      clearTimeout(timeout)
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [noteId])

  const handleChange = useCallback(
    (elements: readonly object[], appState: Record<string, unknown>) => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        if (!isMounted.current) return
        saveCanvasData(noteId, [...elements], {
          viewBackgroundColor: appState.viewBackgroundColor,
          currentItemStrokeColor: appState.currentItemStrokeColor,
          currentItemFontFamily: appState.currentItemFontFamily,
        })
      }, 1500)
    },
    [noteId]
  )

  if (!loaded) {
    return (
      <div className="flex-1 flex items-center justify-center" style={{ minHeight: "calc(100vh - 120px)" }}>
        <div className="w-4 h-4 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div style={{ width: "100%", minHeight: "calc(100vh - 120px)" }}>
      <Excalidraw
        initialData={initialData ?? undefined}
        onChange={handleChange as Parameters<typeof Excalidraw>[0]["onChange"]}
        UIOptions={{
          canvasActions: {
            saveToActiveFile: false,
            loadScene: false,
            export: false,
            toggleTheme: false,
          },
        }}
      />
    </div>
  )
}
