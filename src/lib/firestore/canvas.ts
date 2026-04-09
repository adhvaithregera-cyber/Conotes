import { doc, setDoc, onSnapshot, serverTimestamp, Timestamp } from "firebase/firestore"
import { db } from "../firebase/client"
import type { CanvasData } from "@/types"

export function subscribeToCanvasData(
  noteId: string,
  callback: (data: CanvasData | null) => void
): () => void {
  return onSnapshot(doc(db, "notes", noteId, "canvas", "data"), (snap) => {
    if (!snap.exists()) { callback(null); return }
    const d = snap.data() as Record<string, unknown>
    callback({
      elements: (d.elements as unknown[]) ?? [],
      appState: d.appState ?? {},
      updatedAt: (d.updatedAt as Timestamp)?.toMillis() ?? Date.now(),
    })
  })
}

export async function saveCanvasData(
  noteId: string,
  elements: unknown[],
  appState: unknown
): Promise<void> {
  await setDoc(doc(db, "notes", noteId, "canvas", "data"), {
    elements,
    appState,
    updatedAt: serverTimestamp(),
  })
}
