import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { attendanceService } from '../../services'
import toast from 'react-hot-toast'

const STATUS_COLORS = {
  present: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  absent:  'bg-red-100 text-red-700 border-red-200',
  late:    'bg-amber-100 text-amber-700 border-amber-200',
  leave:   'bg-blue-100 text-blue-700 border-blue-200',
}
const STATUS_ICONS = { present: 'check_circle', absent: 'cancel', late: 'schedule', leave: 'flight_takeoff' }

function StatCard({ label, value, icon, color }) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
        <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
      </div>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
        <p className="text-2xl font-black text-slate-900">{value ?? '—'}</p>
      </div>
    </div>
  )
}

function QRModal({ onClose }) {
  const [qrData, setQrData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const timerRef = useRef(null)

  const generate = async () => {
    setLoading(true)
    try {
      const d = await attendanceService.generateQR(5)
      setQrData(d)
      setCountdown(5 * 60)
    } catch (e) {
      toast.error(e?.response?.data?.error || 'Failed to generate QR')
    } finally { setLoading(false) }
  }

  useEffect(() => {
    if (countdown <= 0) return
    timerRef.current = setInterval(() => setCountdown(c => { if (c <= 1) { clearInterval(timerRef.current); return 0 } return c - 1 }), 1000)
    return () => clearInterval(timerRef.current)
  }, [countdown])

  const qrUrl = qrData ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData.token)}` : null

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-sm p-8 shadow-2xl relative">
        <button onClick={onClose} className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200">
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
        <h3 className="text-xl font-extrabold text-slate-900 mb-1">QR Attendance</h3>
        <p className="text-xs text-slate-400 mb-6">Generate a time-limited QR code for students to scan</p>
        {qrData ? (
          <>
            <div className="flex flex-col items-center gap-4">
              <img src={qrUrl} alt="QR Code" className="w-48 h-48 rounded-2xl border border-slate-100 shadow" />
              <div className={`px-4 py-2 rounded-full text-sm font-bold ${countdown > 60 ? 'bg-emerald-50 text-emerald-700' : countdown > 0 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600'}`}>
                {countdown > 0 ? `Expires in ${Math.floor(countdown / 60)}:${String(countdown % 60).padStart(2, '0')}` : 'QR Expired'}
              </div>
              <p className="text-[11px] text-slate-400 text-center">Date: {qrData.date}</p>
            </div>
            <button onClick={generate} disabled={loading} className="w-full mt-6 py-3 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800">
              Regenerate QR
            </button>
          </>
        ) : (
          <button onClick={generate} disabled={loading} className="w-full py-4 bg-[#1e30b2] text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-indigo-800">
            {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            <span className="material-symbols-outlined text-[20px]">qr_code</span>
            Generate QR Code
          </button>
        )}
      </div>
    </div>
  )
}

