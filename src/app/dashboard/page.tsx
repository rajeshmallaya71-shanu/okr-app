'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Profile = { id: string; full_name: string; email: string; role: string; organization_id: string }
type Objective = { id: string; title: string; description: string; start_date: string; end_date: string; status: string }
type KeyResult = { id: string; title: string; progress: number; objective_id: string }

export default function DashboardPage() {
  const supabase = createClient()
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [objectives, setObjectives] = useState<Objective[]>([])
  const [keyResults, setKeyResults] = useState<KeyResult[]>([])
  const [orgName, setOrgName] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (!prof) { router.push('/onboarding'); return }
      setProfile(prof)

      const { data: org } = await supabase.from('organizations').select('name').eq('id', prof.organization_id).single()
      if (org) setOrgName(org.name)

      const { data: objs } = await supabase.from('objectives').select('*').eq('organization_id', prof.organization_id).order('created_at', { ascending: false })
      setObjectives(objs || [])

      const { data: krs } = await supabase.from('key_results').select('*').eq('organization_id', prof.organization_id)
      setKeyResults(krs || [])

      setLoading(false)
    }
    init()
  }, [])

  const signOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const avgProgress = (objId: string) => {
    const krs = keyResults.filter(k => k.objective_id === objId)
    if (!krs.length) return 0
    return Math.round(krs.reduce((a, k) => a + k.progress, 0) / krs.length)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-gray-500">Loading...</div>
    </div>
  )

  const isAdmin = profile?.role === 'org_admin' || profile?.role === 'super_admin'
  const isManager = profile?.role === 'manager' || isAdmin

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">O</span>
          </div>
          <div>
            <span className="font-semibold text-gray-900">OKR Tracker</span>
            <span className="text-gray-400 mx-2">·</span>
            <span className="text-gray-500 text-sm">{orgName}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {isAdmin && (
            <Link href="/admin" className="text-sm text-indigo-600 hover:underline font-medium">Admin panel</Link>
          )}
          <span className="text-sm text-gray-500">{profile?.full_name || profile?.email}</span>
          <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full capitalize">{profile?.role}</span>
          <button onClick={signOut} className="text-sm text-gray-400 hover:text-gray-700">Sign out</button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Objectives</h1>
            <p className="text-gray-500 mt-1">Track progress across all company goals</p>
          </div>
          {isAdmin && (
            <Link href="/objectives/new"
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition">
              + New objective
            </Link>
          )}
        </div>

        {/* Objectives list */}
        {objectives.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
            <div className="w-12 h-12 bg-gray-100 rounded-xl mx-auto mb-4 flex items-center justify-center">
              <span className="text-2xl">🎯</span>
            </div>
            <h3 className="text-gray-900 font-medium mb-2">No objectives yet</h3>
            <p className="text-gray-500 text-sm mb-4">
              {isAdmin ? 'Create your first objective to get started.' : 'Your admin will create objectives for the team.'}
            </p>
            {isAdmin && (
              <Link href="/objectives/new" className="text-indigo-600 font-medium text-sm hover:underline">
                Create objective →
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {objectives.map(obj => {
              const progress = avgProgress(obj.id)
              const krCount = keyResults.filter(k => k.objective_id === obj.id).length
              return (
                <Link key={obj.id} href={`/objectives/${obj.id}`}>
                  <div className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-md transition cursor-pointer">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 text-lg">{obj.title}</h3>
                        {obj.description && <p className="text-gray-500 text-sm mt-1">{obj.description}</p>}
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <span className={`text-xs px-2 py-1 rounded-full ${obj.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                          {obj.status}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-gray-500">{krCount} key result{krCount !== 1 ? 's' : ''}</span>
                          <span className="text-sm font-medium text-gray-900">{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div className="bg-indigo-600 h-2 rounded-full transition-all" style={{ width: `${progress}%` }}/>
                        </div>
                      </div>
                    </div>
                    {(obj.start_date || obj.end_date) && (
                      <p className="text-xs text-gray-400 mt-3">
                        {obj.start_date && `From ${obj.start_date}`}{obj.end_date && ` · Due ${obj.end_date}`}
                      </p>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
