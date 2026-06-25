import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { userService } from '../../services'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

function RoleBadge({ role }) {
  const map = {
    admin:   'bg-purple-50 text-purple-700',
    warden:  'bg-blue-50 text-blue-700',
    student: 'bg-indigo-50 text-indigo-600',
  }
  return <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full capitalize ${map[role] || 'bg-slate-100 text-slate-500'}`}>{role}</span>
}

function Avatar({ name }) {
  const colors = ['bg-purple-100 text-purple-600','bg-blue-100 text-blue-600','bg-indigo-100 text-indigo-600','bg-teal-100 text-teal-600']
  const idx = (name?.charCodeAt(0) || 0) % colors.length
  return (
    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${colors[idx]}`}>
      {name?.charAt(0)?.toUpperCase()}
    </div>
  )
}

export default function AdminUsers() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form, setForm] = useState({ username: '', password: '', role: 'student' })
  const { user: currentUser } = useAuthStore()
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({ queryKey: ['adminUsers'], queryFn: userService.getAll })

  const createMut = useMutation({
    mutationFn: userService.create,
    onSuccess: () => {
      toast.success('User account created')
      setIsModalOpen(false)
      setForm({ username: '', password: '', role: 'student' })
      queryClient.invalidateQueries(['adminUsers'])
    },
    onError: err => toast.error(err.response?.data?.message || 'Failed to create user')
  })

  const deactivateMut = useMutation({
    mutationFn: userService.deactivate,
    onSuccess: () => { toast.success('User deactivated'); queryClient.invalidateQueries(['adminUsers']) },
    onError: err => toast.error(err.response?.data?.message || 'Failed')
  })

  const users = data?.data || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">System Users</h2>
          <p className="text-slate-500 text-sm mt-1">Manage access credentials and roles across the platform</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-[#1e30b2] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-800 transition-colors shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span> Add User
        </button>
      </div>

      {/* Role Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { role: 'admin',   label: 'Admins',   icon: 'shield', color: 'bg-purple-50 text-purple-600' },
          { role: 'warden',  label: 'Wardens',  icon: 'badge',  color: 'bg-blue-50 text-blue-600' },
          { role: 'student', label: 'Students', icon: 'group',  color: 'bg-indigo-50 text-indigo-600' },
        ].map(({ role, label, icon, color }) => (
          <div key={role} className="bg-white rounded-2xl p-5 shadow-sm flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
              <span className="material-symbols-outlined text-[20px]" style={{fontVariationSettings:"'FILL' 1"}}>{icon}</span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
              <p className="text-xl font-extrabold text-slate-900">{users.filter(u => u.role === role).length}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-100">
              {['User', 'Role', 'Status', 'Created', 'Actions'].map(h => (
                <th key={h} className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array(5).fill(0).map((_,i) => (
                <tr key={i} className="border-b border-slate-50">
                  {Array(5).fill(0).map((__,j) => (
                    <td key={j} className="px-6 py-4">
                      <div className="h-4 bg-slate-100 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              users.map(u => (
                <tr key={u.id} className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.username} />
                      <div>
                        <p className="font-semibold text-slate-800">{u.username}</p>
                        <p className="text-xs text-slate-400">ID #{u.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4"><RoleBadge role={u.role} /></td>
                  <td className="px-6 py-4">
                    {u.is_active ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 inline-block" /> Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-[13px]">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                  </td>
                  <td className="px-6 py-4">
                    {currentUser?.id !== u.id && u.is_active && (
                      <button
                        onClick={() => { if(window.confirm(`Deactivate ${u.username}?`)) deactivateMut.mutate(u.id) }}
                        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all"
                      >
                        <span className="material-symbols-outlined text-[16px]">person_off</span> Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl">
            <h3 className="text-xl font-extrabold tracking-tight text-slate-900 mb-6">Create Login Account</h3>
            <form className="space-y-4" onSubmit={e => { e.preventDefault(); createMut.mutate(form) }}>
              {[{ label: 'Username', key: 'username', type: 'text' }, { label: 'Password', key: 'password', type: 'password' }].map(({ label, key, type }) => (
                <div key={key}>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">{label}</label>
                  <input type={type} required value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all" />
                </div>
              ))}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Role</label>
                <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none cursor-pointer">
                  <option value="student">Student</option>
                  <option value="warden">Warden</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Cancel</button>
                <button type="submit" disabled={createMut.isLoading}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#1e30b2] text-white hover:bg-indigo-800 disabled:opacity-60 flex items-center gap-2">
                  {createMut.isLoading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />} Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
