import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { complaintService } from '../../services'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const statusConfig = {
  pending:     { label: 'Pending',     cls: 'bg-amber-50 text-amber-700' },
  in_progress: { label: 'In Progress', cls: 'bg-blue-50 text-blue-700' },
  resolved:    { label: 'Resolved',    cls: 'bg-emerald-50 text-emerald-700' },
  withdrawn:   { label: 'Withdrawn',   cls: 'bg-slate-100 text-slate-500' },
  deleted:     { label: 'Deleted',     cls: 'bg-red-50 text-red-400' },
}

const priorityConfig = {
  high:   { cls: 'bg-red-50 text-red-600',     icon: 'keyboard_double_arrow_up' },
  medium: { cls: 'bg-orange-50 text-orange-600', icon: 'remove' },
  low:    { cls: 'bg-slate-100 text-slate-500',  icon: 'keyboard_double_arrow_down' },
}

const StatusChip = ({ status }) => {
  const { label, cls } = statusConfig[status] || { label: status, cls: 'bg-slate-100 text-slate-500' }
  return <span className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wide ${cls}`}>{label}</span>
}

const TABS = ['all', 'pending', 'in_progress', 'resolved', 'withdrawn']
const PRIORITIES = ['low', 'medium', 'high']
const STATUSES   = ['pending', 'in_progress', 'resolved']

export default function WardenComplaints() {
  const [searchParams] = useSearchParams()
  const { user } = useAuthStore()
  const isAdmin   = user?.role === 'admin'
  const [tab, setTab]       = useState(searchParams.get('tab') || 'all')
  const [actionModal, setActionModal] = useState(null)  // { complaint }
  const [notes, setNotes]   = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['wardenComplaints'],
    queryFn:  () => complaintService.getAll(''),
  })

  const updateMut = useMutation({
    mutationFn: ({ id, payload }) => complaintService.update(id, payload),
    onSuccess: () => {
      toast.success('Complaint updated')
      queryClient.invalidateQueries(['wardenComplaints'])
      queryClient.invalidateQueries(['wardenDashboard'])
      queryClient.invalidateQueries(['adminDashboard'])
      setActionModal(null)
    },
    onError: () => toast.error('Failed to update'),
  })

  const deleteMut = useMutation({
    mutationFn: complaintService.softDelete,
    onSuccess: () => {
      toast.success('Complaint deleted')
      setDeleteConfirm(null)
      queryClient.invalidateQueries(['wardenComplaints'])
    },
    onError: () => toast.error('Delete failed'),
  })

  const allComplaints = data?.data || []
  const counts = {
    all: allComplaints.length,
    pending: allComplaints.filter(c => c.status === 'pending').length,
    in_progress: allComplaints.filter(c => c.status === 'in_progress').length,
    resolved: allComplaints.filter(c => c.status === 'resolved').length,
    withdrawn: allComplaints.filter(c => c.status === 'withdrawn').length,
  }
  
  const complaints = tab === 'all' ? allComplaints : allComplaints.filter(c => c.status === tab)

  const openAction = (c) => {
    setActionModal(c)
    setStatus(c.status)
    setPriority(c.priority || 'medium')
    setNotes(c.warden_notes || '')
  }

  const handleSave = () => {
    const id = actionModal.id || actionModal.complaint_id
    updateMut.mutate({ id, payload: { status, priority, notes } })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Student Complaints</h2>
          <p className="text-slate-500 text-sm mt-1">Review, prioritise, and resolve hostel complaints</p>
        </div>
        <div className="flex gap-3 flex-shrink-0 flex-wrap">
          {[
            { key: 'pending', color: 'bg-amber-50 text-amber-700' },
            { key: 'in_progress', color: 'bg-blue-50 text-blue-700', label: 'In Progress' },
            { key: 'resolved', color: 'bg-emerald-50 text-emerald-700' },
          ].map(({ key, color, label }) => (
            <div key={key} className={`px-4 py-2 rounded-xl text-center ${color}`}>
              <p className="text-xl font-extrabold leading-none">{counts[key]}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest mt-0.5">{label || key.replace('_', ' ')}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tab filters */}
      <div className="flex gap-1 bg-white p-1 rounded-xl shadow-sm w-fit flex-wrap">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize transition-all ${tab === t ? 'bg-[#1e30b2] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            {t.replace('_', ' ')} {t !== 'all' && `(${counts[t]})`}
          </button>
        ))}
      </div>

      {/* Cards */}
      <div className="space-y-4">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => <div key={i} className="h-28 bg-white rounded-3xl animate-pulse shadow-sm" />)
        ) : complaints.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center shadow-sm">
            <span className="material-symbols-outlined text-5xl text-slate-200 block mb-3">check_circle</span>
            <p className="text-slate-500 font-medium">No complaints found.</p>
          </div>
        ) : (
          complaints.map(c => {
            const id = c.id || c.complaint_id
            const pc = priorityConfig[c.priority] || priorityConfig.low
            return (
              <div key={id} className="bg-white rounded-3xl p-6 shadow-sm hover:shadow-md transition-all">
                <div className="flex flex-col md:flex-row gap-6 items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      <StatusChip status={c.status} />
                      {c.priority && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 ${pc.cls}`}>
                          <span className="material-symbols-outlined text-[12px]">{pc.icon}</span>
                          {c.priority}
                        </span>
                      )}
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600">{c.category}</span>
                      <span className="text-xs text-slate-400">
                        {c.created_at ? new Date(c.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) : '—'}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 tracking-tight mb-1">{c.title}</h3>
                    <p className="text-slate-500 text-sm leading-relaxed">{c.description}</p>
                    {c.warden_notes && (
                      <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Warden Note</p>
                        <p className="text-sm text-slate-700">{c.warden_notes}</p>
                      </div>
                    )}
                    <div className="flex items-center gap-2 mt-3">
                      <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-[10px] font-bold">
                        {c.student_name?.charAt(0) || 'S'}
                      </div>
                      <p className="text-xs font-semibold text-slate-700">{c.student_name || `Student #${c.student_id}`}</p>
                      {c.roll_no && <span className="text-xs text-slate-400">• {c.roll_no}</span>}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    {c.status !== 'deleted' && c.status !== 'withdrawn' && (
                      <button onClick={() => openAction(c)}
                        className="px-4 py-2 bg-[#1e30b2] text-white text-sm font-bold rounded-xl hover:bg-indigo-800 transition-colors flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">edit</span> Update
                      </button>
                    )}
                    {isAdmin && c.status !== 'deleted' && (
                      <button onClick={() => setDeleteConfirm(id)}
                        className="px-4 py-2 bg-red-50 text-red-600 text-sm font-bold rounded-xl hover:bg-red-100 transition-colors flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">delete</span> Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Action Modal */}
      {actionModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl">
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">Update Complaint</h3>
            <p className="text-slate-500 text-sm mb-6 truncate">{actionModal.title}</p>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Status</label>
                <div className="grid grid-cols-3 gap-2">
                  {STATUSES.map(s => (
                    <button key={s} type="button" onClick={() => setStatus(s)}
                      className={`py-2 rounded-xl text-xs font-bold capitalize border transition-all ${status === s
                        ? s === 'resolved' ? 'bg-emerald-500 text-white border-emerald-500'
                          : s === 'in_progress' ? 'bg-blue-500 text-white border-blue-500'
                          : 'bg-amber-400 text-white border-amber-400'
                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'}`}>
                      {s.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">Priority</label>
                <div className="grid grid-cols-3 gap-2">
                  {PRIORITIES.map(p => (
                    <button key={p} type="button" onClick={() => setPriority(p)}
                      className={`py-2 rounded-xl text-xs font-bold capitalize border transition-all ${priority === p
                        ? p === 'high' ? 'bg-red-500 text-white border-red-500'
                          : p === 'medium' ? 'bg-orange-400 text-white border-orange-400'
                          : 'bg-slate-500 text-white border-slate-500'
                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'}`}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Warden Notes</label>
                <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)}
                  placeholder="Add notes for the student..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button onClick={() => setActionModal(null)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Cancel</button>
              <button onClick={handleSave} disabled={updateMut.isPending}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#1e30b2] text-white hover:bg-indigo-800 disabled:opacity-60 flex items-center gap-2">
                {updateMut.isPending && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl text-center">
            <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-[28px] text-red-500">delete_forever</span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mb-2">Delete Complaint?</h3>
            <p className="text-slate-500 text-sm mb-6">This will soft-delete the complaint. It won't appear to students.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button onClick={() => deleteMut.mutate(deleteConfirm)} disabled={deleteMut.isPending}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-red-500 text-white hover:bg-red-600 disabled:opacity-60">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
