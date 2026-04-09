"use client"

import { useEffect, useState } from "react"
import { onAuthStateChanged, User } from "firebase/auth"
import { auth } from "./client"

export function useAuthState() {
  const [user, setUser] = useState<User | null | undefined>(undefined) // undefined = loading
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u))
    return unsub
  }, [])
  return { user, loading: user === undefined }
}
