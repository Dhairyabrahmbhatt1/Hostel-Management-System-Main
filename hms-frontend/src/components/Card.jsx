export function Card({ children, className = '', onClick }) {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-white/8 bg-[#16213e] ${onClick ? 'cursor-pointer hover:border-white/20' : ''} transition-all duration-200 ${className}`}
    >
      {children}
    </div>
  )
}

export function StatCard({ icon: Icon, label, value, color = 'text-[#e94560]', trend }) {
  return (
    <Card className="p-6 hover:bg-[#1e2d50] group">
      <div className="flex items-start justify-between">
        <div className={`p-3 rounded-xl bg-white/5 group-hover:scale-110 transition-transform ${color}`}>
          <Icon size={22} />
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${trend >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <div className="mt-4">
        <p className="text-3xl font-bold text-white">{value ?? '—'}</p>
        <p className="text-sm text-slate-400 mt-1">{label}</p>
      </div>
    </Card>
  )
}

export function Badge({ children, variant = 'default' }) {
  const variants = {
    default:     'bg-slate-500/20 text-slate-300',
    pending:     'bg-amber-500/20 text-amber-300',
    in_progress: 'bg-blue-500/20 text-blue-300',
    resolved:    'bg-emerald-500/20 text-emerald-300',
    active:      'bg-emerald-500/20 text-emerald-300',
    inactive:    'bg-red-500/20 text-red-300',
    full:        'bg-red-500/20 text-red-300',
    available:   'bg-emerald-500/20 text-emerald-300',
    admin:       'bg-amber-500/20 text-amber-300',
    warden:      'bg-blue-500/20 text-blue-300',
    student:     'bg-purple-500/20 text-purple-300',
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${variants[variant] ?? variants.default}`}>
      {children}
    </span>
  )
}
