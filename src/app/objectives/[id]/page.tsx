'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

type Profile = { id: string; role: string; organization_id: string }
type KeyResult = { id: string; title: string; description: string; progress: number; start_date: string; end_date: string }
type Initiative = { id: string; title: string; progress: number; key_result_id: string }

export default function ObjectiveDetailPage() {
  const supabase = createClient()
  const router = useRouter()
  const params = useParams()
  const objId = params.id as string

  const [profile, setProfile] = useState<Profile | null>(null)
  const [objective, setObjective] = useState<any>(null)
  const [keyResults, setKeyResults] = useState<KeyResult[]>([])
  const [initiatives, setInitiatives] = useState<Initiative[]>([])
  const [loading, setLoading] = useState(true)

  // New KR form
  const [showKRForm, setShowKRForm] = useState(false)
  const [krTitle, setKrTitle] = useState('')
  const [krDesc, setKrDesc] = useState('')
  const [krStart, setKrStart] = useState('')
  const [krEnd, setKrEnd] = useState('')
  const [krSaving, setKrSaving] = useState(false)

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (!prof) { router.push('/onboarding'); return }
      setProfile(prof)

      const { data: obj } = await supabase.from('objectives').select('*').eq('id', objId).single()
      setObjective(obj)

      const { data: krs } = await supabase.from('key_results').select('*').eq('objective_id', objId).order('created_at')
      setKeyResults(krs || [])

      const krIds = (krs || []).map((k: KeyResult) => k.id)
      if (krIds.length > 0) {
        const { data: inits } = await supabase.from('initiatives').select('*').in('key_result_id', krIds)
        setInitiatives(inits || [])
      }
      setLoading(false)
    }
    init()
  }, [objId])

  const addKR = async (e: React.FormEvent) => {
    e.preventDefault()
    setKrSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase.from('key_results').insert({
      title: krTitle, description: krDesc, start_date: krStart || null, end_date: krEnd || null,
      objective_id: objId, organization_id: profile!.organization_id, owner_id: user!.id, progress: 0
    }).select().single()
    if (!error && data) {
      setKeyResults(prev => [...prev, data])
      setKrTitle(''); setKrDesc(''); setKrStart(''); setKrEnd('')
      setShowKRForm(false)
    }
    setKrSaving(false)
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="text-gray-500">Loading...</div></div>

  const isAdmin = profile?.role === 'org_admin' || profile?.role === 'super_admin'
  const isManager = profile?.role === 'manager' || isAdmin
  const overallProgress = keyResults.length ? Math.round(keyResults.reduce((a, k) => a + k.progress, 0) / keyResults.length) : 0

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-4">
        <Link href="/dashboard" className="text-gray-400 hover:text-gray-700">← Dashboard</Link>
        <span className="text-gray-300">/</span>
        <span className="font-medium text-gray-900 truncate">{objective?.title}</span>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Objective header */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">{objective?.title}</h1>
              {objective?.description && <p className="text-gray-500 mt-2">{objective.description}</p>}
              {(objective?.start_date || objective?.end_date) && (
                <p className="text-sm text-gray-400 mt-2">
                  {objective?.start_date && `From ${objective.start_date}`}{objective?.end_date && ` · Due ${objective.end_date}`}
                </p>
              )}
            </div>
            <div className="ml-6 text-right">
              <div className="text-3xl font-bold text-indigo-600">{overallProgress}%</div>
              <div className="text-xs text-gray-400 mt-1">overall progress</div>
            </div>
          </div>
          <div className="mt-4 w-full bg-gray-100 rounded-full h-3">
            <div className="bg-indigo-600 h-3 rounded-full transition-all" style={{ width: `${overallProgress}%` }}/>
          </div>
        </div>

        {/* Key Results */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Key Results</h2>
          {isManager && (
            <button onClick={() => setShowKRForm(!showKRForm)}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition">
              + Add key result
            </button>
          )}
        </div>

        {showKRForm && (
          <form onSubmit={addKR} className="bg-white rounded-xl border border-indigo-200 p-6 mb-4 space-y-4">
            <h3 className="font-medium text-gray-900">New Key Result</h3>
            <input value={krTitle} onChange={e => setKrTitle(e.target.value)} required placeholder="Key result title"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            <textarea value={krDesc} onChange={e => setKrDesc(e.target.value)} rows={2} placeholder="Description (optional)"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            <div className="grid grid-cols-2 gap-4">
              <input type="date" value={krStart} onChange={e => setKrStart(e.target.value)}
                className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
              <input type="date" value={krEnd} onChange={e => setKrEnd(e.target.value)}
                className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={krSaving}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition disabled:opacity-50">
                {krSaving ? 'Saving...' : 'Save key result'}
              </button>
              <button type="button" onClick={() => setShowKRForm(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 text-sm hover:bg-gray-50">
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {keyResults.length === 0 && !showKRForm && (
            <div className="text-center py-10 bg-white rounded-2xl border border-gray-200 text-gray-400">
              No key results yet. {isManager ? 'Add one above.' : 'Your manager will add key results.'}
            </div>
          )}
          {keyResults.map(kr => (
            <Link key={kr.id} href={`/keyresults/${kr.id}`}>
              <div className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{kr.title}</h3>
                    {kr.description && <p className="text-sm text-gray-500 mt-1">{kr.description}</p>}
                  </div>
                  <span className="ml-4 text-lg font-semibold text-indigo-600">{kr.progress}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div className="bg-indigo-500 h-2 rounded-full transition-all" style={{ width: `${kr.progress}%` }}/>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-gray-400">
                    {initiatives.filter(i => i.key_result_id === kr.id).length} initiative(s)
                  </span>
                  {(kr.start_date || kr.end_date) && (
                    <span className="text-xs text-gray-400">
                      {kr.end_date && `Due ${kr.end_date}`}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
