import { useState, useEffect } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { authService } from '../services'
import toast from 'react-hot-toast'

export default function Login() {
  const [view, setView] = useState('login') // 'login', 'forgot-request', 'forgot-verify', 'forgot-reset'
  
  // Set theme on mount so login page respects dark mode
  useEffect(() => {
    const isDark = localStorage.getItem('hms-theme') === 'dark'
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
  }, [])
  
  // Login states
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  
  // Forgot Password states
  const [resetUsername, setResetUsername] = useState('')
  const [resetOTP, setResetOTP] = useState('')
  const [resetNewPw, setResetNewPw] = useState('')
  const [resetConfirmPw, setResetConfirmPw] = useState('')
  const [maskedContact, setMaskedContact] = useState('')
  
  const [loading, setLoading] = useState(false)
  const { login, isAuthenticated, user } = useAuthStore()
  const navigate = useNavigate()

  if (isAuthenticated) {
    return <Navigate to={`/${user?.role || 'student'}/dashboard`} replace />
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    if (!username || !password) return toast.error('Please enter your credentials')
    setLoading(true)
    try {
      const res = await authService.login(username, password)
      if (res.status === 'success') {
        login(res.data.token, { username: res.data.username, role: res.data.role, id: res.data.id || null })
        toast.success(`Welcome back, ${res.data.username}!`)
        navigate(`/${res.data.role}/dashboard`)
      } else {
        toast.error(res.message || 'Login failed')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Connection error — is the server running?')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotRequest = async (e) => {
    e.preventDefault()
    if (!resetUsername) return toast.error('Please enter your username')
    setLoading(true)
    try {
      const res = await authService.requestResetOTP(resetUsername)
      setMaskedContact(res.data?.masked_contact || '')
      toast.success(res.message || 'OTP Sent!')
      setView('forgot-verify')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to request OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotVerify = async (e) => {
    e.preventDefault()
    if (!resetOTP) return toast.error('Please enter the OTP')
    setLoading(true)
    try {
      await authService.verifyResetOTP(resetUsername, resetOTP)
      toast.success('OTP Verified!')
      setView('forgot-reset')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotReset = async (e) => {
    e.preventDefault()
    if (resetNewPw !== resetConfirmPw) return toast.error('Passwords do not match')
    setLoading(true)
    try {
      const res = await authService.resetPassword(resetUsername, resetOTP, resetNewPw)
      toast.success(res.message || 'Password reset successfully. You can now login.')
      setView('login')
      setPassword('')
      setResetOTP('')
      setResetNewPw('')
      setResetConfirmPw('')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    width:'100%', boxSizing:'border-box',
    padding:'11px 14px', borderRadius:'10px',
    border:'1.5px solid #e2e8f0',
    background:'#f8fafc', fontSize:'14px', color:'#1e293b',
    fontFamily:'Inter, sans-serif', fontWeight:500,
    outline:'none', transition:'border-color 0.2s',
  }

  const buttonStyle = {
    width:'100%', padding:'13px',
    background: loading ? '#94a3b8' : 'linear-gradient(135deg,#1e30b2,#3b4cca)',
    color:'white', border:'none', borderRadius:'10px',
    fontSize:'14px', fontWeight:700, cursor: loading ? 'not-allowed' : 'pointer',
    fontFamily:'Inter, sans-serif', letterSpacing:'0.01em',
    boxShadow:'0 4px 14px rgba(30,48,178,0.3)',
    display:'flex', alignItems:'center', justifyContent:'center', gap:'8px',
    transition:'opacity 0.2s', marginTop: '10px'
  }

  const backLinkStyle = {
    fontSize:'12px', color:'#3b4cca', fontWeight:700, textDecoration:'none', cursor:'pointer', display:'inline-block', marginBottom:'20px'
  }

  return (
    <div className="login-wrapper" style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #eef2ff 0%, #f7f9fd 50%, #eff6ff 100%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '24px', fontFamily: "'Inter', sans-serif",
    }}>
      <div className="login-circle-1" style={{position:'fixed',top:'50%',left:'50%',transform:'translate(-50%,-50%)',width:'800px',height:'800px',borderRadius:'50%',border:'1px solid rgba(99,102,241,0.08)',pointerEvents:'none'}} />
      <div className="login-circle-2" style={{position:'fixed',top:'50%',left:'50%',transform:'translate(-50%,-50%)',width:'560px',height:'560px',borderRadius:'50%',border:'1px solid rgba(99,102,241,0.06)',pointerEvents:'none'}} />

      <div className="login-header" style={{textAlign:'center', marginBottom:'28px', zIndex:1}}>
        <div style={{
          width:'52px', height:'52px', borderRadius:'14px', background:'linear-gradient(135deg,#1e30b2,#3b4cca)',
          display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 14px', boxShadow:'0 8px 24px rgba(30,48,178,0.25)',
        }}>
          <span style={{color:'white', fontSize:'22px', fontWeight:900}}>H</span>
        </div>
        <h1 className="login-title" style={{fontSize:'20px', fontWeight:800, color:'#1e293b', letterSpacing:'-0.5px', margin:0}}>The Concierge</h1>
        <p className="login-subtitle" style={{fontSize:'12px', color:'#94a3b8', marginTop:'4px', fontWeight:500, letterSpacing:'0.05em'}}>HOSTEL MANAGEMENT</p>
      </div>

      <div className="login-card" style={{
        background:'white', borderRadius:'20px', padding:'32px', width:'100%', maxWidth:'400px', zIndex:1,
        boxShadow:'0 4px 6px rgba(0,0,0,0.05), 0 10px 40px rgba(0,0,0,0.08)',
      }}>
        {view === 'login' && (
          <>
            <h2 className="login-heading" style={{fontSize:'20px', fontWeight:800, color:'#0f172a', margin:'0 0 4px', letterSpacing:'-0.3px'}}>Welcome back</h2>
            <p className="login-text" style={{fontSize:'13px', color:'#64748b', margin:'0 0 24px', fontWeight:400}}>Please enter your details to sign in.</p>

            <form onSubmit={handleLoginSubmit}>
              <div style={{marginBottom:'16px'}}>
                <label className="login-label" style={{display:'block', fontSize:'10px', fontWeight:700, color:'#94a3b8', letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:'8px'}}>
                  Username
                </label>
                <input className="login-input" type="text" placeholder="e.g. admin_hostel" value={username} onChange={e => setUsername(e.target.value)} disabled={loading} style={inputStyle} onFocus={e => e.target.style.borderColor = '#3b4cca'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
              </div>
              <div style={{marginBottom:'16px'}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px'}}>
                  <label className="login-label" style={{fontSize:'10px', fontWeight:700, color:'#94a3b8', letterSpacing:'0.12em', textTransform:'uppercase'}}>
                    Password
                  </label>
                  <span className="login-link" onClick={() => { setView('forgot-request'); setResetUsername(username); }} style={{fontSize:'12px', color:'#3b4cca', fontWeight:700, cursor:'pointer'}}>Forgot password?</span>
                </div>
                <input className="login-input" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} disabled={loading} style={{...inputStyle, letterSpacing:'0.1em'}} onFocus={e => e.target.style.borderColor = '#3b4cca'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
              </div>
              <div style={{display:'flex', alignItems:'center', gap:'8px', marginBottom:'22px'}}>
                <input type="checkbox" id="remember" style={{width:'15px', height:'15px', accentColor:'#3b4cca', cursor:'pointer'}} />
                <label className="login-checkbox-label" htmlFor="remember" style={{fontSize:'13px', color:'#475569', fontWeight:500, cursor:'pointer'}}>Remember this device</label>
              </div>
              <button type="submit" disabled={loading} style={buttonStyle}>
                {loading ? <span style={{display:'inline-block', width:'18px', height:'18px', border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'white', borderRadius:'50%', animation:'spin 0.8s linear infinite'}} /> : 'Sign In to Dashboard →'}
              </button>
            </form>
          </>
        )}

        {view === 'forgot-request' && (
          <>
            <span className="login-link" onClick={() => setView('login')} style={backLinkStyle}>← Back to Login</span>
            <h2 className="login-heading" style={{fontSize:'20px', fontWeight:800, color:'#0f172a', margin:'0 0 4px', letterSpacing:'-0.3px'}}>Reset Password</h2>
            <p className="login-text" style={{fontSize:'13px', color:'#64748b', margin:'0 0 24px', fontWeight:400}}>Enter your username to receive an OTP.</p>
            <form onSubmit={handleForgotRequest}>
              <div style={{marginBottom:'16px'}}>
                <label className="login-label" style={{display:'block', fontSize:'10px', fontWeight:700, color:'#94a3b8', letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:'8px'}}>Username</label>
                <input className="login-input" type="text" placeholder="Enter your username" value={resetUsername} onChange={e => setResetUsername(e.target.value)} disabled={loading} style={inputStyle} onFocus={e => e.target.style.borderColor = '#3b4cca'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
              </div>
              <button type="submit" disabled={loading} style={buttonStyle}>
                {loading ? <span style={{display:'inline-block', width:'18px', height:'18px', border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'white', borderRadius:'50%', animation:'spin 0.8s linear infinite'}} /> : 'Send OTP'}
              </button>
            </form>
          </>
        )}

        {view === 'forgot-verify' && (
          <>
            <span className="login-link" onClick={() => setView('forgot-request')} style={backLinkStyle}>← Back</span>
            <h2 className="login-heading" style={{fontSize:'20px', fontWeight:800, color:'#0f172a', margin:'0 0 4px', letterSpacing:'-0.3px'}}>Verify OTP</h2>
            <p className="login-text" style={{fontSize:'13px', color:'#64748b', margin:'0 0 24px', fontWeight:400}}>We sent a 6-digit code to <strong>{maskedContact}</strong>.</p>
            <form onSubmit={handleForgotVerify}>
              <div style={{marginBottom:'16px'}}>
                <label className="login-label" style={{display:'block', fontSize:'10px', fontWeight:700, color:'#94a3b8', letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:'8px'}}>6-Digit OTP</label>
                <input className="login-input" type="text" placeholder="000000" maxLength={6} value={resetOTP} onChange={e => setResetOTP(e.target.value.replace(/\D/g, ''))} disabled={loading} style={{...inputStyle, textAlign: 'center', letterSpacing: '0.2em', fontSize: '20px', fontWeight: 800}} onFocus={e => e.target.style.borderColor = '#3b4cca'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
              </div>
              <button type="submit" disabled={loading} style={buttonStyle}>
                {loading ? <span style={{display:'inline-block', width:'18px', height:'18px', border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'white', borderRadius:'50%', animation:'spin 0.8s linear infinite'}} /> : 'Verify Code'}
              </button>
            </form>
          </>
        )}

        {view === 'forgot-reset' && (
          <>
            <h2 className="login-heading" style={{fontSize:'20px', fontWeight:800, color:'#0f172a', margin:'0 0 4px', letterSpacing:'-0.3px'}}>Create New Password</h2>
            <p className="login-text" style={{fontSize:'13px', color:'#64748b', margin:'0 0 24px', fontWeight:400}}>Set a strong password for your account.</p>
            <form onSubmit={handleForgotReset}>
              <div style={{marginBottom:'16px'}}>
                <label className="login-label" style={{display:'block', fontSize:'10px', fontWeight:700, color:'#94a3b8', letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:'8px'}}>New Password</label>
                <input className="login-input" type="password" placeholder="••••••••" value={resetNewPw} onChange={e => setResetNewPw(e.target.value)} disabled={loading} style={{...inputStyle, letterSpacing:'0.1em'}} onFocus={e => e.target.style.borderColor = '#3b4cca'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
              </div>
              <div style={{marginBottom:'16px'}}>
                <label className="login-label" style={{display:'block', fontSize:'10px', fontWeight:700, color:'#94a3b8', letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:'8px'}}>Confirm Password</label>
                <input className="login-input" type="password" placeholder="••••••••" value={resetConfirmPw} onChange={e => setResetConfirmPw(e.target.value)} disabled={loading} style={{...inputStyle, letterSpacing:'0.1em'}} onFocus={e => e.target.style.borderColor = '#3b4cca'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
              </div>
              <button type="submit" disabled={loading} style={buttonStyle}>
                {loading ? <span style={{display:'inline-block', width:'18px', height:'18px', border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'white', borderRadius:'50%', animation:'spin 0.8s linear infinite'}} /> : 'Reset Password'}
              </button>
            </form>
          </>
        )}

        {view === 'login' && (
          <div className="login-footer" style={{borderTop:'1px solid #f1f5f9', marginTop:'24px', paddingTop:'20px', textAlign:'center'}}>
            <p className="login-text" style={{fontSize:'12px', color:'#94a3b8', marginBottom:'14px'}}>
              New to The Concierge? <a href="mailto:rudramonpara2345@gmail.com" className="login-link" style={{color:'#3b4cca', fontWeight:700, cursor:'pointer', textDecoration:'none'}}>Contact Support</a>
            </p>
            <div style={{display:'flex', justifyContent:'center', gap:'12px'}}>
              {['?', '🌐', '🛡'].map((icon, i) => (
                <button className="login-icon-btn" key={i} style={{width:'32px', height:'32px', borderRadius:'50%', background:'#f1f5f9', border:'none', cursor:'pointer', fontSize:'13px'}}>
                  {icon}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <p className="login-footer-text" style={{marginTop:'28px', fontSize:'10px', color:'#cbd5e1', fontWeight:700, letterSpacing:'0.15em', textTransform:'uppercase', zIndex:1}}>
        © 2024 THE CONCIERGE SYSTEMS • SECURE ACCESS NODE
      </p>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
