import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { paymentService } from '../../services'
import toast from 'react-hot-toast'

function Avatar({ name }) {
  const colors = ['bg-indigo-100 text-indigo-600','bg-blue-100 text-blue-600','bg-purple-100 text-purple-600','bg-teal-100 text-teal-600']
  const idx = (name?.charCodeAt(0) || 0) % colors.length
  return (
    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${colors[idx]}`}>
      {name?.charAt(0)?.toUpperCase() || '?'}
    </div>
  )
}

function StatusPill({ status }) {
  const map = {
    paid:    { label: 'PAID',    cls: 'bg-emerald-50 text-emerald-600' },
    unpaid:  { label: 'UNPAID',  cls: 'bg-slate-100    text-slate-500' },
    pending: { label: 'PENDING', cls: 'bg-amber-50   text-amber-600'  },
  }
  const { label = status, cls = 'bg-slate-100 text-slate-500' } = map[status] || {}
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current inline-block" /> {label}
    </span>
  )
}

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-slate-100 rounded ${className}`} />
}

export default function Payments() {
  const [tab, setTab] = useState('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form, setForm] = useState({ student_id: '', amount: '', status: 'paid' })
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({ queryKey: ['payments'], queryFn: paymentService.getAll })

  const createMut = useMutation({
    mutationFn: paymentService.create,
    onSuccess: () => {
      toast.success('Payment recorded')
      setIsModalOpen(false)
      setForm({ student_id: '', amount: '', status: 'paid' })
      queryClient.invalidateQueries(['payments'])
    },
    onError: err => toast.error(err.response?.data?.message || 'Failed to save payment')
  })

  const allPayments = data?.data || []
  const filtered = tab === 'all' ? allPayments : allPayments.filter(p => p.status === tab)

  const totalRevenue   = allPayments.filter(p => p.status === 'paid').reduce((a, p) => a + Number(p.amount), 0)
  const pendingRevenue = allPayments.filter(p => p.status !== 'paid').reduce((a, p) => a + Number(p.amount), 0)

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end justify-between">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Payment Management</h2>
          <p className="text-slate-500 text-sm mt-1">Oversee hostel revenue, track pending dues, and manage student financial records.</p>
        </div>

        {/* Stat chips */}
        <div className="flex gap-4 flex-shrink-0">
          <div className="bg-white rounded-2xl px-5 py-4 shadow-sm border border-slate-100 min-w-[130px]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Revenue</p>
            <p className="text-xl font-extrabold text-slate-900 mt-0.5">${totalRevenue.toLocaleString()}</p>
            <p className="text-[10px] text-emerald-600 font-bold mt-1 flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[12px]">arrow_upward</span> +12.5%
            </p>
          </div>
          <div className="bg-white rounded-2xl px-5 py-4 shadow-sm border border-slate-100 min-w-[130px]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Pending Dues</p>
            <p className="text-xl font-extrabold text-red-500 mt-0.5">${pendingRevenue.toLocaleString()}</p>
            <p className="text-[10px] text-slate-400 font-medium mt-1">{allPayments.filter(p=>p.status!=='paid').length} Students</p>
          </div>
          <div className="bg-gradient-to-br from-[#1e30b2] to-[#3b4cca] rounded-2xl px-5 py-4 shadow-sm min-w-[130px]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">Collected Today</p>
            <p className="text-xl font-extrabold text-white mt-0.5">${(allPayments.filter(p=>p.status==='paid').length * 50).toLocaleString()}</p>
            <p className="text-[10px] text-white/60 font-medium mt-1">{allPayments.filter(p=>p.status==='paid').length} Transactions</p>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        {/* Tabs + actions */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-wrap gap-3">
          <div className="flex gap-1 bg-slate-50 p-1 rounded-xl">
            {['all','paid','pending','unpaid'].map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-all ${tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {t === 'all' ? 'All Payments' : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-2 rounded-xl hover:bg-slate-100 transition-all">
              <span className="material-symbols-outlined text-[18px]">filter_list</span> Filter
            </button>
            <button className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-2 rounded-xl hover:bg-slate-100 transition-all">
              <span className="material-symbols-outlined text-[18px]">file_download</span> Export CSV
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1.5 bg-[#1e30b2] text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-indigo-800 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">add</span> Record Payment
            </button>
          </div>
        </div>

        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-50">
              {['Student','Transaction ID','Date','Status','Amount','Actions'].map(h => (
                <th key={h} className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array(4).fill(0).map((_,i) => (
                <tr key={i} className="border-b border-slate-50">
                  {Array(6).fill(0).map((__,j) => (
                    <td key={j} className="px-6 py-4"><Skeleton className="h-4 rounded" /></td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="py-16 text-center text-slate-400">No payments found.</td></tr>
            ) : (
              filtered.map(p => (
                <tr key={p.payment_id} className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={p.student_name || `S${p.student_id}`} />
                      <div>
                        <p className="font-semibold text-slate-800">{p.student_name || `Student #${p.student_id}`}</p>
                        <p className="text-xs text-slate-400">{p.roll_no || 'Room info'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-[12px] text-slate-500">#TRX-{String(p.payment_id).padStart(5,'0')}</td>
                  <td className="px-6 py-4 text-slate-500 text-[13px]">
                    {p.date_paid ? new Date(p.date_paid).toLocaleDateString('en-US', { day:'2-digit', month:'short', year:'numeric' }) : '—'}
                  </td>
                  <td className="px-6 py-4"><StatusPill status={p.status} /></td>
                  <td className="px-6 py-4 font-bold text-slate-900">${Number(p.amount).toFixed(2)}</td>
                  <td className="px-6 py-4">
                    {/* Admins/Wardens should record payments via the 'Record Payment' button at the top, not directly pay here. */}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {filtered.length > 0 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100">
            <p className="text-[13px] text-slate-500">Showing {filtered.length} of {allPayments.length} transactions</p>
            <div className="flex gap-1">
              <button className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-slate-100 rounded-lg">‹</button>
              <button className="w-8 h-8 flex items-center justify-center bg-[#1e30b2] text-white rounded-lg text-sm font-bold">1</button>
              <button className="w-8 h-8 flex items-center justify-center text-slate-500 hover:bg-slate-100 rounded-lg text-sm">2</button>
              <button className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-slate-100 rounded-lg">›</button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h4 className="font-bold text-slate-900">Payment Methods Distribution</h4>
            <span className="material-symbols-outlined text-slate-400 text-[20px]">bar_chart</span>
          </div>
          <div className="space-y-4">
            {[{label:'Card Payment', pct:65, color:'bg-[#1e30b2]'},{label:'Bank Transfer', pct:25, color:'bg-[#bdc3fa]'},{label:'Other', pct:10, color:'bg-slate-200'}].map(m => (
              <div key={m.label}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-slate-600 font-medium">{m.label}</span>
                  <span className="font-bold text-slate-800">({m.pct}%)</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${m.color} rounded-full`} style={{width:`${m.pct}%`}} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-8 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4">
            <span className="material-symbols-outlined text-[30px] text-[#1e30b2]" style={{fontVariationSettings:"'FILL' 1"}}>bolt</span>
          </div>
          <h4 className="text-lg font-extrabold text-slate-900 tracking-tight">Automate Your Billing</h4>
          <p className="text-slate-500 text-sm mt-2 mb-6 leading-relaxed max-w-xs">Set up recurring invoices and late fee reminders to reduce manual overhead by 40%.</p>
          <button className="px-6 py-2.5 bg-slate-100 text-slate-700 font-semibold rounded-xl text-sm hover:bg-slate-200 transition-colors">Configure Settings</button>
        </div>
      </div>

      {/* Add Payment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl">
            <h3 className="text-xl font-extrabold tracking-tight text-slate-900 mb-6">Record Payment</h3>
            <form className="space-y-4" onSubmit={e=>{e.preventDefault();createMut.mutate(form)}}>
              {[{label:'Student ID',key:'student_id',type:'number'},{label:'Amount ($)',key:'amount',type:'number'}].map(({label,key,type})=>(
                <div key={key}>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">{label}</label>
                  <input type={type} required value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all" />
                </div>
              ))}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Status</label>
                <select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none cursor-pointer">
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={()=>setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
                <button type="submit" disabled={createMut.isLoading}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#1e30b2] text-white hover:bg-indigo-800 disabled:opacity-60 flex items-center gap-2">
                  {createMut.isLoading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />} Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
