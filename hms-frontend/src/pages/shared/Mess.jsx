import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../../store/authStore'
import { messService } from '../../services'
import toast from 'react-hot-toast'

const today = () => new Date().toISOString().split('T')[0]

const DAYS  = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
const MEALS = ['Breakfast','Lunch','Dinner']
const MEAL_ICONS = { Breakfast: '🌅', Lunch: '☀️', Dinner: '🌙' }

export default function Mess() {
  const { user } = useAuthStore()
  const isStudent   = user?.role === 'student'
  const isStaff     = user?.role === 'admin' || user?.role === 'warden'
  const queryClient = useQueryClient()

  const [view, setView]       = useState('weekly')   // 'weekly' | 'daily'
  const [displayMode, setDisplayMode] = useState('table') // 'table' | 'image'
  const [selectedDate, setSelectedDate] = useState(today())
  const [editMode, setEditMode]   = useState(null)
  const [editItems, setEditItems] = useState('')
  const [dailyForm, setDailyForm] = useState({ breakfast: '', lunch: '', dinner: '', image_url: '' })
  const [uploading, setUploading] = useState(false)

  // Weekly menu
  const { data: qData, isLoading: weeklyLoading } = useQuery({ queryKey: ['mess'], queryFn: messService.getMenu })
  const menuData = qData?.data || []

  // Daily menu
  const { data: dailyData, isLoading: dailyLoading } = useQuery({
    queryKey: ['messDaily', selectedDate],
    queryFn:  () => messService.getDailyMenu(selectedDate),
    enabled: view === 'daily',
  })
  const dailyMenu = dailyData?.data || null

  // Mess off status (students only)
  const { data: offData, refetch: refetchOff } = useQuery({
    queryKey: ['messOff', selectedDate],
    queryFn:  () => messService.getMessOffStatus(selectedDate),
    enabled: isStudent && view === 'daily',
  })
  const isOff = offData?.data?.is_off || false

  // Mutations
  const updateWeeklyMut = useMutation({
    mutationFn: messService.update,
    onSuccess: () => { toast.success('Menu updated'); queryClient.invalidateQueries(['mess']); setEditMode(null) },
  })

  const updateDailyMut = useMutation({
    mutationFn: messService.updateDaily,
    onSuccess: () => { toast.success('Daily menu saved'); queryClient.invalidateQueries(['messDaily', selectedDate]) },
  })

  const messOffMut = useMutation({
    mutationFn: (off) => off ? messService.markMessOff(selectedDate) : messService.unmarkMessOff(selectedDate),
    onSuccess: (_, isMarkingOff) => {
      toast.success(isMarkingOff ? '🍽️ Marked mess off for today' : 'Mess off removed')
      refetchOff()
    },
    onError: err => toast.error(err.response?.data?.message || 'Failed'),
  })

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('image', file)
      const res = await messService.uploadImage(fd)
      const url = res.data?.image_url
      setDailyForm(f => ({ ...f, image_url: url }))
      toast.success('Image uploaded')
    } catch { toast.error('Upload failed') }
    setUploading(false)
  }

  // Build weekly grid
  const grid = {}
  DAYS.forEach(d => { grid[d] = { Breakfast: '', Lunch: '', Dinner: '' } })
  menuData.forEach(m => {
    if (grid[m.day_of_week]) grid[m.day_of_week][m.meal_type] = m.items
  })

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Mess Menu</h2>
          <p className="text-slate-500 mt-1 text-sm">Weekly schedules, daily menu, and opt-out management.</p>
        </div>
        <div className="flex gap-2">
          {/* View toggle */}
          <div className="flex gap-1 bg-white p-1 rounded-xl shadow-sm border border-slate-100">
            {['weekly', 'daily'].map(v => (
              <button key={v} onClick={() => setView(v)}
                className={`px-4 py-2 rounded-lg text-xs font-bold capitalize transition-all ${view === v ? 'bg-[#1e30b2] text-white' : 'text-slate-500 hover:text-slate-800'}`}>
                {v === 'weekly' ? '📅 Weekly' : '📆 Daily'}
              </button>
            ))}
          </div>
          {/* Display mode toggle (daily only) */}
          {view === 'daily' && dailyMenu?.image_url && (
            <div className="flex gap-1 bg-white p-1 rounded-xl shadow-sm border border-slate-100">
              {['table', 'image'].map(m => (
                <button key={m} onClick={() => setDisplayMode(m)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold capitalize transition-all ${displayMode === m ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-800'}`}>
                  {m === 'table' ? '📋' : '🖼️'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── WEEKLY VIEW ─────────────────────────────────────────────────────── */}
      {view === 'weekly' && (
        <div className="bg-white rounded-3xl shadow-sm overflow-hidden overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-50 bg-slate-50/50">
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 w-32 border-r border-slate-100">Day</th>
                {MEALS.map(m => (
                  <th key={m} className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#1e30b2] text-center w-1/3">
                    {MEAL_ICONS[m]} {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeklyLoading ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-400 animate-pulse">Loading menu...</td></tr>
              ) : DAYS.map(day => (
                <tr key={day} className="border-b border-slate-50 hover:bg-slate-50/20">
                  <td className="px-6 py-4 font-extrabold text-slate-900 border-r border-slate-50 bg-slate-50/30">{day}</td>
                  {MEALS.map(meal => {
                    const key   = `${day}-${meal}`
                    const items = grid[day][meal]
                    return (
                      <td key={key} className="px-6 py-4 align-top border-r border-slate-50/50 relative group">
                        {editMode === key ? (
                          <div className="space-y-2">
                            <textarea rows={2} className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 resize-none"
                              value={editItems} onChange={e => setEditItems(e.target.value)} />
                            <div className="flex gap-2">
                              <button onClick={() => updateWeeklyMut.mutate({ day_of_week: day, meal_type: meal, items: editItems })}
                                className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">Save</button>
                              <button onClick={() => setEditMode(null)}
                                className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <div className="min-h-[40px]">
                            {items ? (
                              <ul className="list-disc list-inside text-xs font-medium text-slate-600 space-y-0.5">
                                {items.split(',').map((it, i) => <li key={i}>{it.trim()}</li>)}
                              </ul>
                            ) : (
                              <span className="text-xs italic text-slate-300">Not set</span>
                            )}
                            {isStaff && (
                              <button onClick={() => { setEditMode(key); setEditItems(items || '') }}
                                className="hidden group-hover:flex absolute top-2 right-2 text-[#1e30b2] bg-white shadow-sm border border-slate-100 rounded-lg p-1 items-center gap-0.5 text-[11px] font-bold">
                                <span className="material-symbols-outlined text-[14px]">edit</span>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── DAILY VIEW ──────────────────────────────────────────────────────── */}
      {view === 'daily' && (
        <div className="space-y-6">
          {/* Date picker + Mess Off */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 bg-white rounded-xl shadow-sm border border-slate-100 px-4 py-2">
              <span className="material-symbols-outlined text-slate-400 text-[18px]">calendar_today</span>
              <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
                className="text-sm font-semibold text-slate-700 bg-transparent outline-none" />
            </div>
            {isStudent && (
              <button
                onClick={() => messOffMut.mutate(!isOff)}
                disabled={messOffMut.isPending}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${isOff
                  ? 'bg-red-500 text-white hover:bg-red-600'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                <span className="material-symbols-outlined text-[18px]">{isOff ? 'restaurant_menu' : 'no_meals'}</span>
                {isOff ? 'Cancel Mess Off' : "I'm Off Today"}
              </button>
            )}
          </div>

          {/* Image upload (staff) */}
          {isStaff && (
            <div className="bg-white rounded-3xl p-6 shadow-sm">
              <h4 className="font-bold text-slate-900 mb-4">Edit Daily Menu — {selectedDate}</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                {['breakfast','lunch','dinner'].map(meal => (
                  <div key={meal}>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">{MEAL_ICONS[meal.charAt(0).toUpperCase()+meal.slice(1)]} {meal}</label>
                    <textarea rows={2} value={dailyForm[meal] || (dailyMenu?.[meal] || '')}
                      onChange={e => setDailyForm(f => ({ ...f, [meal]: e.target.value }))}
                      placeholder={`Enter ${meal} items...`}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none" />
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-4 flex-wrap">
                <label className="flex items-center gap-2 cursor-pointer bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors">
                  <span className="material-symbols-outlined text-[18px]">upload</span>
                  {uploading ? 'Uploading...' : 'Upload Menu Image'}
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                </label>
                {(dailyForm.image_url || dailyMenu?.image_url) && (
                  <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">check_circle</span> Image ready
                  </span>
                )}
                <button
                  onClick={() => updateDailyMut.mutate({ date: selectedDate, ...dailyForm })}
                  disabled={updateDailyMut.isPending}
                  className="px-5 py-2 rounded-xl text-sm font-bold bg-[#1e30b2] text-white hover:bg-indigo-800 transition-colors disabled:opacity-60">
                  {updateDailyMut.isPending ? 'Saving...' : 'Save Daily Menu'}
                </button>
              </div>
            </div>
          )}

          {/* Daily menu display */}
          {dailyLoading ? (
            <div className="h-48 bg-white rounded-3xl animate-pulse shadow-sm" />
          ) : dailyMenu ? (
            displayMode === 'image' && dailyMenu.image_url ? (
              <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
                <img src={dailyMenu.image_url} alt="Menu" className="w-full max-h-[500px] object-contain" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[['Breakfast', dailyMenu.breakfast], ['Lunch', dailyMenu.lunch], ['Dinner', dailyMenu.dinner]].map(([meal, items]) => (
                  <div key={meal} className="bg-white rounded-3xl p-6 shadow-sm">
                    <p className="text-2xl mb-2">{MEAL_ICONS[meal]}</p>
                    <h4 className="font-extrabold text-slate-900 mb-3">{meal}</h4>
                    {items ? (
                      <ul className="space-y-1.5">
                        {items.split(',').map((it, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-slate-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1e30b2] flex-shrink-0" />
                            {it.trim()}
                          </li>
                        ))}
                      </ul>
                    ) : <p className="text-sm text-slate-400 italic">Not set</p>}
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="bg-white rounded-3xl p-12 text-center shadow-sm">
              <span className="material-symbols-outlined text-5xl text-slate-200 block mb-3">restaurant_menu</span>
              <p className="text-slate-500 font-medium">No menu set for {selectedDate}.</p>
              {isStaff && <p className="text-xs text-slate-400 mt-1">Use the form above to add one.</p>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
