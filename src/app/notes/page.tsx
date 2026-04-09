export default function NotesPage() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-8 select-none">
      <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center mb-4">
        <svg className="w-5 h-5 text-yellow-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
      </div>
      <p className="text-sm font-medium text-gray-500">Select a note or create a new one</p>
      <p className="text-xs text-gray-300 mt-1">Press ✏ in the sidebar to start</p>
    </div>
  )
}
