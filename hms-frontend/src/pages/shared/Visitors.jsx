import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { visitorService } from '../../services'
import toast from 'react-hot-toast'

export default function Visitors() {
  const queryClient = useQueryClient()
  const { data: qData, isLoading } = useQuery({ queryKey: ['visitors'], queryFn: visitorService.getAll })
  const visitors = qData?.data || []

  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({ visitor_name: '', purpose: '', student_id: '' })

  const logMut = useMutation({
    mutationFn: visitorService.log,
    onSuccess: () => {
      toast.success('Visitor logged successfully')
      setShowModal(false)
      setFormData({ visitor_name: '', purpose: '', student_id: '' })
      queryClient.invalidateQueries(['visitors'])
    }
  })

  const checkoutMut = useMutation({
    mutationFn: visitorService.checkout,
    onSuccess: () => {
      toast.success('Visitor checked out')
      queryClient.invalidateQueries(['visitors'])
    }
  })

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Visitor Logbook</h2>
          <p className="text-slate-500 mt-1 text-sm">Monitor gate entries, visiting family members, and contractors.</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-[#1e30b2] text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-800 transition-colors shadow-sm">
          <span className="material-symbols-outlined text-[18px]">how_to_reg</span>
          Log New Visitor
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-50">
               <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Visitor Name</th>
               <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Purpose / Visiting</th>
               <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Check In Time</th>
               <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
               <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? <tr><td colSpan={5} className="p-8 text-center text-slate-400">Loading logs...</td></tr> : 
             visitors.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-slate-400">No visitors logged yet.</td></tr> :
             visitors.map(v => (
               <tr key={v.visitor_id} className="border-b border-slate-50 hover:bg-slate-50/50">
                 <td className="px-6 py-4 font-bold text-slate-900">{v.visitor_name}</td>
                 <td className="px-6 py-4 text-slate-600 text-xs">
                   <p className="font-semibold text-sm">{v.purpose}</p>
                   {v.student_name && <p className="text-[10px] text-slate-400 uppercase mt-0.5">Visiting: {v.student_name}</p>}
                 </td>
                 <td className="px-6 py-4 text-xs font-semibold text-slate-500">{new Date(v.check_in_time).toLocaleString()}</td>
                 <td className="px-6 py-4">
                   {v.check_out_time ? (
                     <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 uppercase">Checked Out</span>
                   ) : (
                     <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 uppercase flex items-center inline-flex gap-1 animate-pulse"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"/> Active Inside</span>
                   )}
                 </td>
                 <td className="px-6 py-4 text-right">
                   {!v.check_out_time && (
                     <button onClick={() => checkoutMut.mutate(v.visitor_id)} className="text-xs font-bold text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors">Check out</button>
                   )}
                 </td>
               </tr>
             ))
            }
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl relative">
            <h3 className="text-xl font-extrabold text-slate-900 mb-6">Log New Visitor</h3>
            <form onSubmit={(e) => { e.preventDefault(); logMut.mutate(formData) }} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Visitor Full Name</label>
                <input required type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" placeholder="John Doe" value={formData.visitor_name} onChange={e => setFormData({...formData, visitor_name: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Purpose of Visit</label>
                <input required type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" placeholder="Maintenance, Parent, Delivery..." value={formData.purpose} onChange={e => setFormData({...formData, purpose: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Visiting Student ID (Optional)</label>
                <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm" placeholder="e.g. 5" value={formData.student_id} onChange={e => setFormData({...formData, student_id: e.target.value || null})} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit" disabled={logMut.isPending} className="flex-1 py-3 bg-[#1e30b2] text-white rounded-xl font-bold text-sm hover:bg-indigo-800 transition-colors">Grant Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
