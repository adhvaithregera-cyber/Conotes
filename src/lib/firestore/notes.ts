import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  onSnapshot, query, where, orderBy, serverTimestamp,
  getDoc, setDoc, Timestamp,
} from "firebase/firestore"
import { db } from "../firebase/client"
import type { Note, NoteContent } from "@/types"

function toNote(id: string, data: Record<string, unknown>): Note {
  return {
    id,
    title: (data.title as string) ?? "",
    contentSnapshot: (data.contentSnapshot as string) ?? "",
    isCollaborative: (data.isCollaborative as boolean) ?? false,
    ownerId: (data.ownerId as string) ?? "",
    members: (data.members as Note["members"]) ?? {},
    createdAt: (data.createdAt as Timestamp)?.toMillis() ?? Date.now(),
    updatedAt: (data.updatedAt as Timestamp)?.toMillis() ?? Date.now(),
    isPinned: (data.isPinned as boolean) ?? false,
    isArchived: (data.isArchived as boolean) ?? false,
  }
}

export function subscribeToNotes(uid: string, callback: (notes: Note[]) => void) {
  const q = query(
    collection(db, "notes"),
    where(`members.${uid}.role`, "in", ["owner", "editor"]),
    orderBy("updatedAt", "desc")
  )
  return onSnapshot(q, (snap) => {
    const notes = snap.docs
      .map((d) => toNote(d.id, d.data() as Record<string, unknown>))
      .filter((n) => !n.isArchived)
    callback(notes)
  })
}

export async function createNote(
  uid: string,
  displayName: string,
  photoURL: string | null,
  options?: { title?: string; isCollaborative?: boolean }
): Promise<string> {
  const ref = await addDoc(collection(db, "notes"), {
    title: options?.title ?? "",
    contentSnapshot: "",
    isCollaborative: options?.isCollaborative ?? false,
    ownerId: uid,
    members: {
      [uid]: { role: "owner", displayName, photoURL, joinedAt: serverTimestamp() },
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    isPinned: false,
    isArchived: false,
  })
  return ref.id
}

export async function updateNoteTitle(noteId: string, title: string, snapshot: string) {
  await updateDoc(doc(db, "notes", noteId), {
    title,
    contentSnapshot: snapshot,
    updatedAt: serverTimestamp(),
  })
}

export async function togglePin(noteId: string, isPinned: boolean) {
  await updateDoc(doc(db, "notes", noteId), { isPinned: !isPinned })
}

export async function archiveNote(noteId: string) {
  await updateDoc(doc(db, "notes", noteId), { isArchived: true, updatedAt: serverTimestamp() })
}

export async function deleteNote(noteId: string) {
  await deleteDoc(doc(db, "notes", noteId))
}

export async function getNoteById(noteId: string): Promise<Note | null> {
  const snap = await getDoc(doc(db, "notes", noteId))
  if (!snap.exists()) return null
  return toNote(snap.id, snap.data() as Record<string, unknown>)
}

// Personal note content
export function subscribeToNoteContent(noteId: string, callback: (content: NoteContent | null) => void) {
  return onSnapshot(doc(db, "notes", noteId, "content", "body"), (snap) => {
    if (!snap.exists()) { callback(null); return }
    const data = snap.data() as Record<string, unknown>
    callback({
      tiptapJSON: (data.tiptapJSON as object) ?? null,
      updatedAt: (data.updatedAt as Timestamp)?.toMillis() ?? Date.now(),
    })
  })
}

export async function saveNoteContent(noteId: string, tiptapJSON: object, title: string, snapshot: string) {
  await setDoc(doc(db, "notes", noteId, "content", "body"), {
    tiptapJSON,
    updatedAt: serverTimestamp(),
  })
  await updateDoc(doc(db, "notes", noteId), {
    title,
    contentSnapshot: snapshot,
    updatedAt: serverTimestamp(),
  })
}
