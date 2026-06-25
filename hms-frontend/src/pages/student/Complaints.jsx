import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { complaintService } from '../../services'
import toast from 'react-hot-toast'

const CATEGORIES = ['Maintenance', 'Cleaning', 'Electrical', 'Plumbing', 'Internet', 'General', 'Other']
const PRIORITIES = ['low', 'medium', 'high']

const StatusPill = ({ status }) => {
  const map = {
    pending:     'bg-amber-50 text-amber-700 border-amber-200',
    in_progress: 'bg-blue-50 text-blue-700 border-blue-200',
    resolved:    'bg-emerald-50 text-emerald-700 border-emerald-200',
    withdrawn:   'bg-slate-100 text-slate-500 border-slate-200',
    deleted:     'bg-red-50 text-red-500 border-red-200',
  }
  return (
    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border uppercase tracking-wide ${map[status] || 'bg-slate-100 text-slate-500'}`}>
      {status?.replace('_', ' ')}
    </span>
  )
}

const PriorityBadge = ({ priority }) => {
  const map = {
    high:   'bg-red-50 text-red-600',
    medium: 'bg-orange-50 text-orange-600',
    low:    'bg-slate-100 text-slate-500',
  }
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${map[priority] || 'bg-slate-100 text-slate-500'}`}>
      {priority}
    </span>
  )
}

