import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { dashboardService } from '../../services'

export default function StudentDashboard() {
  const { data: dash, isLoading, error } = useQuery({
    queryKey: ['studentDashboard'],
    queryFn: dashboardService.student,
    retry: false,
  })

  if (error?.response?.status === 404 || (!isLoading && !dash?.data?.profile)) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-white rounded-3xl p-12 text-center shadow-sm max-w-md">
          <span className="material-symbols-outlined text-5xl text-amber-300 block mb-4">person_search</span>
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">No Profile Linked</h2>
          <p className="text-slate-500 text-sm">Please ask the admin to link your login account to a student profile record.</p>
        </div>
      </div>
    )
  }

  const { profile, room, complaints, recent_complaints } = dash?.data || {}

  return (
    <div className="space-y-8">

      {/* Profile Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e30b2] to-[#3b4cca] p-8 shadow-lg shadow-indigo-900/20">
        <div className="absolute -top-10 -right-10 w-52 h-52 bg-white/5 rounded-full" />
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/5 rounded-full" />
        <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white text-3xl font-black border border-white/20 flex-shrink-0">
            {profile?.name?.charAt(0) || '?'}
          </div>
          <div className="text-center sm:text-left">
            {isLoading ? (
              <div className="space-y-2">
                <div className="h-7 w-48 bg-white/20 rounded-xl animate-pulse" />
                <div className="h-4 w-36 bg-white/15 rounded-xl animate-pulse" />
              </div>
            ) : (
              <>
                <h1 className="text-2xl font-extrabold text-white tracking-tight">{profile?.name}</h1>
                <p className="text-white/70 mt-1">{profile?.department} · Year {profile?.year}</p>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
                  {[profile?.roll_no, profile?.email, profile?.phone].filter(Boolean).map(v => (
                    <span key={v} className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white/15 text-white/90">{v}</span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            label: 'Current Room',
            value: room ? `${room.block}-${room.room_no}` : 'Unassigned',
            icon: 'bed',
            iconBg: room ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400',
            sub: room ? `Floor ${room.floor} · ${room.room_type}` : 'Contact warden to assign',
          },
          {
            label: 'Open Complaints',
            value: (complaints?.pending ?? 0) + (complaints?.in_progress ?? 0),
            icon: 'report_problem',
            iconBg: 'bg-amber-50 text-amber-500',
            sub: `${complaints?.resolved ?? 0} resolved`,
          },
          {
            label: 'Year of Study',
            value: profile?.year ?? '—',
            icon: 'school',
            iconBg: 'bg-indigo-50 text-indigo-600',
            sub: profile?.department ?? '—',
          },
        ].map(({ label, value, icon, iconBg, sub }) => (
          <div key={label} className="bg-white rounded-3xl p-6 shadow-sm flex items-start gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
              <span className="material-symbols-outlined text-[22px]" style={{fontVariationSettings:"'FILL' 1"}}>{icon}</span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
              <p className="text-2xl font-extrabold text-slate-900 leading-tight">{isLoading ? '—' : value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{isLoading ? '...' : sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Grid: Room Detail + Complaints */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Room Card */}
        <div className="bg-white rounded-3xl p-8 shadow-sm">
          <h4 className="font-bold text-slate-900 mb-6">Room Details</h4>
          {isLoading ? (
            <div className="space-y-3">
              {Array(4).fill(0).map((_,i) => <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse" />)}
            </div>
          ) : !room ? (
            <div className="text-center py-8">
              <span className="material-symbols-outlined text-4xl text-slate-200 block mb-2">bed</span>
              <p className="text-slate-400 text-sm">No room assigned yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {[
                { label: 'Room Number', value: `${room.block}-${room.room_no}` },
                { label: 'Block', value: `Block ${room.block}` },
                { label: 'Floor', value: `Floor ${room.floor}` },
                { label: 'Room Type', value: room.room_type },
                { label: 'Capacity', value: `${room.occupied} / ${room.capacity} beds occupied` },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center py-2.5 border-b border-slate-50 last:border-0">
                  <span className="text-sm text-slate-500 font-medium">{label}</span>
                  <span className="text-sm font-bold text-slate-800 capitalize">{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Complaints */}
        <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
          <div className="px-8 py-5 border-b border-slate-100 flex justify-between items-center">
            <h4 className="font-bold text-slate-900">Recent Complaints</h4>
            <Link to="/student/complaints" className="text-sm font-bold text-[#1e30b2] hover:underline">View All</Link>
          </div>
          <div className="divide-y divide-slate-50">
            {isLoading ? (
              Array(3).fill(0).map((_,i) => <div key={i} className="m-4 h-14 bg-slate-100 rounded-2xl animate-pulse" />)
            ) : !recent_complaints?.length ? (
              <div className="py-10 text-center text-slate-400">
                <span className="material-symbols-outlined text-4xl text-slate-200 block mb-2">chat_bubble_outline</span>
                No complaints filed yet.
              </div>
            ) : (
              recent_complaints.map(c => (
                <div key={c.complaint_id} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
                      <span className="material-symbols-outlined text-[16px] text-indigo-500">report</span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{c.title}</p>
                      <p className="text-xs text-slate-400">{c.category}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                    c.status === 'resolved' ? 'bg-emerald-50 text-emerald-600' :
                    c.status === 'in_progress' ? 'bg-blue-50 text-blue-600' :
                    'bg-amber-50 text-amber-600'
                  }`}>{c.status.replace('_', ' ')}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
