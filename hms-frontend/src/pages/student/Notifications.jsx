import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { notificationService } from '../../services'
import toast from 'react-hot-toast'

const typeConfig = {
  info:    { cls: 'bg-blue-50 text-blue-600',     icon: 'info',         border: 'border-blue-100' },
  success: { cls: 'bg-emerald-50 text-emerald-600', icon: 'check_circle', border: 'border-emerald-100' },
  warning: { cls: 'bg-amber-50 text-amber-600',   icon: 'warning',       border: 'border-amber-100' },
  error:   { cls: 'bg-red-50 text-red-500',        icon: 'error',         border: 'border-red-100' },
}

export default function Notifications() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn:  notificationService.getAll,
    refetchInterval: 30_000,
  })

  const markReadMut = useMutation({
    mutationFn: notificationService.markRead,
    onSuccess: () => queryClient.invalidateQueries(['notifications']),
  })

  const markAllMut = useMutation({
    mutationFn: notificationService.markAllRead,
    onSuccess: () => {
      toast.success('All notifications marked as read')
      queryClient.invalidateQueries(['notifications'])
      queryClient.invalidateQueries(['studentDashboard'])
    },
  })

  const notifications = data?.data || []
  const unread = notifications.filter(n => !n.is_read).length

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">Notifications</h2>
          <p className="text-slate-500 text-sm mt-1">
            {unread > 0 ? <><span className="font-bold text-[#1e30b2]">{unread} unread</span> notification{unread > 1 ? 's' : ''}</> : 'All caught up!'}
          </p>
        </div>
        {unread > 0 && (
          <button onClick={() => markAllMut.mutate()} disabled={markAllMut.isPending}
            className="text-sm font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1.5 transition-colors">
            <span className="material-symbols-outlined text-[16px]">done_all</span> Mark all read
          </button>
        )}
      </div>

      <div className="space-y-3">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => <div key={i} className="h-20 bg-white rounded-2xl animate-pulse shadow-sm" />)
        ) : notifications.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center shadow-sm">
            <span className="material-symbols-outlined text-5xl text-slate-200 block mb-3">notifications_off</span>
            <p className="text-slate-500 font-medium">No notifications yet.</p>
            <p className="text-slate-400 text-sm mt-1">You'll be notified about complaint updates, payments, and more.</p>
          </div>
        ) : (
          notifications.map(n => {
            const tc = typeConfig[n.type] || typeConfig.info
            return (
              <div
                key={n.id}
                onClick={() => !n.is_read && markReadMut.mutate(n.id)}
                className={`bg-white rounded-2xl p-5 shadow-sm border transition-all cursor-pointer hover:shadow-md ${tc.border} ${!n.is_read ? 'border-l-4' : 'opacity-70'}`}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${tc.cls}`}>
                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>{tc.icon}</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-bold ${n.is_read ? 'text-slate-600' : 'text-slate-900'}`}>{n.title}</p>
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-[#1e30b2] flex-shrink-0 mt-1.5" />}
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
                    <p className="text-xs text-slate-400 mt-1.5">
                      {new Date(n.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
