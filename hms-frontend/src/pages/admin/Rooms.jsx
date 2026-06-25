import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { roomService } from '../../services'

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-slate-100 rounded ${className}`} />
}

function OccupancyBar({ occupied, capacity }) {
  const pct = capacity > 0 ? (occupied / capacity) * 100 : 0
  const color = pct >= 100 ? 'bg-red-400' : pct >= 70 ? 'bg-amber-400' : 'bg-emerald-400'
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-bold text-slate-600 tabular-nums w-12 text-right">{occupied}/{capacity}</span>
    </div>
  )
}

function RoomTypeBadge({ type }) {
  const map = {
    single: 'bg-indigo-50 text-indigo-700',
    double: 'bg-blue-50 text-blue-700',
    triple: 'bg-purple-50 text-purple-700',
    dormitory: 'bg-slate-100 text-slate-600',
  }
  return (
    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full capitalize ${map[type] || 'bg-slate-100 text-slate-500'}`}>
      {type}
    </span>
  )
}

export default function AdminRooms() {
  const { data, isLoading } = useQuery({ queryKey: ['adminRooms'], queryFn: roomService.getAll })
  const rooms = data?.data || []

  // Derive unique blocks from room data
  const blocks = [...new Set(rooms.map(r => r.block).filter(Boolean))].sort()
  const [selectedBlock, setSelectedBlock] = useState(null)

  // Initialize selectedBlock once blocks load
  const activeBlock = selectedBlock ?? blocks[0] ?? null

  const totalBeds     = rooms.reduce((a, r) => a + r.capacity, 0)
  const occupiedBeds  = rooms.reduce((a, r) => a + r.occupied, 0)
  const available     = rooms.filter(r => r.is_available).length
  const full          = rooms.filter(r => !r.is_available).length

  // Rooms for the selected block
  const blockRooms = activeBlock ? rooms.filter(r => r.block === activeBlock) : []

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-1">
          Directory <span className="text-slate-300 mx-1">›</span> <span className="text-[#1e30b2]">Rooms</span>
        </div>
        <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Room Inventory</h2>
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Rooms',    value: rooms.length, icon: 'bed',            iconBg: 'bg-indigo-50 text-indigo-600' },
          { label: 'Total Beds',     value: totalBeds,    icon: 'king_bed',        iconBg: 'bg-blue-50 text-blue-600' },
          { label: 'Available',      value: available,    icon: 'check_circle',    iconBg: 'bg-emerald-50 text-emerald-600' },
          { label: 'Full',           value: full,         icon: 'block',           iconBg: 'bg-red-50 text-red-500' },
        ].map(({ label, value, icon, iconBg }) => (
          <div key={label} className="bg-white rounded-2xl p-5 shadow-sm flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
              <span className="material-symbols-outlined text-[20px]" style={{fontVariationSettings:"'FILL' 1"}}>{icon}</span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
              <p className="text-xl font-extrabold text-slate-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Block grid view */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Occupancy Progress */}
        <div className="bg-white rounded-3xl p-8 shadow-sm">
          <h4 className="font-bold text-slate-900 mb-1">Overall Occupancy</h4>
          <p className="text-xs text-slate-400 mb-6">{occupiedBeds} of {totalBeds} beds occupied</p>
          <div className="relative w-40 h-40 mx-auto">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" fill="transparent" r="16" stroke="#f1f5f9" strokeWidth="4" />
              <circle cx="18" cy="18" fill="transparent" r="16" stroke="#1e30b2"
                strokeDasharray={`${totalBeds > 0 ? (occupiedBeds/totalBeds*100) : 0} 100`}
                strokeWidth="4" strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-black text-slate-900">
                {totalBeds > 0 ? Math.round(occupiedBeds/totalBeds*100) : 0}%
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Occupied</span>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4 pt-4 border-t border-slate-50">
            {[
              { label: 'Occupied', value: occupiedBeds, color: 'text-[#1e30b2]' },
              { label: 'Available', value: totalBeds - occupiedBeds, color: 'text-emerald-500' },
              { label: 'Full Rooms', value: full, color: 'text-red-400' },
            ].map(({ label, value, color }) => (
              <div key={label} className="text-center">
                <p className={`text-xl font-extrabold ${color}`}>{value}</p>
                <p className="text-[10px] text-slate-400 font-medium mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Block overview grid (visual) — FIXED */}
        <div className="bg-white rounded-3xl p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h4 className="font-bold text-slate-900">Block Overview</h4>
            <div className="flex gap-2 flex-wrap">
              {isLoading
                ? <div className="h-7 w-20 bg-slate-100 rounded-lg animate-pulse" />
                : blocks.map(blk => (
                    <button
                      key={blk}
                      onClick={() => setSelectedBlock(blk)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        activeBlock === blk
                          ? 'bg-[#1e30b2] text-white shadow-sm'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      Block {blk}
                    </button>
                  ))
              }
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {isLoading
              ? Array(10).fill(0).map((_, i) => <div key={i} className="h-10 rounded-xl bg-slate-100 animate-pulse" />)
              : blockRooms.length === 0
                ? <div className="col-span-5 py-8 text-center text-slate-400 text-sm">No rooms in this block</div>
                : blockRooms.map(r => (
                    <div
                      key={r.id}
                      title={`Room ${r.room_no} (${r.occupied}/${r.capacity})`}
                      className={`h-10 rounded-xl flex items-center justify-center text-[11px] font-bold cursor-pointer transition-transform hover:scale-105 ${
                        !r.is_available
                          ? 'bg-[#1e30b2] text-white'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {r.room_no}
                    </div>
                  ))
            }
          </div>

          <div className="flex items-center gap-6 mt-5 pt-4 border-t border-slate-50">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#1e30b2] inline-block" />
              <span className="text-xs text-slate-500">Occupied</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-slate-200 inline-block" />
              <span className="text-xs text-slate-500">Available</span>
            </div>
            {activeBlock && (
              <span className="ml-auto text-[11px] font-semibold text-slate-400">
                {blockRooms.length} rooms in Block {activeBlock}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Rooms table */}
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        <div className="px-8 py-5 border-b border-slate-100">
          <h4 className="font-bold text-slate-900">All Rooms</h4>
        </div>
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-50">
              {['Room No', 'Block & Floor', 'Type', 'Occupancy', 'Status'].map(h => (
                <th key={h} className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array(4).fill(0).map((_,i) => (
                <tr key={i} className="border-b border-slate-50">
                  {Array(5).fill(0).map((__,j) => <td key={j} className="px-6 py-4"><Skeleton className="h-4 rounded" /></td>)}
                </tr>
              ))
            ) : rooms.length === 0 ? (
              <tr><td colSpan={5} className="py-16 text-center text-slate-400">No rooms configured.</td></tr>
            ) : (
              rooms.map(r => (
                <tr key={r.id} className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">
                  <td className="px-6 py-4 font-extrabold text-slate-900 text-base">{r.room_no}</td>
                  <td className="px-6 py-4 text-slate-500">Block {r.block} · Floor {r.floor}</td>
                  <td className="px-6 py-4"><RoomTypeBadge type={r.room_type} /></td>
                  <td className="px-6 py-4 w-52"><OccupancyBar occupied={r.occupied} capacity={r.capacity} /></td>
                  <td className="px-6 py-4">
                    {r.is_available ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" /> Available
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-50 text-red-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block" /> Full
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