export default function WardenAttendance() {
  const qc = useQueryClient()
  const today = new Date().toISOString().split('T')[0]
  const [selectedDate, setSelectedDate] = useState(today)
  const [search, setSearch] = useState('')
  const [showQR, setShowQR] = useState(false)
  const [overrides, setOverrides] = useState({})   // { student_id: status }

  const { data: summaryData } = useQuery({
    queryKey: ['attSummary', selectedDate],
    queryFn: () => attendanceService.getSummary(selectedDate),
  })

  const { data: studentsData, isLoading } = useQuery({
    queryKey: ['attStudents', selectedDate],
    queryFn: () => attendanceService.getStudentsForDate(selectedDate),
    refetchOnWindowFocus: false,
  })

  const bulkMut = useMutation({
    mutationFn: ({ records, date }) => attendanceService.markBulk(records, date),
    onSuccess: () => {
      toast.success('Attendance saved!')
      qc.invalidateQueries(['attStudents', selectedDate])
      qc.invalidateQueries(['attSummary', selectedDate])
      setOverrides({})
    },
    onError: e => toast.error(e?.response?.data?.error || 'Save failed'),
  })

  const autoMut = useMutation({
    mutationFn: () => attendanceService.autoAbsent(selectedDate),
    onSuccess: () => { toast.success('Auto-absent applied'); qc.invalidateQueries(['attStudents', selectedDate]); qc.invalidateQueries(['attSummary', selectedDate]) },
    onError: e => toast.error(e?.response?.data?.error || 'Failed'),
  })

  const students = studentsData?.data || []
  const summary  = summaryData || {}
  const filtered = students.filter(s =>
    !search || s.name?.toLowerCase().includes(search.toLowerCase()) || s.roll_no?.toLowerCase().includes(search.toLowerCase())
  )

  const getStatus = (s) => overrides[s.student_id] ?? s.status ?? null

  const saveBulk = () => {
    const records = Object.entries(overrides).map(([sid, status]) => ({
      student_id: parseInt(sid), status,
    }))
    if (!records.length) return toast.error('No changes to save')
    bulkMut.mutate({ records, date: selectedDate })
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-1">
            Warden <span className="text-slate-300 mx-1">›</span> <span className="text-[#1e30b2]">Attendance</span>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Attendance</h2>
        </div>
        <div className="flex items-center gap-3">
          <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
            className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1e30b2]/20 shadow-sm" />
          <button onClick={() => setShowQR(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm">
            <span className="material-symbols-outlined text-[18px]">qr_code</span> QR
          </button>
          <button onClick={() => autoMut.mutate()} disabled={autoMut.isLoading}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 shadow-sm">
            <span className="material-symbols-outlined text-[18px]">auto_mode</span>
            {autoMut.isLoading ? 'Running…' : 'Auto-Absent'}
          </button>
        </div>
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Students" value={summary.total_students} icon="groups" color="bg-slate-100 text-slate-600" />
        <StatCard label="Present" value={summary.present} icon="check_circle" color="bg-emerald-50 text-emerald-600" />
        <StatCard label="Absent" value={summary.absent} icon="cancel" color="bg-red-50 text-red-500" />
        <StatCard label="Late" value={summary.late} icon="schedule" color="bg-amber-50 text-amber-500" />
      </div>

      {/* Attendance Table */}
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        <div className="px-8 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h4 className="font-bold text-slate-900">Mark Attendance — {selectedDate}</h4>
          <div className="flex items-center gap-3">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-400">search</span>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search students…"
                className="pl-9 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1e30b2]/20 w-56" />
              {search && (
                <button 
                  onClick={() => setSearch('')} 
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200 flex items-center justify-center w-5 h-5 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              )}
            </div>
            <button onClick={saveBulk} disabled={bulkMut.isLoading || !Object.keys(overrides).length}
              className="flex items-center gap-2 px-5 py-2 bg-[#1e30b2] text-white rounded-xl text-sm font-semibold hover:bg-indigo-800 disabled:opacity-50">
              {bulkMut.isLoading && <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              Save Changes {Object.keys(overrides).length > 0 && `(${Object.keys(overrides).length})`}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-50 bg-slate-50/60">
                {['Student', 'Roll No', 'Room', 'Status', 'Method', 'Override'].map(h => (
                  <th key={h} className="px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? Array(6).fill(0).map((_, i) => (
                <tr key={i} className="border-b border-slate-50">
                  {Array(6).fill(0).map((__, j) => <td key={j} className="px-6 py-4"><div className="h-4 bg-slate-100 rounded animate-pulse" /></td>)}
                </tr>
              )) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-16 text-center text-slate-400">No students found.</td></tr>
              ) : filtered.map(s => {
                const st = getStatus(s)
                return (
                  <tr key={s.student_id} className={`border-b border-slate-50 hover:bg-slate-50/60 transition-colors ${overrides[s.student_id] ? 'bg-indigo-50/30' : ''}`}>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-sm">
                          {s.name?.charAt(0)?.toUpperCase()}
                        </div>
                        <span className="font-semibold text-slate-800">{s.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[13px] text-slate-500">{s.roll_no}</td>
                    <td className="px-6 py-3.5 text-slate-500">{s.block ? `${s.block}-${s.room_no}` : '—'}</td>
                    <td className="px-6 py-3.5">
                      {st ? (
                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${STATUS_COLORS[st]}`}>
                          <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>{STATUS_ICONS[st]}</span>
                          {st.charAt(0).toUpperCase() + st.slice(1)}
                        </span>
                      ) : <span className="text-xs text-slate-400 italic">Not marked</span>}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-400 capitalize">{s.method || '—'}</td>
                    <td className="px-6 py-3.5">
                      <div className="flex gap-1">
                        {['present', 'absent', 'late', 'leave'].map(opt => (
                          <button key={opt} onClick={() => setOverrides(o => ({ ...o, [s.student_id]: opt }))}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-all border ${
                              st === opt
                                ? STATUS_COLORS[opt]
                                : 'bg-slate-50 text-slate-400 border-slate-200 hover:border-slate-300'
                            }`}>
                            {opt}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showQR && <QRModal onClose={() => setShowQR(false)} />}
    </div>
  )
}
