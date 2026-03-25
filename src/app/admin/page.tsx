'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

type Member = { id: string; full_name: string; email: string; role: string }

export default function AdminPage() {
  const supabase = createClient()
  const router = useRouter()
  const [profile, setProfile] = useState<any>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [orgName, setOrgName] = useState('')
  const [loading, setLoading] = useState(true)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('member')
  const [inviteMsg, setInviteMsg] = useState('')

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (!prof || (prof.role !== 'org_admin' && prof.role !== 'super_admin')) {
        router.push('/dashboard'); return
      }
      setProfile(prof)
      const { data: org } = await supabase.from('organizations').select('name').eq('id', prof.organization_id).single()
      if (org) setOrgName(org.name)
      const { data: mems } = await supabase.from('profiles').select('*').eq('organization_id', prof.organization_id).order('created_at')
      setMembers(mems || [])
      setLoading(false)
    }
    init()
  }, [])

  const updateRole = async (memberId: string, newRole: string) => {
    await supabase.from('profiles').update({ role: newRole }).eq('id', memberId)
    setMembers(prev => prev.map(m => m.id === memberId ? { ...m, role: newRole } : m))
  }

  const sendInvite = (e: React.FormEvent) => {
    e.preventDefault()
    setInviteMsg(`Invite sent! Ask ${inviteEmail} to sign up at your app URL and select "Join existing organization". You can then assign their role here once they sign up.`)
    setInviteEmail('')
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="text-gray-500">Loading...</div></div>

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-4">
        <Link href="/dashboard" className="text-gray-400 hover:text-gray-700">← Dashboard</Link>
        <h1 className="font-semibold text-gray-900">Admin Panel</h1>
        <span className="text-gray-400">·</span>
        <span className="text-gray-500 text-sm">{orgName}</span>
      </nav>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* Invite */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Invite team member</h2>
          <form onSubmit={sendInvite} className="flex gap-3">
            <input type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} required
              placeholder="colleague@company.com"
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"/>
            <select value={inviteRole} onChange={e => setInviteRole(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="member">Member</option>
              <option value="manager">Manager</option>
              <option value="org_admin">Org Admin</option>
            </select>
            <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition">
              Send invite
            </button>
          </form>
          {inviteMsg && <p className="text-sm text-green-600 mt-3">{inviteMsg}</p>}
        </div>

        {/* Members */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Team members ({members.length})</h2>
          <div className="space-y-3">
            {members.map(member => (
              <div key={member.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                <div>
                  <p className="font-medium text-gray-900 text-sm">{member.full_name || '—'}</p>
                  <p className="text-gray-500 text-xs">{member.email}</p>
                </div>
                <select value={member.role}
                  onChange={e => updateRole(member.id, e.target.value)}
                  disabled={member.id === profile?.id}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50">
                  <option value="member">Member</option>
                  <option value="manager">Manager</option>
                  <option value="org_admin">Org Admin</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
