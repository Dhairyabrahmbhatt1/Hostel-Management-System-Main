import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { dashboardService } from '../../services'
import ComplaintAnalyticsWidget from '../../components/ComplaintAnalyticsWidget'
import RoomOccupancyWidget from '../../components/RoomOccupancyWidget'

function MetricCard({ icon, iconBg, value, label, badge, badgeStyle }) {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-transparent hover:border-indigo-100 hover:shadow-md transition-all group">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-2xl ${iconBg}`}>
          <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings:"'FILL' 1"}}>{icon}</span>
        </div>
        {badge && (
          <span className={`text-[10px] font-bold px-2 py-1 rounded-lg flex items-center gap-0.5 ${badgeStyle}`}>
            {badge}
          </span>
        )}
      </div>
      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400 mb-1">{label}</p>
      <p className="text-3xl font-extrabold text-slate-900">{value ?? <span className="animate-pulse bg-slate-100 rounded w-20 h-8 block" />}</p>
    </div>
  )
}

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-2xl bg-slate-100 ${className}`} />
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [timeFilter, setTimeFilter] = useState('Last 30 Days')
  const [isFilterOpen, setIsFilterOpen] = useState(false)

  const { data: dash, isLoading, error } = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: dashboardService.admin,
  })

  const d = dash?.data || {}
  const { students, rooms, complaints, recent_complaints } = d

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Good Morning, Admin 👋</h2>
          <p className="text-slate-500 mt-1 text-sm">Here's what's happening at the hostel today.</p>
        </div>
        <div className="relative">
          <button 
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="flex items-center gap-2 bg-white border border-slate-200 shadow-sm px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">calendar_today</span>
            {timeFilter}
            <span className="material-symbols-outlined text-[18px]">expand_more</span>
          </button>
          {isFilterOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-100 rounded-xl shadow-xl z-20 py-2 overflow-hidden">
              {['Today', 'Last 7 Days', 'Last 30 Days', 'This Year'].map(opt => (
                <button 
                  key={opt}
                  onClick={() => {
                    setTimeFilter(opt)
                    setIsFilterOpen(false)
                    // Note: Backend doesn't support date filtering yet, so data won't change
                  }}
                  className={`block w-full text-left px-4 py-2 text-sm transition-colors ${timeFilter === opt ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600 hover:bg-slate-50 font-medium'}`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Metric Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            icon="groups" iconBg="bg-indigo-50 text-indigo-700"
            label="Total Students" value={students?.total}
            badge={<><span className="material-symbols-outlined text-[14px]">arrow_upward</span>12%</>}
            badgeStyle="bg-emerald-50 text-emerald-600"
          />
          <MetricCard
            icon="bedroom_parent" iconBg="bg-blue-50 text-blue-700"
            label="Total Rooms" value={rooms?.total_rooms}
            badge="Stable" badgeStyle="bg-slate-100 text-slate-500"
          />
          <MetricCard
            icon="account_balance_wallet" iconBg="bg-orange-50 text-orange-700"
            label="Available Rooms" value={rooms?.available_rooms}
            badge={<><span className="material-symbols-outlined text-[14px]">arrow_upward</span>8.4%</>}
            badgeStyle="bg-emerald-50 text-emerald-600"
          />
          <MetricCard
            icon="emergency_home" iconBg="bg-red-50 text-red-600"
            label="Pending Complaints" value={complaints?.pending}
            badge={<><span className="material-symbols-outlined text-[14px]">priority_high</span>Urgent</>}
            badgeStyle="bg-red-50 text-red-500"
          />
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Bar Chart — Occupancy */}
        <div className="lg:col-span-2 h-[460px]">
          <RoomOccupancyWidget />
        </div>

        {/* Donut — Complaint Distribution */}
        <div className="h-[460px]">
          <ComplaintAnalyticsWidget onFilterClick={(status) => navigate(`/admin/complaints?tab=${status}`)} />
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Recent Leave/Complaints */}
        <div className="lg:col-span-3 bg-white rounded-3xl p-8 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h4 className="text-lg font-bold text-slate-900 tracking-tight">Recent Complaints</h4>
            <Link to="/admin/complaints" className="text-sm font-bold text-[#1e30b2] hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {!recent_complaints || recent_complaints.length === 0 ? (
              <p className="text-center text-slate-400 py-8">No recent complaints.</p>
            ) : (
              recent_complaints.slice(0, 4).map(c => (
                <div key={c.complaint_id} className="flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-100 to-indigo-200 flex items-center justify-center">
                      <span className="material-symbols-outlined text-[18px] text-indigo-600">person</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{c.title}</p>
                      <p className="text-xs text-slate-400">Student ID: {c.student_id} • {c.category}</p>
                    </div>
                  </div>
                  <StatusChip status={c.status} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {/* CTA Card */}
          <div className="bg-gradient-to-br from-[#1e30b2] to-[#3b4cca] rounded-3xl p-8 text-white relative overflow-hidden shadow-lg shadow-indigo-900/20">
            <div className="relative z-10">
              <h4 className="text-xl font-extrabold tracking-tight">Need to assign a room?</h4>
              <p className="text-white/70 text-sm mt-2 mb-6 leading-relaxed">Quickly find available beds and assign them to incoming students.</p>
              <Link to="/admin/rooms" className="inline-block bg-white text-[#1e30b2] px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-50 transition-colors shadow-sm">
                Launch Assigner
              </Link>
            </div>
            <span className="material-symbols-outlined absolute -right-5 -bottom-5 text-white/10 text-[110px]" style={{fontVariationSettings:"'FILL' 1"}}>bed</span>
          </div>

          {/* Quick Stats */}
          <div className="bg-white rounded-3xl p-6 shadow-sm">
            <h4 className="text-base font-bold text-slate-900 tracking-tight mb-4">Quick Overview</h4>
            <div className="space-y-3">
              {[
                { label: 'Occupancy Rate', value: `${rooms?.occupancy_pct ?? 0}%`, icon: 'donut_large', color: 'text-indigo-600' },
                { label: 'Unresolved Issues', value: `${(complaints?.pending ?? 0) + (complaints?.in_progress ?? 0)}`, icon: 'emergency', color: 'text-red-500' },
                { label: 'Total Beds', value: rooms?.total_beds ?? 0, icon: 'bed', color: 'text-blue-500' },
              ].map(({ label, value, icon, color }) => (
                <div key={label} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[18px] ${color}`}>{icon}</span>
                    <span className="text-sm text-slate-500 font-medium">{label}</span>
                  </div>
                  <span className="text-sm font-bold text-slate-900">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatusChip({ status }) {
  const styles = {
    pending:     'bg-amber-50 text-amber-700',
    in_progress: 'bg-blue-50 text-blue-700',
    resolved:    'bg-emerald-50 text-emerald-700',
  }
  return (
    <span className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wide ${styles[status] ?? 'bg-slate-100 text-slate-500'}`}>
      {status?.replace('_', ' ')}
    </span>
  )
}
