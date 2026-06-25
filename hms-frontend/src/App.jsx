import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import DashboardLayout, { ProtectedRoute } from './layouts/DashboardLayout'
import Login from './pages/Login'

// Admin Pages
import AdminDashboard  from './pages/admin/Dashboard'
import AdminStudents   from './pages/admin/Students'
import AdminRooms      from './pages/admin/Rooms'
import AdminUsers      from './pages/admin/Users'
import AdminPayments   from './pages/admin/Payments'
import AdminReports    from './pages/admin/Reports'

// Shared Pages
import SharedLeave     from './pages/shared/Leave'
import SharedInventory from './pages/shared/Inventory'
import SharedVisitors  from './pages/shared/Visitors'
import SharedMess      from './pages/shared/Mess'

// Warden Pages
import WardenDashboard  from './pages/warden/Dashboard'
import WardenComplaints from './pages/warden/Complaints'
import WardenRooms      from './pages/warden/Rooms'
import WardenAttendance from './pages/warden/Attendance'
import RoomRequests     from './pages/warden/RoomRequests'

// Student Pages
import StudentDashboard    from './pages/student/Dashboard'
import StudentRoom         from './pages/student/Room'
import StudentComplaints   from './pages/student/Complaints'
import StudentPayments     from './pages/student/Payments'
import StudentNotifications from './pages/student/Notifications'
import StudentAttendance   from './pages/student/Attendance'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#fff',
              color: '#181c1f',
              borderRadius: '12px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
              fontSize: '14px',
              fontWeight: '500',
            },
            success: { iconTheme: { primary: '#10b981', secondary: 'white' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: 'white' } },
          }}
        />

        <Routes>
          <Route path="/login" element={<Login />} />

          {/* ── Admin ── */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="dashboard"     element={<AdminDashboard />} />
              <Route path="users"         element={<AdminUsers />} />
              <Route path="students"      element={<AdminStudents />} />
              <Route path="rooms"         element={<AdminRooms />} />
              <Route path="payments"      element={<AdminPayments />} />
              <Route path="complaints"    element={<WardenComplaints />} />
              <Route path="room-requests" element={<RoomRequests />} />
              <Route path="leave"         element={<SharedLeave />} />
              <Route path="inventory"     element={<SharedInventory />} />
              <Route path="visitors"      element={<SharedVisitors />} />
              <Route path="mess"          element={<SharedMess />} />
              <Route path="reports"       element={<AdminReports />} />
            </Route>
          </Route>

          {/* ── Warden ── */}
          <Route path="/warden" element={<ProtectedRoute allowedRoles={['admin','warden']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="dashboard"     element={<WardenDashboard />} />
              <Route path="attendance"    element={<WardenAttendance />} />
              <Route path="students"      element={<AdminStudents />} />
              <Route path="rooms"         element={<WardenRooms />} />
              <Route path="complaints"    element={<WardenComplaints />} />
              <Route path="payments"      element={<AdminPayments />} />
              <Route path="room-requests" element={<RoomRequests />} />
              <Route path="leave"         element={<SharedLeave />} />
              <Route path="inventory"     element={<SharedInventory />} />
              <Route path="visitors"      element={<SharedVisitors />} />
              <Route path="mess"          element={<SharedMess />} />
            </Route>
          </Route>

          {/* ── Student ── */}
          <Route path="/student" element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="dashboard"     element={<StudentDashboard />} />
              <Route path="room"          element={<StudentRoom />} />
              <Route path="attendance"    element={<StudentAttendance />} />
              <Route path="complaints"    element={<StudentComplaints />} />
              <Route path="payments"      element={<StudentPayments />} />
              <Route path="notifications" element={<StudentNotifications />} />
              <Route path="leave"         element={<SharedLeave />} />
              <Route path="mess"          element={<SharedMess />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
