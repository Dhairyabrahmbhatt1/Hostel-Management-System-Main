import { Outlet, Navigate, Link, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useAuthStore } from '../store/authStore'
import { authService } from '../services'
import toast from 'react-hot-toast'

const NAV_ITEMS = {
  admin: [
    { name: 'Dashboard',         path: '/admin/dashboard',  icon: 'dashboard' },
    { name: 'Student Directory', path: '/admin/students',   icon: 'person' },
    { name: 'Room Allocation',   path: '/admin/rooms',      icon: 'bed' },
    { name: 'Room Requests',     path: '/admin/room-requests', icon: 'swap_horiz' },
    { name: 'Complaints',        path: '/admin/complaints', icon: 'report_problem' },
    { name: 'Payments',          path: '/admin/payments',   icon: 'payments' },
    { name: 'Leave Requests',    path: '/admin/leave',      icon: 'flight_takeoff' },
    { name: 'Inventory',         path: '/admin/inventory',  icon: 'inventory_2' },
    { name: 'Visitors',          path: '/admin/visitors',   icon: 'badge' },
    { name: 'Mess System',       path: '/admin/mess',       icon: 'restaurant' },
    { name: 'Reports',           path: '/admin/reports',    icon: 'analytics' },
    { name: 'Manage Users',      path: '/admin/users',      icon: 'admin_panel_settings' },
  ],
  warden: [
    { name: 'Dashboard',         path: '/warden/dashboard',  icon: 'dashboard' },
    { name: 'Attendance',        path: '/warden/attendance', icon: 'fact_check' },
    { name: 'Student Directory', path: '/warden/students',   icon: 'person' },
    { name: 'Room Allocation',   path: '/warden/rooms',      icon: 'bed' },
    { name: 'Room Requests',     path: '/warden/room-requests', icon: 'swap_horiz' },
    { name: 'Complaints',        path: '/warden/complaints', icon: 'report_problem' },
    { name: 'Payments',          path: '/warden/payments',   icon: 'payments' },
    { name: 'Leave Approvals',   path: '/warden/leave',      icon: 'flight_takeoff' },
    { name: 'Inventory',         path: '/warden/inventory',  icon: 'inventory_2' },
    { name: 'Visitors Log',      path: '/warden/visitors',   icon: 'badge' },
    { name: 'Mess Updates',      path: '/warden/mess',       icon: 'restaurant' },
  ],
  student: [
    { name: 'My Profile',      path: '/student/dashboard',  icon: 'person' },
    { name: 'My Room',         path: '/student/room',        icon: 'bed' },
    { name: 'Attendance',      path: '/student/attendance',  icon: 'fact_check' },
    { name: 'Complaints',      path: '/student/complaints',  icon: 'report_problem' },
    { name: 'Payments',        path: '/student/payments',    icon: 'payments' },
    { name: 'Leave Request',   path: '/student/leave',       icon: 'flight_takeoff' },
    { name: 'Mess Menu',       path: '/student/mess',        icon: 'local_dining' },
  ],
}

export function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user?.role))
    return <Navigate to={`/${user?.role}/dashboard`} replace />
  return <Outlet />
}

