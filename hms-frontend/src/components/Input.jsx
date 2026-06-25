export function Input({ label, error, className = '', ...props }) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}
      <input
        {...props}
        className={`w-full px-4 py-2.5 rounded-xl bg-white/5 border
          ${error ? 'border-red-500/50 focus:ring-red-500/30' : 'border-white/10 focus:ring-[#e94560]/30'}
          text-white placeholder-slate-500 text-sm
          focus:outline-none focus:ring-2 focus:border-transparent transition-all
          ${className}`}
      />
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  )
}

export function Select({ label, error, children, className = '', ...props }) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}
      <select
        {...props}
        className={`w-full px-4 py-2.5 rounded-xl bg-[#0f1629] border border-white/10
          text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#e94560]/30
          focus:border-transparent transition-all ${className}`}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  )
}

export function Textarea({ label, error, className = '', ...props }) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}
      <textarea
        {...props}
        className={`w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10
          text-white placeholder-slate-500 text-sm resize-none
          focus:outline-none focus:ring-2 focus:ring-[#e94560]/30
          focus:border-transparent transition-all ${className}`}
      />
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  )
}
