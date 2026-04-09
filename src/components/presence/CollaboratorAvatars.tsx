"use client"

import { useEffect, useState } from "react"
import { ref, onValue, set, onDisconnect, serverTimestamp } from "firebase/database"
import { rtdb } from "@/lib/firebase/client"
import { colorFromUid } from "@/lib/utils/colors"

interface Collaborator {
  uid: string
  name: string
  color: string
}

interface CollaboratorAvatarsProps {
  noteId: string
  uid: string
  displayName: string
}

export default function CollaboratorAvatars({ noteId, uid, displayName }: CollaboratorAvatarsProps) {
  const [others, setOthers] = useState<Collaborator[]>([])

  useEffect(() => {
    const presenceRef = ref(rtdb, `presence/${noteId}/${uid}`)
    set(presenceRef, { name: displayName, color: colorFromUid(uid), online: true })
    onDisconnect(presenceRef).remove()

    const roomRef = ref(rtdb, `presence/${noteId}`)
    const unsub = onValue(roomRef, (snap) => {
      const data = snap.val() as Record<string, { name: string; color: string }> | null
      if (!data) { setOthers([]); return }
      setOthers(
        Object.entries(data)
          .filter(([id]) => id !== uid)
          .map(([id, val]) => ({ uid: id, name: val.name, color: val.color }))
      )
    })

    return () => {
      unsub()
      set(presenceRef, null)
    }
  }, [noteId, uid, displayName])

  if (others.length === 0) return null

  return (
    <div className="flex items-center -space-x-1.5">
      {others.slice(0, 4).map((c) => (
        <div
          key={c.uid}
          className="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-white text-[10px] font-medium"
          style={{ backgroundColor: c.color }}
          title={c.name}
        >
          {c.name.charAt(0).toUpperCase()}
        </div>
      ))}
      {others.length > 4 && (
        <div className="w-6 h-6 rounded-full border-2 border-white bg-gray-200 flex items-center justify-center text-gray-600 text-[10px] font-medium">
          +{others.length - 4}
        </div>
      )}
    </div>
  )
}
