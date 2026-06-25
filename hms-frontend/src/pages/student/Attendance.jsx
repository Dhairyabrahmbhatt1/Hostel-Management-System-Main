import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { attendanceService } from '../../services'

const STATUS_COLORS = {
  present: 'bg-emerald-100 text-emerald-700',
  absent:  'bg-red-100 text-red-700',
  late:    'bg-amber-100 text-amber-700',
  leave:   'bg-blue-100 text-blue-700',
}
const STATUS_ICONS = { present: 'check_circle', absent: 'cancel', late: 'schedule', leave: 'flight_takeoff' }
const STATUS_DOT   = { present: 'bg-emerald-500', absent: 'bg-red-500', late: 'bg-amber-400', leave: 'bg-blue-500' }

function CircleStat({ label, value, color, total }) {
  const pct = total > 0 ? (value / total) * 100 : 0
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-20 h-20">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="15" fill="transparent" stroke="#f1f5f9" strokeWidth="4" />
          <circle cx="18" cy="18" r="15" fill="transparent" stroke={color}
            strokeDasharray={`${pct} 100`} strokeWidth="4" strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-black text-slate-900">{value}</span>
        </div>
      </div>
      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{label}</span>
    </div>
  )
}

export default function StudentAttendance() {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['myAttendance'],
    queryFn: () => attendanceService.getMe(),
  })

  const stats   = data?.stats || {}
  const records = data?.records || []
  const total   = stats.total_days || 0
  const pct     = stats.attendance_pct ?? 0

  const filtered = records.filter(r => {
    if (filter !== 'all' && r.status !== filter) return false
    if (search) {
      const d = r.date || ''
      return d.includes(search)
    }
    return true
  })

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-1">
          Student <span className="text-slate-300 mx-1">›</span> <span className="text-[#1e30b2]">Attendance</span>
        </div>
        <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">My Attendance</h2>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Percentage card */}
        <div className="bg-white rounded-3xl p-8 shadow-sm flex flex-col items-center gap-6">
          <div className="relative w-36 h-36">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15" fill="transparent" stroke="#f1f5f9" strokeWidth="4" />
              <circle cx="18" cy="18" r="15" fill="transparent" stroke="#1e30b2"
                strokeDasharray={`${pct} 100`} strokeWidth="4" strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-slate-900">{isLoading ? '—' : `${pct}%`}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Attendance</span>
            </div>
          </div>
          <div className="flex gap-8">
            <CircleStat label="Present" value={stats.present_count || 0} color="#10b981" total={total} />
            <CircleStat label="Absent"  value={stats.absent_count  || 0} color="#ef4444" total={total} />
            <CircleStat label="Late"    value={stats.late_count    || 0} color="#f59e0b" total={total} />
            <CircleStat label="Leave"   value={stats.leave_count   || 0} color="#3b82f6" total={total} />
          </div>
        </div>

        {/* Quick summary */}
        <div className="bg-white rounded-3xl p-8 shadow-sm">
          <h4 className="font-bold text-slate-900 mb-6">Quick Summary</h4>
          <div className="space-y-4">
            {[
              { label: 'Total Days Recorded', value: total, icon: 'calendar_month', color: 'bg-slate-100 text-slate-600' },
              { label: 'Present Days',         value: stats.present_count || 0, icon: 'check_circle', color: 'bg-emerald-50 text-emerald-600' },
              { label: 'Absent Days',          value: stats.absent_count  || 0, icon: 'cancel',       color: 'bg-red-50 text-red-500' },
              { label: 'Late Entries',         value: stats.late_count    || 0, icon: 'schedule',     color: 'bg-amber-50 text-amber-500' },
              { label: 'Leave Days',           value: stats.leave_count   || 0, icon: 'flight_takeoff',color: 'bg-blue-50 text-blue-500' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                  </div>
                  <span className="text-sm font-semibold text-slate-700">{label}</span>
                </div>
                <span className="text-lg font-extrabold text-slate-900">{isLoading ? '—' : value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        <div className="px-8 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h4 className="font-bold text-slate-900">Attendance History</h4>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
              {['all', 'present', 'absent', 'late', 'leave'].map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                    filter === f ? 'bg-white text-[#1e30b2] shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}>
                  {f}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input type="date" value={search} onChange={e => setSearch(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1e30b2]/20 w-44" />
              {search && (
                <button 
                  onClick={() => setSearch('')}
                  className="px-3 py-2 text-xs font-bold text-slate-500 hover:text-red-600 bg-slate-100 hover:bg-red-50 rounded-xl transition-all flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">close</span> Clear
                </button>
              )}
            </div>
          </div>
        </div>
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-50 bg-slate-50/60">
              {['Date', 'Status', 'Method', 'Check-In', 'Remarks'].map(h => (
                <th key={h} className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? Array(5).fill(0).map((_, i) => (
              <tr key={i} className="border-b border-slate-50">
                {Array(5).fill(0).map((__, j) => <td key={j} className="px-6 py-4"><div className="h-4 bg-slate-100 rounded animate-pulse" /></td>)}
              </tr>
            )) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="py-16 text-center text-slate-400">No attendance records.</td></tr>
            ) : filtered.map((r, i) => (
              <tr key={i} className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">
                <td className="px-6 py-4 font-semibold text-slate-800">
                  {new Date(r.date).toLocaleDateString('en-IN', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                </td>
                <td className="px-6 py-4">
                  {r.status ? (
                    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_COLORS[r.status]}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[r.status]}`} />
                      {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </span>
                  ) : '—'}
                </td>
                <td className="px-6 py-4 capitalize text-slate-500 text-xs">{r.method || '—'}</td>
                <td className="px-6 py-4 text-slate-500 text-xs">
                  {r.check_in_time ? new Date(r.check_in_time).toLocaleTimeString() : '—'}
                </td>
                <td className="px-6 py-4 text-slate-500 text-xs">{r.remarks || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
