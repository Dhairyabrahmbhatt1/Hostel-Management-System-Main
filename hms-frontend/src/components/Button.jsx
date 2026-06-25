export function Button({
  children, onClick, type = 'button', variant = 'primary',
  size = 'md', disabled = false, className = '', loading = false,
}) {
  const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed'
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2.5 text-sm', lg: 'px-6 py-3 text-base' }
  const variants = {
    primary:   'bg-[#e94560] hover:bg-[#c73652] text-white shadow-lg hover:shadow-[#e94560]/30',
    secondary: 'bg-white/10 hover:bg-white/20 text-white border border-white/10',
    danger:    'bg-red-500/20 hover:bg-red-500/40 text-red-300 border border-red-500/30',
    success:   'bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-300 border border-emerald-500/30',
    ghost:     'hover:bg-white/10 text-slate-400 hover:text-white',
  }
  return (
    <button
      type={type} onClick={onClick} disabled={disabled || loading}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
    >
      {loading && (
        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      )}
      {children}
    </button>
  )
}
