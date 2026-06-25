import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { paymentService } from '../../services'
import toast from 'react-hot-toast'

function StatusPill({ status }) {
  const map = {
    paid:    { label: 'PAID',    cls: 'bg-emerald-50 text-emerald-600' },
    unpaid:  { label: 'UNPAID',  cls: 'bg-slate-100 text-slate-500' },
    pending: { label: 'PENDING', cls: 'bg-amber-50 text-amber-600' },
    failed:  { label: 'FAILED',  cls: 'bg-red-50 text-red-500' },
  }
  const { label = status, cls = 'bg-slate-100 text-slate-500' } = map[status] || {}
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full ${cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current inline-block" /> {label}
    </span>
  )
}

function ReceiptModal({ receipt, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <span className="material-symbols-outlined text-emerald-600 text-[28px]">receipt_long</span>
          </div>
          <h3 className="text-xl font-extrabold text-slate-900">Payment Receipt</h3>
          <p className="text-xs text-slate-400 mt-1">{receipt.receipt_no}</p>
        </div>
        <div className="space-y-3 text-sm">
          {[
            ['Student', receipt.student_name],
            ['Roll No', receipt.roll_no],
            ['Purpose', receipt.purpose],
            ['Total Fees', `₹${Number(receipt.total_amount).toFixed(2)}`],
            ['Amount Paid', `₹${Number(receipt.paid_amount).toFixed(2)}`],
            ['Remaining', `₹${Number(receipt.remaining_amount).toFixed(2)}`],
            ['Status', receipt.status?.toUpperCase()],
            ['Date', receipt.date_paid ? new Date(receipt.date_paid).toLocaleDateString('en-IN') : '—'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between py-2 border-b border-slate-50">
              <span className="text-slate-400 font-medium">{k}</span>
              <span className="font-bold text-slate-800">{v}</span>
            </div>
          ))}
        </div>
        <button onClick={onClose}
          className="w-full mt-6 py-2.5 rounded-xl text-sm font-semibold bg-[#1e30b2] text-white hover:bg-indigo-800 transition-colors">
          Close
        </button>
      </div>
    </div>
  )
}

