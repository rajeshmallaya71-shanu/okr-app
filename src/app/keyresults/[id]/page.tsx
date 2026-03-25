'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

type Profile = { id: string; role: string; organization_id: string }
type Initiative = { id: string; title: string; description: string; progress: number; start_date: string; end_date: string }
type Action = { id: string; title: string; progress: number; initiative_id: string; due_date: string }

export default function KeyResultPage() {
  const supabase = createClient()
  const router = useRouter()
  const params = useParams()
  const krId = params.id as string

  const [profile, setProfile] = useState<Profile | null>(null)
  const [kr, setKr] = useState<any>(null)
  const [objective, setObjective] = useState<any>(null)
  const [initiatives, setInitiatives] = useState<Initiative[]>([])
  const [actions, setActions] = useState<Action[]>([])
  const [loading, setLoading] = useState(true)

  const [showInitForm, setShowInitForm] = useState(false)
  const [initTitle, setInitTitle] = useState('')
  const [initDesc, setInitDesc] = useState('')
  const [initStart, setInitStart] = useState('')
  const [initEnd, setInitEnd] = useState('')
  const [initSaving, setInitSaving] = useState(false)

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (!prof) { router.push('/onboarding'); return }
      setProfile(prof)

      const { data: krData } = await supabase.from('key_results').select('*').eq('id', krId).single()
      setKr(krData)
      if (krData) {
        const { data: obj } = await supabase.from('objectives').select('id,title').eq('id', krData.objective_id).single()
        setObjective(obj)
      }

      const { data: inits } = await supabase.from('initiatives').select('*').eq('key_result_id', krId).order('created_at')
      setInitiatives(inits || [])

      const initIds = (inits || []).map((i: Initiative) => i.id)
      if (initIds.length > 0) {
        const { data: acts } = await supabase.from('actions').select('*').in('initiative_id', initIds)
        setActions(acts || [])
      }
      setLoading(false)
    }
    init()
  }, [krId])

  const addInitiative = async (e: React.FormEvent) => {
    e.preventDefault()
    setInitSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase.from('initiatives').insert({
      title: initTitle, description: initDesc,
      start_date: initStart || null, end_date: initEnd || null,
      key_result_id: krId, organization_id: profile!.organization_id, owner_id: user!.id, progress: 0
    }).select().single()
    if (!error && data) {
      setInitiatives(prev => [...prev, data])
      setInitTitle(''); setInitDesc(''); setInitStart(''); setInitEnd('')
      setShowInitForm(false)
    }
    setInitSaving(false)
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="text-gray-500">Loading...</div></div>

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-2 text-sm">
        <Link href="/dashboard" className="text-gray-400 hover:text-gray-700">Dashboard</Link>
        <span className="text-gray-300">/</span>
        <Link href={`/objectives/${objective?.id}`} className="text-gray-400 hover:text-gray-700 truncate max-w-xs">{objective?.title}</Link>
        <span className="text-gray-300">/</span>
        <span className="font-medium text-gray-900 truncate">{kr?.title}</span>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* KR header */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{kr?.title}</h1>
              {kr?.description && <p className="text-gray-500 mt-1 text-sm">{kr.description}</p>}
              {kr?.end_date && <p className="text-xs text-gray-400 mt-1">Due {kr.end_date}</p>}
            </div>
            <div className="ml-6 text-right">
              <div className="text-3xl font-bold text-indigo-600">{kr?.progress}%</div>
              <div className="text-xs text-gray-400 mt-1">progress</div>
            </div>
          </div>
          <div className="mt-4 w-full bg-gray-100 rounded-full h-2">
            <div className="bg-indigo-600 h-2 rounded-full" style={{ width: `${kr?.progress}%` }}/>
          </div>
        </div>

        {/* Initiatives */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Initiatives</h2>
          <button onClick={() => setShowInitForm(!showInitForm)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition">
            + Add initiative
          </button>
        </div>

        {showInitForm && (
          <form onSubmit={addInitiative} className="bg-white rounded-xl border border-indigo-200 p-6 mb-4 space-y-4">
            <h3 className="font-medium text-gray-900">New Initiative</h3>
            <input value={initTitle} onChange={e => setInitTitle(e.target.value)} required placeholder="Initiative title"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            <textarea value={initDesc} onChange={e => setInitDesc(e.target.value)} rows={2} placeholder="Description (optional)"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            <div className="grid grid-cols-2 gap-4">
              <input type="date" value={initStart} onChange={e => setInitStart(e.target.value)}
                className="border border-gray-300 rounded-lg px-4 py-2"/>
              <input type="date" value={initEnd} onChange={e => setInitEnd(e.target.value)}
                className="border border-gray-300 rounded-lg px-4 py-2"/>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={initSaving}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition disabled:opacity-50">
                {initSaving ? 'Saving...' : 'Save initiative'}
              </button>
              <button type="button" onClick={() => setShowInitForm(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 text-sm hover:bg-gray-50">
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {initiatives.length === 0 && !showInitForm && (
            <div className="text-center py-10 bg-white rounded-2xl border border-gray-200 text-gray-400">
              No initiatives yet. Add one to start tracking work.
            </div>
          )}
          {initiatives.map(init => (
            <Link key={init.id} href={`/initiatives/${init.id}`}>
              <div className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-medium text-gray-900">{init.title}</h3>
                    {init.description && <p className="text-sm text-gray-500 mt-1">{init.description}</p>}
                  </div>
                  <span className="ml-4 text-lg font-semibold text-teal-600">{init.progress}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div className="bg-teal-500 h-2 rounded-full" style={{ width: `${init.progress}%` }}/>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-gray-400">{actions.filter(a => a.initiative_id === init.id).length} action(s)</span>
                  {init.end_date && <span className="text-xs text-gray-400">Due {init.end_date}</span>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
