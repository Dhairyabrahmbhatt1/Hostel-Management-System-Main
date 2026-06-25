import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { dashboardService } from '../../services'

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-slate-100 rounded-2xl ${className}`} />
}

export default function WardenDashboard() {
  const { data: dash, isLoading, error } = useQuery({
    queryKey: ['wardenDashboard'],
    queryFn: dashboardService.warden,
  })

  const d = dash?.data || {}
  const { students, rooms, complaints, pending_complaints } = d

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Warden's Overview</h2>
        <p className="text-slate-500 mt-1 text-sm">Monitoring activity for your blocks • {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </div>

      {/* Top Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Occupancy Card (featured) */}
        <div className="bg-gradient-to-br from-[#1e30b2] to-[#3b4cca] rounded-3xl p-8 text-white shadow-lg shadow-indigo-900/20 relative overflow-hidden">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/60 mb-2">Occupancy Rate</p>
          <p className="text-5xl font-black tracking-tighter">{rooms?.occupancy_pct ?? 0}%</p>
          <p className="text-white/70 text-sm mt-3 font-medium">{rooms?.occupied_beds ?? 0} Rooms Assigned</p>
          <p className="text-white/50 text-xs">Out of {rooms?.total_beds ?? 0} total capacity</p>
          <span className="material-symbols-outlined absolute -right-4 -bottom-4 text-white/10 text-[100px]" style={{fontVariationSettings:"'FILL' 1"}}>bed</span>
        </div>

        {/* Available Now */}
        <div className="bg-white rounded-3xl p-8 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400 mb-2">Available Now</p>
            <p className="text-5xl font-black text-slate-900">{rooms?.available_rooms ?? 0}</p>
          </div>
          <div className="mt-4">
            <p className="text-sm font-bold text-[#1e30b2]">Ready for Check-in</p>
            <p className="text-xs text-slate-400 mt-1">Unallocated students: {students?.unallocated ?? 0}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-4">
          <Link to="/warden/complaints" className="block bg-white rounded-3xl px-6 py-5 shadow-sm flex items-center justify-between hover:shadow-md transition-all cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px] text-red-500" style={{fontVariationSettings:"'FILL' 1"}}>emergency_home</span>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900 leading-none">{complaints?.pending ?? 0}</p>
                <p className="text-xs text-slate-400 mt-0.5">Pending Complaints</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-slate-300">chevron_right</span>
          </Link>
          <Link to="/warden/students" className="block bg-white rounded-3xl px-6 py-5 shadow-sm flex items-center justify-between hover:shadow-md transition-all cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px] text-indigo-600" style={{fontVariationSettings:"'FILL' 1"}}>event_available</span>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900 leading-none">{students?.total ?? 0}</p>
                <p className="text-xs text-slate-400 mt-0.5">Total Students</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-slate-300">chevron_right</span>
          </Link>
        </div>
      </div>

      {/* Recent Complaints */}
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-8 py-5 border-b border-slate-100">
          <h4 className="text-base font-bold text-slate-900">Pending Complaints — Action Required</h4>
          <Link to="/warden/complaints" className="text-sm font-bold text-[#1e30b2] hover:underline">View All</Link>
        </div>
        <div className="divide-y divide-slate-50">
          {!pending_complaints || pending_complaints.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <span className="material-symbols-outlined text-4xl text-emerald-300 mb-2 block">check_circle</span>
              All caught up! No pending complaints.
            </div>
          ) : (
            pending_complaints.slice(0, 5).map(c => (
              <div key={c.complaint_id} className="flex items-center justify-between px-8 py-5 hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                    <span className="material-symbols-outlined text-[18px] text-amber-500">report_problem</span>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{c.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">Student #{c.student_id} • {c.category}</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-600 uppercase tracking-wide">Pending</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