export default function DashboardLayout() {
  const { user, logout } = useAuthStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  
  // Modal states
  const [showSettings, setShowSettings] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [showQuickAction, setShowQuickAction] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' })
  const [pwLoading, setPwLoading] = useState(false)

  // Search states
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearchDropdown, setShowSearchDropdown] = useState(false)

  // Dark mode
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem('hms-theme') === 'dark' } catch { return false }
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
    try { localStorage.setItem('hms-theme', darkMode ? 'dark' : 'light') } catch {}
  }, [darkMode])

  const items = NAV_ITEMS[user?.role] || []
  const roleName = user?.role === 'admin' ? 'Super Admin' : user?.role === 'warden' ? 'Warden' : 'Student'
  const initial = user?.username?.charAt(0)?.toUpperCase() || '?'

  const filteredNavItems = items.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleLogout = async () => {
    try { await authService.logout() } catch (_) {}
    logout()
    toast.success('Logged out successfully')
    navigate('/login', { replace: true })
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    if (pwForm.newPw !== pwForm.confirm) {
      toast.error('New passwords do not match')
      return
    }
    setPwLoading(true)
    try {
      await authService.changePassword(pwForm.current, pwForm.newPw)
      toast.success('Password updated successfully')
      setIsChangingPassword(false)
      setPwForm({ current: '', newPw: '', confirm: '' })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password')
    } finally {
      setPwLoading(false)
    }
  }

  const SidebarContent = () => (
    <>
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 py-6 mb-2">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1e30b2] to-[#3b4cca] shadow-lg shadow-indigo-900/20 flex items-center justify-center text-white font-black text-xl flex-shrink-0">
          H
        </div>
        <div>
          <h1 className="text-base font-extrabold text-slate-900 tracking-tight leading-none">The Concierge</h1>
          <p className="text-[10px] text-slate-400 font-bold tracking-[0.1em] mt-1 uppercase">Hostel Management</p>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto">
        {items.map(item => {
          const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/')
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-[13.5px] font-semibold transition-all duration-200 group ${
                isActive 
                  ? 'bg-white text-[#1e30b2] shadow-sm ring-1 ring-slate-100' 
                  : 'text-slate-500 hover:bg-white/60 hover:text-slate-900'
              }`}
            >
              <span className={`material-symbols-outlined text-[20px] transition-colors ${isActive ? 'text-[#1e30b2]' : 'text-slate-400 group-hover:text-slate-600'}`} style={isActive ? {fontVariationSettings: "'FILL' 1"} : {}}>
                {item.icon}
              </span>
              {item.name}
            </Link>
          )
        })}
      </nav>

      {/* Footer / User / Logout */}
      <div className="p-4 mt-auto">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-50 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-sm flex-shrink-0">
              {initial}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-slate-900 truncate">{user?.username}</p>
              <p className="text-[11px] font-medium text-slate-400 capitalize">{roleName}</p>
            </div>
          </div>
        </div>
        
        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-red-500 font-semibold text-[13.5px] rounded-2xl hover:bg-red-50 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">logout</span>
          Sign Out
        </button>
      </div>
    </>
  )

  return (
    <div className="flex h-screen bg-[#f7f9fd] font-sans overflow-hidden">
      
      {/* Mobile overlay */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[260px] bg-[#f8fafc] border-r border-[#e2e8f0] flex-col flex-shrink-0 relative z-10">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <aside className={`fixed inset-y-0 left-0 w-[260px] bg-[#f8fafc] border-r border-slate-200 flex-col z-50 transform transition-transform duration-300 lg:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarContent />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        
        {/* Top Header */}
        <header className="h-[72px] bg-white/80 backdrop-blur-lg border-b border-slate-200 px-6 sm:px-8 flex items-center justify-between flex-shrink-0 relative z-20">
          <div className="flex items-center gap-4 flex-1">
            <button 
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>

            {/* Global Search */}
            <div 
              className="hidden sm:flex items-center max-w-md w-full relative group"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) {
                  setShowSearchDropdown(false)
                }
              }}
            >
              <span className="material-symbols-outlined absolute left-3.5 text-[20px] text-slate-400 group-focus-within:text-[#1e30b2] transition-colors">search</span>
              <input 
                type="text" 
                placeholder="Search globally..." 
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setShowSearchDropdown(e.target.value.length > 0)
                }}
                onFocus={() => {
                  if (searchQuery.length > 0) setShowSearchDropdown(true)
                }}
                className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl py-2.5 pl-11 pr-10 text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1e30b2]/20 focus:border-[#1e30b2]/40 transition-all"
              />
              {searchQuery && (
                <button 
                  onClick={() => {
                    setSearchQuery('')
                    setShowSearchDropdown(false)
                  }} 
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200 flex items-center justify-center w-6 h-6 transition-colors z-10"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              )}
              
              {/* Search Dropdown */}
              {showSearchDropdown && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50">
                  {filteredNavItems.length > 0 ? (
                    <div className="py-2">
                      {filteredNavItems.map(item => (
                        <button
                          key={item.path}
                          onClick={() => {
                            navigate(item.path)
                            setShowSearchDropdown(false)
                            setSearchQuery('')
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors text-left"
                        >
                          <span className="material-symbols-outlined text-slate-400 text-[20px]">{item.icon}</span>
                          <span className="text-sm font-semibold text-slate-700">{item.name}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 text-sm text-center text-slate-500 font-medium">
                      No matching pages found.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 relative">
            <div className="relative">
              <button 
                onClick={() => setShowQuickAction(!showQuickAction)}
                className="hidden sm:flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-800 transition-colors shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                <span className="hidden md:block">Quick Action</span>
              </button>
              {showQuickAction && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                  {user?.role === 'student' ? (
                    <Link to="/student/complaints" onClick={() => setShowQuickAction(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                      <span className="material-symbols-outlined text-[18px] text-red-500">report</span> File Complaint
                    </Link>
                  ) : (
                    <>
                      <Link to={`/${user?.role}/students`} onClick={() => setShowQuickAction(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                        <span className="material-symbols-outlined text-[18px] text-indigo-500">person_add</span> Add Student
                      </Link>
                      <Link to={`/${user?.role}/rooms`} onClick={() => setShowQuickAction(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                        <span className="material-symbols-outlined text-[18px] text-blue-500">bed</span> Assign Room
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="w-[1px] h-8 bg-slate-200 mx-2 hidden sm:block" />
            
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="w-10 h-10 rounded-xl bg-[#f8fafc] border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors relative"
              >
                <span className="material-symbols-outlined text-[20px]">notifications</span>
                <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-red-500 box-content border-2 border-[#f8fafc]" />
              </button>
              {showNotifications && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 py-4 px-5 z-50">
                  <h4 className="font-extrabold text-slate-900 mb-2">Notifications</h4>
                  <div className="text-sm text-slate-500 text-center py-6">
                    <span className="material-symbols-outlined text-4xl text-slate-200 mb-2 block">notifications_off</span>
                    No new notifications
                  </div>
                </div>
              )}
            </div>

            <button 
              onClick={() => setShowSettings(true)}
              className="w-10 h-10 rounded-xl bg-[#f8fafc] border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">settings</span>
            </button>
          </div>
        </header>

        {/* Page Content scrollable area */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-6 sm:p-8 lg:p-10">
          <div className="max-w-7xl mx-auto pb-10">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl relative">
            <button 
              onClick={() => setShowSettings(false)}
              className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 text-slate-500 hover:bg-slate-100 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
            <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-6">User Settings</h3>
            
            {isChangingPassword ? (
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <button type="button" onClick={() => setIsChangingPassword(false)} className="text-sm font-semibold text-slate-500 hover:text-slate-900 mb-2 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">arrow_back</span> Back
                </button>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Current Password</label>
                  <input type="password" required value={pwForm.current} onChange={e => setPwForm(f => ({ ...f, current: e.target.value }))} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1e30b2]/20" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">New Password</label>
                  <input type="password" required value={pwForm.newPw} onChange={e => setPwForm(f => ({ ...f, newPw: e.target.value }))} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1e30b2]/20" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Confirm New Password</label>
                  <input type="password" required value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1e30b2]/20" />
                </div>
                <button disabled={pwLoading} type="submit" className="w-full py-3 mt-4 bg-[#1e30b2] text-white rounded-xl text-sm font-semibold hover:bg-indigo-800 transition-colors shadow-sm flex items-center justify-center gap-2">
                  {pwLoading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  Update Password
                </button>
              </form>
            ) : (
              <>
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#1e30b2] to-[#3b4cca] text-white flex items-center justify-center text-2xl font-black shadow-lg">
                    {initial}
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">{user?.username}</p>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold capitalize mt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                      {roleName} Account
                    </div>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-slate-700">Email Notifications</span>
                      <input type="checkbox" defaultChecked className="accent-[#1e30b2] w-4 h-4 cursor-pointer" />
                    </div>
                    <p className="text-xs text-slate-500">Receive alerts for new assignments and complaints.</p>
                  </div>

                  {/* Dark Mode Toggle */}
                  <div className="p-4 bg-slate-50 rounded-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-slate-500">dark_mode</span>
                        <span className="text-sm font-bold text-slate-700">Dark Mode</span>
                      </div>
                      <button
                        onClick={() => setDarkMode(d => !d)}
                        className={`relative w-10 h-5.5 rounded-full transition-colors duration-300 focus:outline-none ${darkMode ? 'bg-[#1e30b2]' : 'bg-slate-300'}`}
                        style={{ width: '40px', height: '22px' }}
                        aria-label="Toggle dark mode"
                      >
                        <span
                          className="absolute top-0.5 left-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-transform duration-300"
                          style={{
                            width: '18px', height: '18px',
                            transform: darkMode ? 'translateX(18px)' : 'translateX(0)',
                          }}
                        />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500">Switch to a dark theme for better night-time usage.</p>
                  </div>
                </div>

                <button 
                  onClick={() => setIsChangingPassword(true)}
                  className="w-full py-3 px-4 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-colors shadow-sm"
                >
                  Change Password
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
