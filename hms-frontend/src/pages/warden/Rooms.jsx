import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentService, roomService } from '../../services'
import toast from 'react-hot-toast'

function Avatar({ name }) {
  const colors = ['bg-indigo-100 text-indigo-600','bg-blue-100 text-blue-600','bg-purple-100 text-purple-600','bg-teal-100 text-teal-600']
  const idx = (name?.charCodeAt(0) || 0) % colors.length
  return (
    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${colors[idx]}`}>
      {name?.charAt(0)?.toUpperCase()}
    </div>
  )
}

export default function WardenRooms() {
  const queryClient = useQueryClient()

  const { data: stdData, isLoading: isLoadingStd } = useQuery({
    queryKey: ['wardenStudents'],
    queryFn: () => studentService.getAll()
  })
  const { data: rmData } = useQuery({
    queryKey: ['availableRooms'],
    queryFn: roomService.getAvailable
  })

  const assignMut = useMutation({
    mutationFn: ({ sid, rid }) => roomService.assign(sid, rid),
    onSuccess: () => {
      toast.success('Room assigned successfully')
      queryClient.invalidateQueries(['wardenStudents'])
      queryClient.invalidateQueries(['availableRooms'])
    },
    onError: err => toast.error(err.response?.data?.message || 'Assignment failed')
  })

  const vacateMut = useMutation({
    mutationFn: sid => roomService.vacate(sid),
    onSuccess: () => {
      toast.success('Room vacated')
      queryClient.invalidateQueries(['wardenStudents'])
      queryClient.invalidateQueries(['availableRooms'])
    },
    onError: () => toast.error('Failed to vacate')
  })

  const students = stdData?.data || []
  const availableRooms = rmData?.data || []

  const assigned   = students.filter(s => s.room_id)
  const unassigned = students.filter(s => !s.room_id)

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Room Allocation</h2>
          <p className="text-slate-500 text-sm mt-1">Assign and manage student room allocations</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-white rounded-2xl px-5 py-3 shadow-sm flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px] text-emerald-600" style={{fontVariationSettings:"'FILL' 1"}}>check_circle</span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Assigned</p>
              <p className="text-xl font-extrabold text-slate-900">{assigned.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl px-5 py-3 shadow-sm flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px] text-amber-500" style={{fontVariationSettings:"'FILL' 1"}}>pending</span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Unassigned</p>
              <p className="text-xl font-extrabold text-slate-900">{unassigned.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Unassigned students — priority */}
      {unassigned.length > 0 && (
        <div>
          <h4 className="text-sm font-bold text-amber-600 uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">priority_high</span>
            Awaiting Allocation ({unassigned.length})
          </h4>
          <div className="bg-white rounded-3xl shadow-sm overflow-hidden border border-amber-100">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-amber-50 bg-amber-50/50">
                  <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-amber-700">Student</th>
                  <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-amber-700">Roll No</th>
                  <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-amber-700">Quick Assign</th>
                </tr>
              </thead>
              <tbody>
                {unassigned.map(s => (
                  <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} />
                        <div>
                          <p className="font-semibold text-slate-800">{s.name}</p>
                          <p className="text-xs text-slate-400">{s.department}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-[13px] text-slate-500">{s.roll_no}</td>
                    <td className="px-6 py-4">
                      <select
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 cursor-pointer min-w-[200px]"
                        defaultValue=""
                        disabled={assignMut.isLoading}
                        onChange={e => {
                          if (e.target.value) assignMut.mutate({ sid: s.id, rid: e.target.value })
                        }}
                      >
                        <option value="" disabled>— Select a room —</option>
                        {availableRooms.map(r => (
                          <option key={r.id} value={r.id}>
                            Block {r.block} · Room {r.room_no} ({r.occupied}/{r.capacity} beds)
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* All students table */}
      <div>
        <h4 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-3">All Students</h4>
        <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Student</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Current Room</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Change Room</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoadingStd ? (
                Array(5).fill(0).map((_,i) => (
                  <tr key={i} className="border-b border-slate-50">
                    {Array(4).fill(0).map((__,j) => <td key={j} className="px-6 py-4"><div className="h-4 bg-slate-100 rounded animate-pulse" /></td>)}
                  </tr>
                ))
              ) : (
                students.map(s => (
                  <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} />
                        <div>
                          <p className="font-semibold text-slate-800">{s.name}</p>
                          <p className="text-xs text-slate-400">{s.roll_no}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {s.room_id ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                          <span className="material-symbols-outlined text-[14px]">bed</span>
                          Block {s.block} · Room {s.room_no}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" /> Unassigned
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <select
                        className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer min-w-[180px]"
                        defaultValue=""
                        disabled={assignMut.isLoading}
                        onChange={e => { if (e.target.value) assignMut.mutate({ sid: s.id, rid: e.target.value }) }}
                      >
                        <option value="" disabled>— Quick Assign —</option>
                        {availableRooms.map(r => (
                          <option key={r.id} value={r.id}>Block {r.block} · {r.room_no} ({r.occupied}/{r.capacity})</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {s.room_id && (
                        <button
                          disabled={vacateMut.isLoading}
                          onClick={() => { if (window.confirm(`Vacate ${s.name} from Room ${s.room_no}?`)) vacateMut.mutate(s.id) }}
                          className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all ml-auto"
                        >
                          <span className="material-symbols-outlined text-[16px]">logout</span> Vacate
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
