import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore"
import { db } from "../firebase/client"
import type { User as AppUser } from "@/types"

export async function upsertUser(uid: string, data: Partial<AppUser>) {
  const ref = doc(db, "users", uid)
  const snap = await getDoc(ref)
  if (!snap.exists()) {
    await setDoc(ref, {
      ...data,
      createdAt: serverTimestamp(),
      authProviders: data.authProviders ?? [],
    })
  } else {
    // Only update mutable fields
    await setDoc(ref, {
      displayName: data.displayName,
      photoURL: data.photoURL ?? null,
      email: data.email ?? null,
    }, { merge: true })
  }
}
