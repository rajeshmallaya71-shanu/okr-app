'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function OnboardingPage() {
  const supabase = createClient()
  const router = useRouter()
  const [orgName, setOrgName] = useState('')
  const [fullName, setFullName] = useState('')
  const [joining, setJoining] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const createOrg = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    const slug = orgName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
    const { data: org, error: orgError } = await supabase
      .from('organizations').insert({ name: orgName, slug }).select().single()
    if (orgError) { setError(orgError.message); setLoading(false); return }

    const { error: profileError } = await supabase.from('profiles').upsert({
  id: user.id,
  organization_id: org.id,
  full_name: fullName || user.email,
  email: user.email,
  role: 'org_admin'
}, { onConflict: 'id' })
    if (profileError) { setError(profileError.message); setLoading(false); return }
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome!</h1>
        <p className="text-gray-500 mb-8">Let's set up your organization to get started.</p>

        <div className="flex gap-2 mb-8">
          <button onClick={() => setJoining(false)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${!joining ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
            Create organization
          </button>
          <button onClick={() => setJoining(true)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${joining ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
            Join existing
          </button>
        </div>

        {!joining ? (
          <form onSubmit={createOrg} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your name</label>
              <input value={fullName} onChange={e => setFullName(e.target.value)} required
                placeholder="e.g. Rahul Sharma"
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Organization name</label>
              <input value={orgName} onChange={e => setOrgName(e.target.value)} required
                placeholder="e.g. Acme Corp"
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button type="submit" disabled={loading}
              className="w-full bg-indigo-600 text-white rounded-lg px-4 py-3 font-medium hover:bg-indigo-700 transition disabled:opacity-50">
              {loading ? 'Setting up...' : 'Create organization'}
            </button>
          </form>
        ) : (
          <div className="text-center text-gray-500 py-8">
            <p>Ask your Org Admin to invite you.</p>
            <p className="text-sm mt-2">They can add your email from the Admin panel.</p>
          </div>
        )}
      </div>
    </div>
  )
}
