"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAuthState } from "@/lib/firebase/auth"
import { getInviteToken } from "@/lib/firestore/invites"
import { auth } from "@/lib/firebase/client"
import { Button } from "@/components/ui/button"
import type { InviteToken } from "@/types"

function isTokenValid(t: InviteToken): boolean {
  if (t.isRevoked) return false
  if (t.expiresAt !== null && t.expiresAt < Date.now()) return false
  if (t.type === "one-time" && t.usedAt !== null) return false
  return true
}

export default function InvitePage() {
  const { token } = useParams() as { token: string }
  const router = useRouter()
  const { user, loading: authLoading } = useAuthState()

  const [tokenData, setTokenData] = useState<InviteToken | null | "not-found">(null)
  const [tokenLoading, setTokenLoading] = useState(true)
  const [accepting, setAccepting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!token) return
    getInviteToken(token).then((t) => {
      setTokenData(t ?? "not-found")
      setTokenLoading(false)
    })
  }, [token])

  async function handleAccept() {
    setAccepting(true)
    setError("")
    try {
      const idToken = await auth.currentUser!.getIdToken()
      const res = await fetch("/api/invite/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ token }),
      })
      const data = await res.json()
      if (res.ok) {
        router.replace(`/notes/${data.noteId}`)
      } else {
        setError(data.error ?? "Failed to accept invite")
        setAccepting(false)
      }
    } catch {
      setError("Something went wrong. Please try again.")
      setAccepting(false)
    }
  }

  // Loading token
  if (tokenLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-4 h-4 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin" />
      </div>
    )
  }

  // Token not found
  if (tokenData === "not-found" || tokenData === null) {
    return <InvalidInvite />
  }

  // Token invalid (expired, used, revoked)
  if (!isTokenValid(tokenData)) {
    return <InvalidInvite />
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-yellow-400 rounded-xl mb-4">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-gray-900 mb-1">
            &ldquo;{tokenData.noteTitle || "Untitled"}&rdquo;
          </h1>
          <p className="text-sm text-gray-400">
            <span className="text-gray-600 font-medium">{tokenData.createdByName}</span> invited you to collaborate on this note.
          </p>
        </div>

        {/* Auth loading */}
        {authLoading ? (
          <div className="flex justify-center py-4">
            <div className="w-4 h-4 border-2 border-gray-200 border-t-gray-500 rounded-full animate-spin" />
          </div>
        ) : user ? (
          /* Signed in — show accept button */
          <div className="space-y-3">
            <Button
              onClick={handleAccept}
              disabled={accepting}
              className="w-full h-11 bg-gray-900 hover:bg-gray-800 text-white font-normal"
            >
              {accepting ? "Joining…" : "Accept invite"}
            </Button>
            <p className="text-xs text-gray-400 text-center">
              Joining as <span className="text-gray-600">{user.displayName ?? user.email}</span>
            </p>
          </div>
        ) : (
          /* Not signed in — prompt login */
          <div className="space-y-3">
            <Button
              onClick={() => router.push(`/login?redirect=/invite/${token}`)}
              className="w-full h-11 bg-gray-900 hover:bg-gray-800 text-white font-normal"
            >
              Sign in to accept
            </Button>
          </div>
        )}

        {error && <p className="text-xs text-red-500 text-center mt-3">{error}</p>}
      </div>
    </div>
  )
}

function InvalidInvite() {
  const router = useRouter()
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-gray-100 rounded-xl mb-4">
          <svg className="w-6 h-6 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="15" y1="9" x2="9" y2="15"/>
            <line x1="9" y1="9" x2="15" y2="15"/>
          </svg>
        </div>
        <h1 className="text-base font-semibold text-gray-900 mb-1">This invite is no longer valid</h1>
        <p className="text-sm text-gray-400 mb-6">It may have expired, already been used, or been revoked.</p>
        <button
          onClick={() => router.push("/notes")}
          className="text-sm text-gray-400 hover:text-gray-700 underline underline-offset-2"
        >
          Go to Notes
        </button>
      </div>
    </div>
  )
}
