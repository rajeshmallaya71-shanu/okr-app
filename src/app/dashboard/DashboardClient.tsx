'use client'
import { useState } from 'react'
import ProgressBar from '@/components/ProgressBar'
import Link from 'next/link'

interface Action { id: string; title: string; progress: number; status: string; owner_id: string }
interface Initiative { id: string; title: string; progress: number; status: string; owner_id: string; actions: Action[] }
interface KeyResult { id: string; title: string; progress: number; status: string; owner_id: string; initiatives: Initiative[] }
interface Objective { id: string; title: string; description: string; status: string; start_date: string; end_date: string; key_results: KeyResult[] }

function avgProgress(items: { progress: number }[]) {
  if (!items?.length) return 0
  return Math.round(items.reduce((s, i) => s + (i.progress || 0), 0) / items.length)
}

export default function DashboardClient({ objectives, profile }: { objectives: Objective[], profile: any }) {
  const [openObj, setOpenObj] = useState<string | null>(objectives[0]?.id || null)
  const [openKr, setOpenKr] = useState<string | null>(null)
  const [openInit, setOpenInit] = useState<string | null>(null)
  const canManage = ['org_admin', 'super_admin', 'manager'].includes(profile.role)

  if (objectives.length === 0) return (
    <div className="max-w-4xl mx-auto px-6 py-20 text-center">
      <div className="w-16 h-16 bg-indigo-50 rounded-2xl mx-auto mb-4 flex items-center justify-center">
        <span className="text-3xl">🎯</span>
      </div>
      <h2 className="text-xl font-semibold text-gray-900 mb-2">No objectives yet</h2>
      <p className="text-gray-500 mb-6">
        {canManage ? "Create your first objective to get started." : "Your admin hasn't created any objectives yet."}
      </p>
      {canManage && (
        <Link href="/objectives/new" className="inline-block bg-indigo-600 text-white rounded-xl px-6 py-3 text-sm font-medium hover:bg-indigo-700 transition">
          Create first objective
        </Link>
      )}
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">OKR Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">{objectives.length} objective{objectives.length !== 1 ? 's' : ''} this cycle</p>
        </div>
        {canManage && (
          <Link href="/objectives/new" className="bg-indigo-600 text-white rounded-xl px-5 py-2.5 text-sm font-medium hover:bg-indigo-700 transition">
            + New Objective
          </Link>
        )}
      </div>

      <div className="space-y-4">
        {objectives.map(obj => {
          const objProgress = obj.key_results?.length ? avgProgress(obj.key_results) : 0
          const isOpen = openObj === obj.id
          return (
            <div key={obj.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              <button onClick={() => setOpenObj(isOpen ? null : obj.id)}
                className="w-full px-6 py-5 flex items-center gap-4 hover:bg-gray-50 transition text-left">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-xs font-medium bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full">Objective</span>
                    <span className="text-xs text-gray-400">{obj.start_date} → {obj.end_date}</span>
                  </div>
                  <h2 className="text-base font-semibold text-gray-900">{obj.title}</h2>
                  {obj.description && <p className="text-sm text-gray-500 mt-1">{obj.description}</p>}
                  <div className="mt-3 max-w-sm"><ProgressBar value={objProgress} /></div>
                </div>
                <span className="text-gray-300 text-lg">{isOpen ? '▲' : '▼'}</span>
              </button>

              {isOpen && (
                <div className="border-t border-gray-50 px-6 pb-6">
                  {(!obj.key_results || obj.key_results.length === 0) ? (
                    <div className="py-6 text-center text-sm text-gray-400">
                      No key results yet.{' '}
                      {canManage && <Link href={`/objectives/${obj.id}`} className="text-indigo-500 hover:underline">Add key results</Link>}
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {obj.key_results.map(kr => {
                        const krProgress = kr.initiatives?.length ? avgProgress(kr.initiatives) : kr.progress
                        const krOpen = openKr === kr.id
                        return (
                          <div key={kr.id} className="border border-gray-100 rounded-xl overflow-hidden">
                            <button onClick={() => setOpenKr(krOpen ? null : kr.id)}
                              className="w-full px-5 py-4 flex items-center gap-3 hover:bg-gray-50 transition text-left">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1.5">
                                  <span className="text-xs font-medium bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full">Key Result</span>
                                </div>
                                <p className="text-sm font-medium text-gray-800">{kr.title}</p>
                                <div className="mt-2 max-w-xs"><ProgressBar value={krProgress} size="sm" /></div>
                              </div>
                              <span className="text-gray-300">{krOpen ? '▲' : '▼'}</span>
                            </button>

                            {krOpen && (
                              <div className="border-t border-gray-50 px-5 pb-5">
                                <div className="flex items-center justify-between mt-4 mb-3">
                                  <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Initiatives</span>
                                  <Link href={`/objectives/${obj.id}?kr=${kr.id}`}
                                    className="text-xs text-indigo-500 hover:underline">+ Add initiative</Link>
                                </div>
                                {(!kr.initiatives || kr.initiatives.length === 0) ? (
                                  <p className="text-sm text-gray-400 py-3">No initiatives yet.</p>
                                ) : (
                                  <div className="space-y-2">
                                    {kr.initiatives.map(init => {
                                      const initProgress = init.actions?.length ? avgProgress(init.actions) : init.progress
                                      const initOpen = openInit === init.id
                                      return (
                                        <div key={init.id} className="bg-gray-50 rounded-xl overflow-hidden">
                                          <button onClick={() => setOpenInit(initOpen ? null : init.id)}
                                            className="w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-100 transition text-left">
                                            <div className="flex-1">
                                              <div className="flex items-center gap-2 mb-1">
                                                <span className="text-xs font-medium bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">Initiative</span>
                                              </div>
                                              <p className="text-sm text-gray-700">{init.title}</p>
                                              <div className="mt-1.5 max-w-xs"><ProgressBar value={initProgress} size="sm" /></div>
                                            </div>
                                            <span className="text-gray-300 text-xs">{initOpen ? '▲' : '▼'}</span>
                                          </button>

                                          {initOpen && (
                                            <div className="border-t border-gray-100 px-4 pb-4">
                                              <div className="flex items-center justify-between mt-3 mb-2">
                                                <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Actions</span>
                                                <Link href={`/objectives/${obj.id}?init=${init.id}`}
                                                  className="text-xs text-indigo-500 hover:underline">+ Add action</Link>
                                              </div>
                                              {(!init.actions || init.actions.length === 0) ? (
                                                <p className="text-xs text-gray-400 py-2">No actions yet.</p>
                                              ) : (
                                                <div className="space-y-2">
                                                  {init.actions.map(action => (
                                                    <div key={action.id} className="flex items-center gap-3 bg-white rounded-lg px-3 py-2.5 border border-gray-100">
                                                      <div className="flex-1">
                                                        <p className="text-xs text-gray-700">{action.title}</p>
                                                        <div className="mt-1 max-w-xs"><ProgressBar value={action.progress} size="sm" /></div>
                                                      </div>
                                                      <Link href={`/checkin?type=action&id=${action.id}&title=${encodeURIComponent(action.title)}`}
                                                        className="text-xs bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition whitespace-nowrap">
                                                        Check in
                                                      </Link>
                                                    </div>
                                                  ))}
                                                </div>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      )
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {canManage && (
                    <div className="mt-4 pt-4 border-t border-gray-50">
                      <Link href={`/objectives/${obj.id}`}
                        className="text-sm text-indigo-500 hover:underline">
                        Manage this objective →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