export default function StudentComplaints() {
  const [isModalOpen, setIsModalOpen]   = useState(false)
  const [editTarget,  setEditTarget]    = useState(null)   // complaint being edited
  const [confirm,     setConfirm]       = useState(null)   // { action, id }
  const [form, setForm] = useState({ title: '', category: 'Maintenance', description: '', priority: 'medium' })
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['myComplaints'],
    queryFn:  () => complaintService.getAll(),
  })

  const submitMut = useMutation({
    mutationFn: editTarget
      ? (f) => complaintService.edit(editTarget.id, { title: f.title, description: f.description })
      : complaintService.submit,
    onSuccess: () => {
      toast.success(editTarget ? 'Complaint updated' : 'Complaint submitted successfully')
      setIsModalOpen(false)
      setEditTarget(null)
      setForm({ title: '', category: 'Maintenance', description: '', priority: 'medium' })
      queryClient.invalidateQueries(['myComplaints'])
      queryClient.invalidateQueries(['studentDashboard'])
    },
    onError: err => toast.error(err.response?.data?.message || 'Failed'),
  })

  const withdrawMut = useMutation({
    mutationFn: complaintService.withdraw,
    onSuccess: () => {
      toast.success('Complaint withdrawn')
      setConfirm(null)
      queryClient.invalidateQueries(['myComplaints'])
    },
    onError: err => toast.error(err.response?.data?.message || 'Failed to withdraw'),
  })

  const complaints = data?.data || []
  const counts = {
    pending:     complaints.filter(c => c.status === 'pending').length,
    in_progress: complaints.filter(c => c.status === 'in_progress').length,
    resolved:    complaints.filter(c => c.status === 'resolved').length,
  }

  const openEdit = (c) => {
    setEditTarget({ id: c.id || c.complaint_id })
    setForm({ title: c.title, category: c.category, description: c.description, priority: c.priority || 'medium' })
    setIsModalOpen(true)
  }

  const openNew = () => {
    setEditTarget(null)
    setForm({ title: '', category: 'Maintenance', description: '', priority: 'medium' })
    setIsModalOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">My Complaints</h2>
          <p className="text-slate-500 text-sm mt-1">Track and manage your submitted complaints</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 bg-[#1e30b2] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-800 transition-colors shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">add</span> New Complaint
        </button>
      </div>

      {/* Count chips */}
      <div className="flex gap-3 flex-wrap">
        {[
          { key: 'pending', label: 'Pending', cls: 'bg-amber-50 text-amber-700' },
          { key: 'in_progress', label: 'In Progress', cls: 'bg-blue-50 text-blue-700' },
          { key: 'resolved', label: 'Resolved', cls: 'bg-emerald-50 text-emerald-700' },
        ].map(({ key, label, cls }) => (
          <div key={key} className={`px-4 py-2 rounded-xl ${cls} flex items-center gap-2`}>
            <span className="text-lg font-extrabold">{counts[key]}</span>
            <span className="text-[11px] font-bold uppercase tracking-wider">{label}</span>
          </div>
        ))}
      </div>

      {/* Complaint cards */}
      <div className="space-y-4">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => <div key={i} className="h-28 bg-white rounded-3xl animate-pulse shadow-sm" />)
        ) : complaints.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center shadow-sm">
            <span className="material-symbols-outlined text-5xl text-slate-200 block mb-3">chat_bubble_outline</span>
            <p className="text-slate-500 font-medium">No complaints filed yet.</p>
            <button onClick={openNew} className="mt-4 text-sm font-bold text-[#1e30b2] hover:underline">
              Submit your first complaint →
            </button>
          </div>
        ) : (
          complaints.map(c => {
            const id = c.id || c.complaint_id
            const isPending = c.status === 'pending'
            return (
              <div key={id} className="bg-white rounded-3xl p-6 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <StatusPill status={c.status} />
                      <PriorityBadge priority={c.priority || 'low'} />
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600">{c.category}</span>
                      <span className="text-xs text-slate-400">
                        {c.created_at ? new Date(c.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">{c.title}</h3>
                    <p className="text-slate-500 text-sm mt-1.5 leading-relaxed">{c.description}</p>
                    {c.warden_notes && (
                      <div className="mt-3 p-3 bg-blue-50 rounded-xl border border-blue-100">
                        <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider mb-0.5">Warden Note</p>
                        <p className="text-sm text-blue-800">{c.warden_notes}</p>
                      </div>
                    )}
                  </div>
                  {/* Action buttons — only for pending */}
                  {isPending && (
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      <button
                        onClick={() => openEdit(c)}
                        className="px-3 py-1.5 text-xs font-bold rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center gap-1 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[14px]">edit</span> Edit
                      </button>
                      <button
                        onClick={() => setConfirm({ action: 'withdraw', id })}
                        className="px-3 py-1.5 text-xs font-bold rounded-xl bg-red-50 text-red-600 hover:bg-red-100 flex items-center gap-1 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[14px]">close</span> Withdraw
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Submit / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl">
            <h3 className="text-xl font-extrabold tracking-tight text-slate-900 mb-1">
              {editTarget ? 'Edit Complaint' : 'Register Complaint'}
            </h3>
            <p className="text-slate-500 text-sm mb-6">
              {editTarget ? 'Update your complaint details.' : "We'll look into it and update you on the status."}
            </p>
            <form className="space-y-4" onSubmit={e => { e.preventDefault(); submitMut.mutate(form) }}>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Title</label>
                <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                  placeholder="Brief description of your issue"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all" />
              </div>
              {!editTarget && (
                <>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Category</label>
                    <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none cursor-pointer">
                      {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Priority</label>
                    <div className="flex gap-2">
                      {PRIORITIES.map(p => (
                        <button type="button" key={p} onClick={() => setForm({ ...form, priority: p })}
                          className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize border transition-all ${form.priority === p
                            ? p === 'high' ? 'bg-red-500 text-white border-red-500'
                              : p === 'medium' ? 'bg-orange-400 text-white border-orange-400'
                              : 'bg-slate-600 text-white border-slate-600'
                            : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'}`}>
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Description</label>
                <textarea required rows={4} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the issue in detail..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all resize-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setIsModalOpen(false); setEditTarget(null) }}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Cancel</button>
                <button type="submit" disabled={submitMut.isPending}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#1e30b2] text-white hover:bg-indigo-800 disabled:opacity-60 flex items-center gap-2">
                  {submitMut.isPending && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  {editTarget ? 'Save Changes' : 'Submit Complaint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Withdraw Confirmation Dialog */}
      {confirm && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl text-center">
            <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-[28px] text-red-500">warning</span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Withdraw Complaint?</h3>
            <p className="text-slate-500 text-sm mb-6">This action cannot be undone. The complaint will be marked as withdrawn.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirm(null)}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">
                Cancel
              </button>
              <button onClick={() => withdrawMut.mutate(confirm.id)} disabled={withdrawMut.isPending}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-red-500 text-white hover:bg-red-600 disabled:opacity-60 transition-colors">
                Yes, Withdraw
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
