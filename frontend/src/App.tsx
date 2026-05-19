import React, { useContext, useState } from 'react'
import Login from './pages/Login'
import Documents from './pages/Documents'
import Devices from './pages/Devices'
import Nav from './Nav'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import Reports from './pages/Reports'
import Acts from './pages/Acts'
import { AuthProvider, AuthContext } from './AuthContext'

function AppInner(){
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem('start_page') || 'dashboard'
    } catch (e) {
      return 'dashboard'
    }
  })
  const { token, setToken } = useContext(AuthContext) as any
  const [guestView, setGuestView] = useState<'login'|'register'>('login')
  function handleLogout(){
    setToken(null)
  }
  if (!token) return (
    <div className="main">
      <div className="login-card card">
        {guestView === 'login' ? <Login onLogin={()=>{}} onSwitch={(v)=>setGuestView(v)} /> : <Register onSwitch={()=>setGuestView('login')} />}
      </div>
    </div>
  )
  return (
    <div className="app">
      <Nav onSelect={setView} active={view} />
      <div className="main">
        <div className="topbar">
        </div>
  {view === 'dashboard' && <Dashboard />}
  {view === 'documents' && <Documents token={token} />}
  {view === 'devices' && <Devices />}
  {view === 'acts' && <Acts />}
  {view === 'reports' && <Reports />}
  {view === 'profile' && <Profile />}
  {view === 'settings' && <Settings onLogout={handleLogout} />}
      </div>
    </div>
  )
}

export default function App(){
  return <AuthProvider><AppInner /></AuthProvider>
}
