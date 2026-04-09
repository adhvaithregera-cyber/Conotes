"use client"

import { useEffect, useState } from "react"
import { subscribeToNotes } from "@/lib/firestore/notes"
import type { Note } from "@/types"

export function useNotes(uid: string | undefined) {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!uid) { setNotes([]); setLoading(false); return }
    setLoading(true)
    const unsub = subscribeToNotes(uid, (n) => {
      setNotes(n)
      setLoading(false)
    })
    return unsub
  }, [uid])

  return { notes, loading }
}
