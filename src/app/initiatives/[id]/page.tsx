'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

type Action = { id: string; title: string; description: string; progress: number; due_date: string; status: string }
type Checkin = { id: string; progress: number; note: string; created_at: string; entity_id: string }

export default function InitiativePage() {
  const supabase = createClient()
  const router = useRouter()
  const params = useParams()
  const initId = params.id as string

  const [profile, setProfile] = useState<any>(null)
  const [initiative, setInitiative] = useState<any>(null)
  const [kr, setKr] = useState<any>(null)
  const [objective, setObjective] = useState<any>(null)
  const [actions, setActions] = useState<Action[]>([])
  const [checkins, setCheckins] = useState<Checkin[]>([])
  const [loading, setLoading] = useState(true)

  const [showActionForm, setShowActionForm] = useState(false)
  const [actionTitle, setActionTitle] = useState('')
  const [actionDesc, setActionDesc] = useState('')
  const [actionDue, setActionDue] = useState('')
  const [actionSaving, setActionSaving] = useState(false)

  const [checkinTarget, setCheckinTarget] = useState<string | null>(null)
  const [checkinProgress, setCheckinProgress] = useState(0)
  const [checkinNote, setCheckinNote] = useState('')
  const [checkinSaving, setCheckinSaving] = useState(false)

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (!prof) { router.push('/onboarding'); return }
      setProfile(prof)

      const { data: initData } = await supabase.from('initiatives').select('*').eq('id', initId).single()
      setInitiative(initData)
      if (initData) {
        const { data: krData } = await supabase.from('key_results').select('*').eq('id', initData.key_result_id).single()
        setKr(krData)
        if (krData) {
          const { data: obj } = await supabase.from('objectives').select('id,title').eq('id', krData.objective_id).single()
          setObjective(obj)
        }
      }

      const { data: acts } = await supabase.from('actions').select('*').eq('initiative_id', initId).order('created_at')
      setActions(acts || [])

      const { data: cks } = await supabase.from('checkins').select('*')
        .eq('entity_id', initId).order('created_at', { ascending: false })
      setCheckins(cks || [])

      setLoading(false)
    }
    init()
  }, [initId])

  const addAction = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase.from('actions').insert({
      title: actionTitle, description: actionDesc, due_date: actionDue || null,
      initiative_id: initId, organization_id: profile.organization_id, owner_id: user!.id, progress: 0
    }).select().single()
    if (!error && data) {
      setActions(prev => [...prev, data])
      setActionTitle(''); setActionDesc(''); setActionDue('')
      setShowActionForm(false)
    }
    setActionSaving(false)
  }

  const submitCheckin = async (entityId: string, entityType: 'initiative' | 'action') => {
    setCheckinSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('checkins').insert({
      entity_type: entityType, entity_id: entityId,
      progress: checkinProgress, note: checkinNote,
      organization_id: profile.organization_id, author_id: user!.id
    })
    // Update progress on entity
    if (entityType === 'action') {
      await supabase.from('actions').update({ progress: checkinProgress }).eq('id', entityId)
      setActions(prev => prev.map(a => a.id === entityId ? { ...a, progress: checkinProgress } : a))
      // Recalculate initiative progress
      const updatedActions = actions.map(a => a.id === entityId ? { ...a, progress: checkinProgress } : a)
      const avgProgress = Math.round(updatedActions.reduce((s, a) => s + a.progress, 0) / updatedActions.length)
      await supabase.from('initiatives').update({ progress: avgProgress }).eq('id', initId)
      setInitiative((prev: any) => ({ ...prev, progress: avgProgress }))
      // Recalculate KR progress
      const { data: allInits } = await supabase.from('initiatives').select('progress').eq('key_result_id', kr.id)
      if (allInits) {
        const krProgress = Math.round(allInits.reduce((s: number, i: any) => s + i.progress, 0) / allInits.length)
        await supabase.from('key_results').update({ progress: krProgress }).eq('id', kr.id)
      }
    } else {
      await supabase.from('initiatives').update({ progress: checkinProgress }).eq('id', entityId)
      setInitiative((prev: any) => ({ ...prev, progress: checkinProgress }))
    }
    setCheckinTarget(null); setCheckinProgress(0); setCheckinNote('')
    setCheckinSaving(false)
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="text-gray-500">Loading...</div></div>

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-2 text-sm flex-wrap">
        <Link href="/dashboard" className="text-gray-400 hover:text-gray-700">Dashboard</Link>
        <span className="text-gray-300">/</span>
        <Link href={`/objectives/${objective?.id}`} className="text-gray-400 hover:text-gray-700 truncate max-w-xs">{objective?.title}</Link>
        <span className="text-gray-300">/</span>
        <Link href={`/keyresults/${kr?.id}`} className="text-gray-400 hover:text-gray-700 truncate max-w-xs">{kr?.title}</Link>
        <span className="text-gray-300">/</span>
        <span className="font-medium text-gray-900 truncate">{initiative?.title}</span>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Initiative header */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{initiative?.title}</h1>
              {initiative?.description && <p className="text-gray-500 mt-1 text-sm">{initiative.description}</p>}
            </div>
            <div className="flex items-center gap-3 ml-4">
              <div className="text-right">
                <div className="text-3xl font-bold text-teal-600">{initiative?.progress}%</div>
                <div className="text-xs text-gray-400 mt-1">progress</div>
              </div>
              <button onClick={() => { setCheckinTarget(initId); setCheckinProgress(initiative?.progress || 0) }}
                className="bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-700 transition">
                Check in
              </button>
            </div>
          </div>
          <div className="mt-4 w-full bg-gray-100 rounded-full h-2">
            <div className="bg-teal-600 h-2 rounded-full" style={{ width: `${initiative?.progress}%` }}/>
          </div>
        </div>

        {/* Check-in modal */}
        {checkinTarget && (
          <div className="bg-white rounded-2xl border border-teal-200 p-6 mb-6">
            <h3 className="font-semibold text-gray-900 mb-4">Submit Check-in</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Progress: <span className="text-teal-600 font-bold">{checkinProgress}%</span>
                </label>
                <input type="range" min="0" max="100" value={checkinProgress}
                  onChange={e => setCheckinProgress(Number(e.target.value))}
                  className="w-full accent-teal-600"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
                <textarea value={checkinNote} onChange={e => setCheckinNote(e.target.value)} rows={2}
                  placeholder="What did you accomplish? Any blockers?"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"/>
              </div>
              <div className="flex gap-3">
                <button onClick={() => submitCheckin(checkinTarget, checkinTarget === initId ? 'initiative' : 'action')}
                  disabled={checkinSaving}
                  className="bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-700 transition disabled:opacity-50">
                  {checkinSaving ? 'Saving...' : 'Submit check-in'}
                </button>
                <button onClick={() => setCheckinTarget(null)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 text-sm hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Actions</h2>
          <button onClick={() => setShowActionForm(!showActionForm)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition">
            + Add action
          </button>
        </div>

        {showActionForm && (
          <form onSubmit={addAction} className="bg-white rounded-xl border border-indigo-200 p-6 mb-4 space-y-4">
            <h3 className="font-medium text-gray-900">New Action</h3>
            <input value={actionTitle} onChange={e => setActionTitle(e.target.value)} required placeholder="Action title"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            <textarea value={actionDesc} onChange={e => setActionDesc(e.target.value)} rows={2} placeholder="Description (optional)"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            <input type="date" value={actionDue} onChange={e => setActionDue(e.target.value)} placeholder="Due date"
              className="border border-gray-300 rounded-lg px-4 py-2"/>
            <div className="flex gap-3">
              <button type="submit" disabled={actionSaving}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition disabled:opacity-50">
                {actionSaving ? 'Saving...' : 'Save action'}
              </button>
              <button type="button" onClick={() => setShowActionForm(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-600 text-sm hover:bg-gray-50">
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {actions.length === 0 && !showActionForm && (
            <div className="text-center py-10 bg-white rounded-2xl border border-gray-200 text-gray-400">
              No actions yet. Add actions to track specific tasks.
            </div>
          )}
          {actions.map(action => (
            <div key={action.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{action.title}</h3>
                  {action.description && <p className="text-sm text-gray-500 mt-1">{action.description}</p>}
                  {action.due_date && <p className="text-xs text-gray-400 mt-1">Due {action.due_date}</p>}
                </div>
                <div className="flex items-center gap-3 ml-4">
                  <span className="text-lg font-semibold text-indigo-600">{action.progress}%</span>
                  <button onClick={() => { setCheckinTarget(action.id); setCheckinProgress(action.progress) }}
                    className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-lg text-xs font-medium hover:bg-indigo-200 transition">
                    Check in
                  </button>
                </div>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-1.5">
                <div className="bg-indigo-500 h-1.5 rounded-full" style={{ width: `${action.progress}%` }}/>
              </div>
            </div>
          ))}
        </div>

        {/* Recent check-ins */}
        {checkins.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent check-ins</h2>
            <div className="space-y-3">
              {checkins.slice(0, 5).map(ck => (
                <div key={ck.id} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-teal-600">{ck.progress}% progress</span>
                    <span className="text-xs text-gray-400">{new Date(ck.created_at).toLocaleDateString()}</span>
                  </div>
                  {ck.note && <p className="text-sm text-gray-600 mt-1">{ck.note}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
