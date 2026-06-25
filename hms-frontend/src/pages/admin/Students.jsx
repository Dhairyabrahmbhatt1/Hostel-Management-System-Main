import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentService } from '../../services'
import { Button } from '../../components/Button'
import toast from 'react-hot-toast'

function Avatar({ name }) {
  const colors = ['bg-indigo-100 text-indigo-600','bg-blue-100 text-blue-600','bg-purple-100 text-purple-600','bg-pink-100 text-pink-600','bg-teal-100 text-teal-600']
  const idx = (name?.charCodeAt(0) || 0) % colors.length
  return (
    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${colors[idx]}`}>
      {name?.charAt(0).toUpperCase()}
    </div>
  )
}

function StatusPill({ status }) {
  if (status === 'active' || status === true) return (
    <span className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" /> Active
    </span>
  )
  return (
    <span className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-500">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-300 inline-block" /> Unassigned
    </span>
  )
}

function RoomChip({ roomNo, block }) {
  if (!roomNo) return <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-400">NA</span>
  return <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">{block}-{roomNo}</span>
}

function SkeletonRow() {
  return (
    <tr className="border-b border-slate-50">
      {[1,2,3,4,5,6].map(i => (
        <td key={i} className="px-5 py-4">
          <div className="h-4 bg-slate-100 rounded animate-pulse" />
        </td>
      ))}
    </tr>
  )
}

export default function AdminStudents() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Students')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10
  
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState({ user_id: '', name: '', roll_no: '', department: '', year: 1, phone: '', email: '' })
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['adminStudents', search],
    queryFn: () => studentService.getAll(search),
    keepPreviousData: true,
  })

  const createMut = useMutation({
    mutationFn: studentService.create,
    onSuccess: () => {
      toast.success('Student added successfully')
      setIsModalOpen(false)
      setFormData({ user_id: '', name: '', roll_no: '', department: '', year: 1, phone: '', email: '' })
      queryClient.invalidateQueries(['adminStudents'])
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add student')
  })

  const deleteMut = useMutation({
    mutationFn: studentService.delete,
    onSuccess: () => { toast.success('Student deleted'); queryClient.invalidateQueries(['adminStudents']) },
    onError: () => toast.error('Failed to delete')
  })

  const students = data?.data || []

  // Filtering
  let filteredStudents = students;
  if (statusFilter === 'Active') {
    filteredStudents = filteredStudents.filter(s => s.room_id);
  } else if (statusFilter === 'Unassigned') {
    filteredStudents = filteredStudents.filter(s => !s.room_id);
  }

  // Pagination
  const totalPages = Math.ceil(filteredStudents.length / pageSize) || 1;
  const paginatedStudents = filteredStudents.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-1">
            Directory <span className="text-slate-300 mx-1">›</span> <span className="text-[#1e30b2]">Students</span>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Student Directory</h2>
        </div>
        <div className="flex items-center gap-3 bg-white rounded-2xl px-5 py-3 shadow-sm border border-slate-100">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px] text-indigo-600" style={{fontVariationSettings:"'FILL' 1"}}>group</span>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Students</p>
            <p className="text-xl font-extrabold text-slate-900 leading-none">{students.length.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Filters row */}
      <div className="bg-white rounded-2xl p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
            className="w-full pl-10 pr-9 py-2 bg-slate-50 rounded-xl text-sm border-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 placeholder:text-slate-400 transition-all"
            placeholder="Search by name or roll number..."
          />
          {search && (
            <button 
              onClick={() => { setSearch(''); setCurrentPage(1); }} 
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200 flex items-center justify-center w-5 h-5 transition-colors z-10"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>
        <select 
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }}
          className="pl-4 pr-8 py-2 bg-slate-50 rounded-xl text-sm text-slate-600 border-none focus:outline-none cursor-pointer font-medium"
        >
          <option>All Students</option>
          <option>Active</option>
          <option>Unassigned</option>
        </select>
        <button
          onClick={() => setIsModalOpen(true)}
          className="ml-auto flex items-center gap-2 bg-[#1e30b2] text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-800 transition-colors shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span> Add Student
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Student</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Student ID</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Room</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Status</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Phone</th>
              <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array(4).fill(0).map((_, i) => <SkeletonRow key={i} />)
            ) : paginatedStudents.length === 0 ? (
              <tr><td colSpan={6} className="py-16 text-center text-slate-400">No students found.</td></tr>
            ) : (
              paginatedStudents.map(s => (
                <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={s.name} />
                      <div>
                        <p className="font-semibold text-slate-800 leading-none">{s.name}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{s.email || `${s.roll_no?.toLowerCase()}@hostel.edu`}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-[13px] text-slate-500">#{s.roll_no}</td>
                  <td className="px-6 py-4"><RoomChip roomNo={s.room_no} block={s.block} /></td>
                  <td className="px-6 py-4"><StatusPill status={s.room_id ? 'active' : null} /></td>
                  <td className="px-6 py-4 text-slate-500 text-[13px]">{s.phone || '—'}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all">
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button
                        className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                        onClick={() => { if(window.confirm('Delete this student?')) deleteMut.mutate(s.id) }}
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {filteredStudents.length > 0 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100">
            <p className="text-[13px] text-slate-500">
              Showing <strong>{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredStudents.length)}</strong> of <strong>{filteredStudents.length}</strong> students
            </p>
            <div className="flex items-center gap-1">
              <button 
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-slate-100 rounded-lg text-sm disabled:opacity-50 disabled:hover:bg-transparent"
              >
                ‹
              </button>
              
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                // simple pagination window
                let pageNum = currentPage;
                if (totalPages <= 5) pageNum = i + 1;
                else if (currentPage <= 3) pageNum = i + 1;
                else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                else pageNum = currentPage - 2 + i;

                return (
                  <button 
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm ${currentPage === pageNum ? 'bg-[#1e30b2] text-white font-bold' : 'text-slate-500 hover:bg-slate-100'}`}
                  >
                    {pageNum}
                  </button>
                )
              })}

              <button 
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-slate-100 rounded-lg text-sm disabled:opacity-50 disabled:hover:bg-transparent"
              >
                ›
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-lg p-8 shadow-2xl">
            <h3 className="text-xl font-extrabold tracking-tight text-slate-900 mb-6">Add New Student</h3>
            <form className="space-y-4" onSubmit={e => { e.preventDefault(); createMut.mutate(formData) }}>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Full Name', key: 'name', placeholder: 'e.g. Riya Sharma' },
                  { label: 'Roll Number', key: 'roll_no', placeholder: 'e.g. STU-001' },
                  { label: 'User Account ID', key: 'user_id', type: 'number', placeholder: 'Linked user ID' },
                  { label: 'Course / Dept', key: 'department', placeholder: 'B.Tech CS' },
                  { label: 'Year', key: 'year', type: 'number', placeholder: '1' },
                  { label: 'Phone', key: 'phone', placeholder: '+91 9999...' },
                ].map(({ label, key, type = 'text', placeholder }) => (
                  <div key={key}>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">{label}</label>
                    <input
                      type={type}
                      required={['name','roll_no','user_id','department'].includes(key)}
                      placeholder={placeholder}
                      value={formData[key]}
                      onChange={e => setFormData({...formData, [key]: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Email</label>
                <input
                  type="email"
                  placeholder="student@hostel.edu"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">Cancel</button>
                <button
                  type="submit"
                  disabled={createMut.isLoading}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#1e30b2] text-white hover:bg-indigo-800 transition-colors disabled:opacity-60 flex items-center gap-2"
                >
                  {createMut.isLoading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  Save Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
