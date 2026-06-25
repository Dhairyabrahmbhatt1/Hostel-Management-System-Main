import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { roomChangeService } from '../../services'
import toast from 'react-hot-toast'

const statusConfig = {
  pending:  { cls: 'bg-amber-50 text-amber-700 border-amber-200',   label: 'Pending' },
  approved: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Approved' },
  rejected: { cls: 'bg-red-50 text-red-500 border-red-200',         label: 'Rejected' },
}

export default function RoomRequests() {
  const [reviewModal, setReviewModal] = useState(null)  // request object
  const [reviewForm, setReviewForm]   = useState({ status: 'approved', notes: '' })
  const [tab, setTab] = useState('pending')
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['roomRequests'],
    queryFn:  roomChangeService.getAll,
  })

  const reviewMut = useMutation({
    mutationFn: ({ id, status, notes }) => roomChangeService.review(id, status, notes),
    onSuccess: (_, { status }) => {
      toast.success(`Request ${status}!`)
      setReviewModal(null)
      queryClient.invalidateQueries(['roomRequests'])
      queryClient.invalidateQueries(['wardenDashboard'])
    },
    onError: err => toast.error(err.response?.data?.message || 'Action failed'),
  })

  const requests = data?.data || []
  const filtered = tab === 'all' ? requests : requests.filter(r => r.status === tab)
  const counts   = {
    all: requests.length,
    pending:  requests.filter(r => r.status === 'pending').length,
    approved: requests.filter(r => r.status === 'approved').length,
    rejected: requests.filter(r => r.status === 'rejected').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Room Change Requests</h2>
          <p className="text-slate-500 text-sm mt-1">Review and action student room transfer requests</p>
        </div>
        <div className="flex gap-3">
          {[
            { key: 'pending',  color: 'bg-amber-50 text-amber-700' },
            { key: 'approved', color: 'bg-emerald-50 text-emerald-700' },
            { key: 'rejected', color: 'bg-red-50 text-red-500' },
          ].map(({ key, color }) => (
            <div key={key} className={`px-4 py-2 rounded-xl text-center ${color}`}>
              <p className="text-xl font-extrabold leading-none">{counts[key]}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest mt-0.5">{key}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white p-1 rounded-xl shadow-sm w-fit">
        {['all', 'pending', 'approved', 'rejected'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize transition-all ${tab === t ? 'bg-[#1e30b2] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            {t} {t !== 'all' && `(${counts[t]})`}
          </button>
        ))}
      </div>

      {/* Cards */}
      <div className="space-y-4">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => <div key={i} className="h-32 bg-white rounded-3xl animate-pulse shadow-sm" />)
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center shadow-sm">
            <span className="material-symbols-outlined text-5xl text-slate-200 block mb-3">swap_horiz</span>
            <p className="text-slate-500 font-medium">No {tab} room change requests.</p>
          </div>
        ) : (
          filtered.map(r => {
            const sc = statusConfig[r.status] || statusConfig.pending
            return (
              <div key={r.request_id} className="bg-white rounded-3xl p-6 shadow-sm hover:shadow-md transition-all">
                <div className="flex flex-col md:flex-row gap-4 items-start">
                  <div className="flex-1">
                    {/* Student info */}
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-extrabold text-sm">
                        {r.student_name?.charAt(0) || 'S'}
                      </div>
                      <div>
                        <p className="font-extrabold text-slate-900 text-sm">{r.student_name}</p>
                        <p className="text-xs text-slate-400">{r.roll_no}</p>
                      </div>
                      <span className={`ml-auto text-[10px] font-bold px-2.5 py-1 rounded-full border ${sc.cls}`}>{sc.label}</span>
                    </div>

                    {/* Room transfer arrow */}
                    <div className="flex items-center gap-3 mb-3">
                      <div className="px-3 py-2 bg-slate-100 rounded-xl text-sm font-bold text-slate-700">
                        {r.current_block ? `Block ${r.current_block} - ${r.current_room_no}` : 'No room'}
                      </div>
                      <span className="material-symbols-outlined text-slate-400 text-[20px]">arrow_forward</span>
                      <div className="px-3 py-2 bg-indigo-50 rounded-xl text-sm font-bold text-indigo-700">
                        Block {r.requested_block} - {r.requested_room_no}
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">{r.reason}</p>
                    {r.review_notes && (
                      <div className="mt-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-0.5">Review Note</p>
                        <p className="text-sm text-slate-700">{r.review_notes}</p>
                      </div>
                    )}
                    <p className="text-xs text-slate-400 mt-2">{new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  </div>

                  {/* Action buttons */}
                  {r.status === 'pending' && (
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      <button
                        onClick={() => { setReviewModal(r); setReviewForm({ status: 'approved', notes: '' }) }}
                        className="px-4 py-2 bg-emerald-50 text-emerald-700 text-sm font-bold rounded-xl hover:bg-emerald-100 transition-colors flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">check_circle</span> Approve
                      </button>
                      <button
                        onClick={() => { setReviewModal(r); setReviewForm({ status: 'rejected', notes: '' }) }}
                        className="px-4 py-2 bg-red-50 text-red-600 text-sm font-bold rounded-xl hover:bg-red-100 transition-colors flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px]">cancel</span> Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Review Modal */}
      {reviewModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl">
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">
              {reviewForm.status === 'approved' ? '✓ Approve' : '✗ Reject'} Request
            </h3>
            <p className="text-slate-500 text-sm mb-6">
              Student: <strong>{reviewModal.student_name}</strong> —
              {reviewModal.current_block}-{reviewModal.current_room_no} → {reviewModal.requested_block}-{reviewModal.requested_room_no}
            </p>
            <div className="space-y-4">
              <div className="flex gap-3">
                {['approved','rejected'].map(s => (
                  <button key={s} onClick={() => setReviewForm(f => ({ ...f, status: s }))}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold capitalize border transition-all ${reviewForm.status === s
                      ? s === 'approved' ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-red-500 text-white border-red-500'
                      : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'}`}>
                    {s}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Notes (optional)</label>
                <textarea rows={3} value={reviewForm.notes} onChange={e => setReviewForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Add a note for the student..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none" />
              </div>
              {reviewForm.status === 'approved' && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                  <p className="text-xs text-amber-700 font-medium">
                    ⚠️ Approving will automatically transfer the student to the new room and update occupancy counts.
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button onClick={() => setReviewModal(null)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button
                onClick={() => reviewMut.mutate({ id: reviewModal.request_id, status: reviewForm.status, notes: reviewForm.notes })}
                disabled={reviewMut.isPending}
                className={`px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-60 flex items-center gap-2 ${reviewForm.status === 'approved' ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-red-500 hover:bg-red-600'}`}>
                {reviewMut.isPending && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                Confirm {reviewForm.status === 'approved' ? 'Approval' : 'Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
