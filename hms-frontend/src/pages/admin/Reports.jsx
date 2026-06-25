import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { reportService, exportService } from '../../services'

export default function Reports() {
  const [exportFilters, setExportFilters] = useState({ from: '', to: '', status: 'all' })
  const { data: qData, isLoading } = useQuery({ queryKey: ['reports'], queryFn: reportService.get })
  const r = qData?.data || { financials: [], complaints: [] }

  const totalRevenue = r.financials.reduce((acc, f) => acc + (f.status === 'paid' ? Number(f.total) : 0), 0)
  const totalPending = r.financials.reduce((acc, f) => acc + (f.status !== 'paid' ? Number(f.total) : 0), 0)
  const totalComplaints = r.complaints.reduce((a, b) => a + Number(b.total), 0)

  const handleExport = (type) => {
    const params = {}
    if (exportFilters.from)   params.from = exportFilters.from
    if (exportFilters.to)     params.to   = exportFilters.to
    if (exportFilters.status && exportFilters.status !== 'all') params.status = exportFilters.status
    exportService[type]?.(params)
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Analytics & Reports</h2>
          <p className="text-slate-500 mt-1 text-sm">Comprehensive hostel data, exportable financials, and performance metrics.</p>
        </div>
      </div>

      {/* Summary cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-40 bg-white rounded-3xl animate-pulse shadow-sm" />
          <div className="h-40 bg-white rounded-3xl animate-pulse shadow-sm" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 text-white rounded-3xl p-8 shadow-lg shadow-emerald-900/20">
            <span className="material-symbols-outlined text-emerald-300 text-5xl mb-4">account_balance</span>
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-200 mb-1">Total Revenue Collected</p>
            <h3 className="text-4xl font-black">₹{totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</h3>
            <p className="text-sm font-medium mt-4 bg-white/20 inline-block px-3 py-1 rounded-full border border-white/20">
              ₹{totalPending.toLocaleString('en-IN', { minimumFractionDigits: 2 })} pending dues
            </p>
          </div>

          <div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-sm">
            <h4 className="font-bold text-slate-900 tracking-tight mb-6">Complaint Distribution</h4>
            <div className="space-y-3">
              {r.complaints.length === 0 ? <p className="text-sm text-slate-400">No data</p> :
                r.complaints.map(c => (
                  <div key={c.status} className="flex items-center justify-between">
                    <span className="text-sm font-bold capitalize text-slate-600">{c.status?.replace('_', ' ')}</span>
                    <div className="flex-1 mx-4 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${c.status === 'resolved' ? 'bg-emerald-500' : c.status === 'pending' ? 'bg-amber-400' : 'bg-blue-500'}`}
                        style={{ width: `${Math.max((Number(c.total) / totalComplaints) * 100, 5)}%`, transition: 'width 0.7s' }} />
                    </div>
                    <span className="font-black text-slate-900 w-6 text-right">{c.total}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Export Section */}
      <div className="bg-white rounded-3xl shadow-sm p-8">
        <h3 className="text-xl font-extrabold text-slate-900 mb-2">Export Data</h3>
        <p className="text-slate-500 text-sm mb-6">Download records as CSV with optional filters.</p>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">From Date</label>
            <input type="date" value={exportFilters.from} onChange={e => setExportFilters(f => ({ ...f, from: e.target.value }))}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">To Date</label>
            <input type="date" value={exportFilters.to} onChange={e => setExportFilters(f => ({ ...f, to: e.target.value }))}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Status Filter</label>
            <select value={exportFilters.status} onChange={e => setExportFilters(f => ({ ...f, status: e.target.value }))}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none cursor-pointer">
              {['all', 'paid', 'pending', 'unpaid'].map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
            </select>
          </div>
        </div>

        {/* Export buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { key: 'payments', label: 'Payments CSV', icon: 'payments', color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200' },
            { key: 'students', label: 'Students CSV', icon: 'school', color: 'bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200' },
            { key: 'complaints', label: 'Complaints CSV', icon: 'report_problem', color: 'bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200' },
          ].map(({ key, label, icon, color }) => (
            <button key={key} onClick={() => handleExport(key)}
              className={`flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold border transition-all ${color}`}>
              <span className="material-symbols-outlined text-[20px]">{icon}</span>
              <span>Download {label}</span>
              <span className="material-symbols-outlined text-[16px]">download</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
