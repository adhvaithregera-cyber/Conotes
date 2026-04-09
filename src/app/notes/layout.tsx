"use client"

import { useState } from "react"
import AuthGuard from "@/components/auth/AuthGuard"
import Sidebar from "@/components/layout/Sidebar"
import { useAuthState } from "@/lib/firebase/auth"

function NotesLayoutInner({ children }: { children: React.ReactNode }) {
  const { user } = useAuthState()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!user) return null

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden md:block w-64 shrink-0 border-r border-gray-100">
        <Sidebar
          uid={user.uid}
          displayName={user.displayName ?? "User"}
          photoURL={user.photoURL}
        />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/30" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-50 w-72 bg-white h-full shadow-xl">
            <Sidebar
              uid={user.uid}
              displayName={user.displayName ?? "User"}
              photoURL={user.photoURL}
              onClose={() => setSidebarOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <div className="md:hidden flex items-center px-4 h-12 border-b border-gray-100 shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="p-1 text-gray-500">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-hidden">{children}</div>
      </main>
    </div>
  )
}

export default function NotesLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <NotesLayoutInner>{children}</NotesLayoutInner>
    </AuthGuard>
  )
}
