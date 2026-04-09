"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuthState } from "@/lib/firebase/auth"

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthState()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) router.replace("/login")
  }, [user, loading, router])

  if (loading || !user) {
    return (
      <div className="h-screen flex items-center justify-center bg-white">
        <div className="w-5 h-5 border-2 border-gray-300 border-t-gray-800 rounded-full animate-spin" />
      </div>
    )
  }
  return <>{children}</>
}
