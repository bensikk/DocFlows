import React, { useEffect, useState } from 'react'
import api from '../api'
import { useT } from '../i18n'

export default function Profile(){
  const { t } = useT()
  const [users, setUsers] = useState<any[]>([])
  const [meId, setMeId] = useState<number | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('USER')
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(()=>{
    (async ()=>{
      try{
        const me = await api.get('/auth/me')
        setIsAdmin(me.data.role === 'ADMIN')
        setMeId(me.data.id)
        if (me.data.role === 'ADMIN') loadUsers()
      }catch(e){/* ignore */}
    })()
  },[])

  async function loadUsers(){
    try{
      const resp = await api.get('/users')
      setUsers(resp.data)
    }catch(e){ setUsers([]) }
  }

  async function createUser(){
    if(!email || !password) return alert(t('Email та пароль обов\'язкові','Email and password required'))
    try{
      await api.post('/users',{ email, password, role })
      setEmail(''); setPassword('')
      loadUsers()
      alert(t('Користувача створено','User created'))
    }catch(e:any){
      console.error(e)
      alert(e?.response?.data?.error || t('Не вдалося створити користувача','Could not create user'))
    }
  }

  async function deleteUser(id: number, email: string){
    if (!confirm(t(`Видалити користувача ${email}?`, `Delete user ${email}?`))) return
    try{
      await api.delete(`/users/${id}`)
      await loadUsers()
      alert(t('Користувача видалено','User deleted'))
    }catch(e:any){
      console.error(e)
      alert(e?.response?.data?.error || t('Не вдалося видалити користувача','Could not delete user'))
    }
  }

  return (
    <div>
      <div className="card">
        <h2>{t('Профіль', 'Profile')}</h2>
        <p className="muted">{t("Ім'я: Адміністратор", 'Name: Administrator')}</p>
        <p className="muted">Email: admin@court.local</p>
      </div>

      {isAdmin && (
        <div className="card">
          <h3>{t('Створити користувача','Create user')}</h3>
          <label>{t('Email','Email')}</label>
          <input value={email} onChange={e=>setEmail(e.target.value)} />
          <label>{t('Пароль','Password')}</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} />
          <label>{t('Роль','Role')}</label>
          <select value={role} onChange={e=>setRole(e.target.value)}>
            <option value="USER">USER</option>
            <option value="RESPONSIBLE">RESPONSIBLE</option>
            <option value="MANAGEMENT">MANAGEMENT</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <div style={{marginTop:10}}>
            <button className="btn primary" onClick={createUser}>{t('Створити','Create')}</button>
          </div>

          <h3 style={{marginTop:16}}>{t('Користувачі','Users')}</h3>
          <table className="table">
            <thead><tr><th>{t('Email','Email')}</th><th>{t('Роль','Role')}</th><th>{t('Дата створення','Created')}</th><th>{t('Дії','Actions')}</th></tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{new Date(u.createdAt).toLocaleString()}</td>
                  <td>{u.id !== meId && <button className="btn danger" onClick={()=>deleteUser(u.id, u.email)}>{t('Видалити','Delete')}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
