"use client"

import { useRouter } from "next/navigation"
import { signOut } from "firebase/auth"
import { auth } from "@/lib/firebase/client"
import { useAuthState } from "@/lib/firebase/auth"
import AuthGuard from "@/components/auth/AuthGuard"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"

function AccountPageInner() {
  const { user } = useAuthState()
  const router = useRouter()

  if (!user) return null

  async function handleSignOut() {
    await signOut(auth)
    router.replace("/login")
  }

  const initial = (user.displayName ?? user.email ?? "U").charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Back */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Back
        </button>

        {/* Avatar + name */}
        <div className="flex flex-col items-center gap-3 py-6">
          <Avatar className="w-16 h-16">
            <AvatarImage src={user.photoURL ?? ""} />
            <AvatarFallback className="bg-yellow-100 text-yellow-800 text-xl font-medium">
              {initial}
            </AvatarFallback>
          </Avatar>
          <div className="text-center">
            <p className="text-base font-semibold text-gray-900">
              {user.displayName ?? "User"}
            </p>
            {user.email && (
              <p className="text-sm text-gray-400 mt-0.5">{user.email}</p>
            )}
            {!user.email && user.phoneNumber && (
              <p className="text-sm text-gray-400 mt-0.5">{user.phoneNumber}</p>
            )}
          </div>
        </div>

        {/* Sign out */}
        <Button
          onClick={handleSignOut}
          variant="outline"
          className="w-full h-11 border-gray-200 text-gray-700 font-normal hover:bg-gray-50"
        >
          Sign out
        </Button>
      </div>
    </div>
  )
}

export default function AccountPage() {
  return (
    <AuthGuard>
      <AccountPageInner />
    </AuthGuard>
  )
}
