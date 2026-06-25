import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { dashboardService, roomService, roomChangeService } from '../../services'
import toast from 'react-hot-toast'

const statusConfig = {
  pending:  { cls: 'bg-amber-50 text-amber-700',   icon: 'schedule' },
  approved: { cls: 'bg-emerald-50 text-emerald-700', icon: 'check_circle' },
  rejected: { cls: 'bg-red-50 text-red-500',         icon: 'cancel' },
}

export default function StudentRoom() {
  const [requestModal, setRequestModal] = useState(false)
  const [form, setForm] = useState({ requested_room_id: '', reason: '' })
  const queryClient = useQueryClient()

  const { data: dash, isLoading } = useQuery({
    queryKey: ['studentDashboard'],
    queryFn:  dashboardService.student,
    retry: false,
  })

  const { data: availRooms } = useQuery({
    queryKey: ['availableRooms'],
    queryFn:  roomService.getAvailable,
    enabled: requestModal,
  })

  const { data: reqData } = useQuery({
    queryKey: ['myRoomRequests'],
    queryFn:  roomChangeService.getAll,
  })

  const submitMut = useMutation({
    mutationFn: roomChangeService.submit,
    onSuccess: () => {
      toast.success('Room change request submitted!')
      setRequestModal(false)
      setForm({ requested_room_id: '', reason: '' })
      queryClient.invalidateQueries(['myRoomRequests'])
    },
    onError: err => toast.error(err.response?.data?.message || 'Submission failed'),
  })

  const { room } = dash?.data || {}
  const myRequests = reqData?.data || []
  const availableRooms = availRooms?.data || []

  if (isLoading) return (
    <div className="space-y-6 max-w-3xl">
      <div className="h-10 w-52 bg-white rounded-2xl animate-pulse" />
      <div className="h-64 bg-white rounded-3xl animate-pulse" />
    </div>
  )

  if (!room) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="bg-white rounded-3xl p-12 text-center shadow-sm max-w-md">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center mx-auto mb-5">
          <span className="material-symbols-outlined text-[32px] text-amber-500">bed</span>
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 mb-2">No Room Assigned</h2>
        <p className="text-slate-500 text-sm leading-relaxed">You haven't been assigned a room yet. Please contact the warden office for allocation.</p>
      </div>
    </div>
  )

  const occupancyPct = room.capacity > 0 ? Math.round((room.occupied / room.capacity) * 100) : 0
  const hasPendingRequest = myRequests.some(r => r.status === 'pending')

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">My Room</h2>
          <p className="text-slate-500 text-sm mt-1">Your current room allocation details</p>
        </div>
        <button
          onClick={() => setRequestModal(true)}
          disabled={hasPendingRequest}
          title={hasPendingRequest ? 'You already have a pending room change request' : ''}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
          Request Room Change
        </button>
      </div>

      {/* Room Hero */}
      <div className="bg-gradient-to-br from-[#1e30b2] to-[#3b4cca] rounded-3xl p-8 text-white shadow-lg shadow-indigo-900/20 relative overflow-hidden">
        <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/5 rounded-full" />
        <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white/5 rounded-full" />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/60 mb-2">My Room</p>
            <h1 className="text-5xl font-black tracking-tighter">{room.block}-{room.room_no || room.floor}</h1>
            <p className="text-white/70 mt-2 text-sm">Block {room.block} · Floor {room.floor} · {room.room_type} room</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" fill="transparent" r="15" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
                <circle cx="18" cy="18" fill="transparent" r="15" stroke="white"
                  strokeDasharray={`${occupancyPct} 100`} strokeWidth="3" strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-black text-white">{occupancyPct}%</span>
              </div>
            </div>
            <div>
              <p className="text-white font-extrabold text-2xl">{room.occupied}/{room.capacity}</p>
              <p className="text-white/60 text-xs">Beds occupied</p>
            </div>
          </div>
        </div>
        <span className="material-symbols-outlined absolute -right-4 -bottom-4 text-white/10 text-[100px]" style={{ fontVariationSettings: "'FILL' 1" }}>bed</span>
      </div>

      {/* Detail Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { label: 'Room Number',  value: room.room_no || '—',  icon: 'tag',       iconBg: 'bg-indigo-50 text-indigo-600' },
          { label: 'Block',        value: `Block ${room.block}`, icon: 'apartment', iconBg: 'bg-blue-50 text-blue-600' },
          { label: 'Floor',        value: `Floor ${room.floor}`, icon: 'stairs',    iconBg: 'bg-purple-50 text-purple-600' },
          { label: 'Room Type',    value: room.room_type,  icon: 'hotel',          iconBg: 'bg-sky-50 text-sky-600' },
          { label: 'Total Beds',   value: room.capacity,   icon: 'bed',            iconBg: 'bg-teal-50 text-teal-600' },
          { label: 'Availability', value: room.is_available ? 'Space available' : 'Full', icon: room.is_available ? 'check_circle' : 'block', iconBg: room.is_available ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500' },
        ].map(({ label, value, icon, iconBg }) => (
          <div key={label} className="bg-white rounded-2xl p-5 shadow-sm flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
              <p className="text-base font-extrabold text-slate-900 capitalize mt-0.5">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Bed visual */}
      <div className="bg-white rounded-3xl p-8 shadow-sm">
        <h4 className="font-bold text-slate-900 mb-5">Bed Occupancy</h4>
        <div className="flex flex-wrap gap-3">
          {Array.from({ length: room.capacity }).map((_, i) => (
            <div key={i} className={`flex flex-col items-center justify-center w-16 h-16 rounded-2xl border-2 transition-all ${i < room.occupied ? 'bg-[#1e30b2] border-[#1e30b2] text-white' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
              <span className="material-symbols-outlined text-[20px]" style={i < room.occupied ? { fontVariationSettings: "'FILL' 1" } : {}}>bed</span>
              <span className="text-[10px] font-bold mt-0.5">Bed {i + 1}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-5 mt-5 pt-4 border-t border-slate-50">
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#1e30b2] inline-block" /><span className="text-xs text-slate-500">Occupied</span></div>
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-slate-200 inline-block" /><span className="text-xs text-slate-500">Available</span></div>
        </div>
      </div>

      {/* Room Change Requests */}
      {myRequests.length > 0 && (
        <div className="bg-white rounded-3xl p-6 shadow-sm">
          <h4 className="font-bold text-slate-900 mb-4">My Room Change Requests</h4>
          <div className="space-y-3">
            {myRequests.map(r => {
              const sc = statusConfig[r.status] || statusConfig.pending
              return (
                <div key={r.request_id} className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${sc.cls}`}>
                    <span className="material-symbols-outlined text-[18px]">{sc.icon}</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${sc.cls}`}>{r.status}</span>
                      <span className="text-xs text-slate-400">{new Date(r.created_at).toLocaleDateString('en-IN')}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800 mt-1">
                      {r.current_block}-{r.current_room_no} → {r.requested_block}-{r.requested_room_no}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{r.reason}</p>
                    {r.review_notes && (
                      <p className="text-xs text-slate-700 mt-1 bg-white rounded-lg px-2.5 py-1.5 border border-slate-100">
                        <span className="font-bold">Note: </span>{r.review_notes}
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Request Room Change Modal */}
      {requestModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl">
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">Request Room Change</h3>
            <p className="text-slate-500 text-sm mb-6">Select your preferred room and provide a reason.</p>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Preferred Room</label>
                <select value={form.requested_room_id} onChange={e => setForm({ ...form, requested_room_id: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none cursor-pointer">
                  <option value="">Select available room...</option>
                  {availableRooms.map(r => (
                    <option key={r.id} value={r.id}>
                      Block {r.block} - Room {r.room_no || r.id} ({r.room_type}, {r.occupied}/{r.capacity} occupied)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Reason</label>
                <textarea rows={4} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })}
                  placeholder="Explain why you need a room change..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button onClick={() => setRequestModal(false)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Cancel</button>
              <button
                onClick={() => submitMut.mutate(form)}
                disabled={submitMut.isPending || !form.requested_room_id || !form.reason.trim()}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#1e30b2] text-white hover:bg-indigo-800 disabled:opacity-60 flex items-center gap-2">
                {submitMut.isPending && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                Submit Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
