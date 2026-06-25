import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../../store/authStore'
import { leaveService } from '../../services'
import toast from 'react-hot-toast'

export default function LeaveRequests() {
  const { user } = useAuthStore()
  const isStudent = user?.role === 'student'
  const queryClient = useQueryClient()
  
  const [showModal, setShowModal] = useState(false)
  
  const { data: qData, isLoading } = useQuery({
    queryKey: ['leave'],
    queryFn: () => leaveService.getAll()
  })
  const requests = qData?.data || []

  // Apply Leave (Student)
  const [formData, setFormData] = useState({ from_date: '', to_date: '', reason: '' })
  const applyMut = useMutation({
    mutationFn: leaveService.apply,
    onSuccess: () => {
      toast.success('Leave requested successfully')
      setShowModal(false)
      queryClient.invalidateQueries(['leave'])
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to request leave')
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    applyMut.mutate(formData)
  }

  // Review Leave (Warden/Admin)
  const reviewMut = useMutation({
    mutationFn: ({ id, status }) => leaveService.review(id, status, 'Reviewed via portal'),
    onSuccess: () => {
      toast.success('Leave status updated')
      queryClient.invalidateQueries(['leave'])
    }
  })

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">
            {isStudent ? 'My Leave Requests' : 'Leave Approvals'}
          </h2>
          <p className="text-slate-500 mt-1 text-sm">
            {isStudent ? 'Submit and track out-of-hostel requests.' : 'Review and process student leave requests.'}
          </p>
        </div>
        {isStudent && (
          <button 
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-[#1e30b2] text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-800 transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Request Leave
          </button>
        )}
      </div>

      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left whitespace-nowrap">
          <thead>
            <tr className="border-b border-slate-50">
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Date Range</th>
              {!isStudent && <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Student</th>}
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Reason</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
              {!isStudent && <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Action</th>}
            </tr>
          </thead>
          <tbody>
            {isLoading ? <tr><td colSpan={5} className="p-8 text-center text-slate-400">Loading...</td></tr> : 
             requests.length === 0 ? <tr><td colSpan={5} className="p-12 text-center text-slate-400">No leave requests found.</td></tr> : 
             requests.map(r => (
               <tr key={r.leave_id || r.request_id} className="border-b border-slate-50 hover:bg-slate-50/50">
                 <td className="px-6 py-4 text-xs font-semibold text-slate-600">
                   {new Date(r.from_date || r.start_date).toLocaleDateString()} - {new Date(r.to_date || r.end_date).toLocaleDateString()}
                 </td>
                 {!isStudent && (
                   <td className="px-6 py-4 font-bold text-slate-800">{r.student_name} <br/><span className="text-[10px] text-slate-400 font-normal">{r.roll_no}</span></td>
                 )}
                 <td className="px-6 py-4 text-slate-600 max-w-xs truncate">{r.reason}</td>
                 <td className="px-6 py-4">
                   <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                     r.status === 'approved' ? 'bg-emerald-50 text-emerald-600' :
                     r.status === 'rejected' ? 'bg-red-50 text-red-600' :
                     'bg-amber-50 text-amber-600'
                   }`}>{r.status}</span>
                 </td>
                 {!isStudent && (
                   <td className="px-6 py-4">
                     {r.status === 'pending' && (
                       <div className="flex gap-2">
                         <button onClick={() => reviewMut.mutate({id: r.leave_id||r.request_id, status: 'approved'})} className="px-3 py-1 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg text-xs font-bold transition-colors">Approve</button>
                         <button onClick={() => reviewMut.mutate({id: r.leave_id||r.request_id, status: 'rejected'})} className="px-3 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-xs font-bold transition-colors">Reject</button>
                       </div>
                     )}
                   </td>
                 )}
               </tr>
             ))
            }
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl relative">
            <h3 className="text-xl font-extrabold text-slate-900 mb-6">Request Leave</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">From Date</label>
                  <input required type="date" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" value={formData.from_date} onChange={e => setFormData({...formData, from_date: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">To Date</label>
                  <input required type="date" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" value={formData.to_date} onChange={e => setFormData({...formData, to_date: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Reason</label>
                <textarea required rows="3" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" placeholder="Purpose of leave..." value={formData.reason} onChange={e => setFormData({...formData, reason: e.target.value})} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" disabled={applyMut.isPending} className="flex-1 py-3 bg-[#1e30b2] text-white rounded-xl font-bold text-sm hover:bg-indigo-800 transition-colors">{applyMut.isPending ? 'Submitting...' : 'Submit Request'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
