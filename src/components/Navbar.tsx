'use client'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface NavbarProps {
  userEmail?: string
  role?: string
  orgName?: string
}

export default function Navbar({ userEmail, role, orgName }: NavbarProps) {
  const supabase = createClient()
  const router = useRouter()

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  return (
    <nav className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-bold">O</span>
          </div>
          <span className="font-semibold text-gray-900">OKR Tracker</span>
        </Link>
        {orgName && <span className="text-sm text-gray-400 border-l border-gray-200 pl-6">{orgName}</span>}
        <div className="flex items-center gap-4 ml-4">
          <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">Dashboard</Link>
          {(role === 'org_admin' || role === 'super_admin' || role === 'manager') && (
            <Link href="/objectives/new" className="text-sm text-gray-600 hover:text-gray-900">+ New Objective</Link>
          )}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm font-medium text-gray-700">{userEmail}</p>
          <p className="text-xs text-gray-400 capitalize">{role?.replace('_', ' ')}</p>
        </div>
        <button
          onClick={handleSignOut}
          className="text-sm text-gray-500 hover:text-gray-800 border border-gray-200 rounded-lg px-3 py-1.5 transition"
        >
          Sign out
        </button>
      </div>
    </nav>
  )
}