export default function StudentPayments() {
  const [payModal, setPayModal]     = useState(null)   // { payment_id, remaining }
  const [payAmount, setPayAmount]   = useState('')
  const [receiptData, setReceiptData] = useState(null)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['paymentSummary'],
    queryFn:  paymentService.getSummary,
  })

  const payMut = useMutation({
    mutationFn: ({ id, amount }) => paymentService.pay(id, amount),
    onSuccess: () => {
      toast.success('Payment successful! 🎉')
      setPayModal(null)
      setPayAmount('')
      queryClient.invalidateQueries(['paymentSummary'])
      queryClient.invalidateQueries(['studentDashboard'])
    },
    onError: err => toast.error(err.response?.data?.message || 'Payment failed'),
  })

  const fetchReceipt = async (id) => {
    try {
      const res = await paymentService.getReceipt(id)
      setReceiptData(res.data)
    } catch { toast.error('Could not fetch receipt') }
  }

  const summary  = data?.data?.summary  || { total_fees: 0, total_paid: 0, total_remaining: 0, paid_pct: 0 }
  const payments = data?.data?.payments || []

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">My Payments</h2>
        <p className="text-slate-500 mt-1 text-sm">View your hostel fees, make payments, and download receipts.</p>
      </div>

      {/* Fee Summary Card */}
      {isLoading ? (
        <div className="h-44 bg-white rounded-3xl animate-pulse shadow-sm" />
      ) : (
        <div className="bg-gradient-to-br from-[#1e30b2] to-[#3b4cca] rounded-3xl p-8 text-white shadow-lg shadow-indigo-900/20 relative overflow-hidden">
          <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/5 rounded-full" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white/5 rounded-full" />
          <div className="relative z-10">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/60 mb-4">Fee Summary</p>
            <div className="grid grid-cols-3 gap-6 mb-6">
              {[
                { label: 'Total Fees', val: summary.total_fees },
                { label: 'Paid',       val: summary.total_paid },
                { label: 'Remaining',  val: summary.total_remaining },
              ].map(({ label, val }) => (
                <div key={label}>
                  <p className="text-2xl font-black">₹{Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                  <p className="text-white/60 text-xs mt-0.5">{label}</p>
                </div>
              ))}
            </div>
            {/* Progress bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-white/70">
                <span>Payment Progress</span>
                <span className="font-bold">{summary.paid_pct}%</span>
              </div>
              <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(summary.paid_pct, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment History */}
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900">Payment History</h3>
          <span className="text-xs text-slate-400">{payments.length} record{payments.length !== 1 ? 's' : ''}</span>
        </div>
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-50">
              {['Transaction ID', 'Purpose', 'Date', 'Status', 'Amount', 'Actions'].map(h => (
                <th key={h} className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array(3).fill(0).map((_, i) => (
                <tr key={i} className="border-b border-slate-50">
                  {Array(6).fill(0).map((__, j) => (
                    <td key={j} className="px-6 py-4"><div className="h-4 bg-slate-100 rounded animate-pulse" /></td>
                  ))}
                </tr>
              ))
            ) : payments.length === 0 ? (
              <tr><td colSpan={6} className="py-16 text-center text-slate-400">No payment records found.</td></tr>
            ) : (
              payments.map(p => (
                <tr key={p.payment_id} className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">
                  <td className="px-6 py-4 font-mono text-[12px] text-slate-500">
                    #TRX-{String(p.payment_id).padStart(5, '0')}
                  </td>
                  <td className="px-6 py-4 text-slate-600 text-[13px]">{p.purpose || 'Hostel Fee'}</td>
                  <td className="px-6 py-4 text-slate-500 text-[13px]">
                    {p.date_paid ? new Date(p.date_paid).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </td>
                  <td className="px-6 py-4"><StatusPill status={p.status} /></td>
                  <td className="px-6 py-4 font-bold text-slate-900">
                    ₹{Number(p.paid_amount || p.amount || 0).toFixed(2)}
                    {Number(p.remaining_amount) > 0 && (
                      <span className="text-xs text-red-400 ml-1">(₹{Number(p.remaining_amount).toFixed(2)} due)</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {(p.status === 'pending' || p.status === 'unpaid') && Number(p.remaining_amount) > 0 && (
                        <button
                          onClick={() => setPayModal({ payment_id: p.payment_id, remaining: p.remaining_amount })}
                          className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#1e30b2] text-white hover:bg-indigo-800 transition-colors flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[13px]">payment</span> Pay
                        </button>
                      )}
                      {p.status === 'paid' && (
                        <button
                          onClick={() => fetchReceipt(p.payment_id)}
                          className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[13px]">receipt_long</span> Receipt
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pay Modal */}
      {payModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl">
            <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-[28px] text-[#1e30b2]">payments</span>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 text-center mb-1">Make Payment</h3>
            <p className="text-slate-500 text-sm text-center mb-6">
              Remaining due: <span className="font-bold text-red-500">₹{Number(payModal.remaining).toFixed(2)}</span>
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Amount to Pay (₹)</label>
                <input
                  type="number" min="1" step="0.01"
                  max={payModal.remaining}
                  value={payAmount}
                  onChange={e => setPayAmount(e.target.value)}
                  placeholder={`Up to ₹${Number(payModal.remaining).toFixed(2)}`}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300"
                />
              </div>
              <button
                onClick={() => setPayAmount(String(payModal.remaining))}
                className="w-full py-2 rounded-xl text-xs font-bold text-[#1e30b2] bg-indigo-50 hover:bg-indigo-100 transition-colors"
              >
                Pay Full Amount (₹{Number(payModal.remaining).toFixed(2)})
              </button>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => { setPayModal(null); setPayAmount('') }}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button
                onClick={() => payMut.mutate({ id: payModal.payment_id, amount: parseFloat(payAmount) })}
                disabled={payMut.isPending || !payAmount || parseFloat(payAmount) <= 0}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-[#1e30b2] text-white hover:bg-indigo-800 disabled:opacity-60 flex items-center justify-center gap-2">
                {payMut.isPending && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                Pay Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {receiptData && <ReceiptModal receipt={receiptData} onClose={() => setReceiptData(null)} />}
    </div>
  )
}
