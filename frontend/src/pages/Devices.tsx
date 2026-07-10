import React, { useContext, useEffect, useState } from 'react'
import api from '../api'
import { AuthContext } from '../AuthContext'
import { useT } from '../i18n'

function getStatusLabel(status: string, t: (uk: string, en: string) => string) {
  switch (status) {
    case 'IN_STOCK':
      return t('На складі', 'In stock')
    case 'ASSIGNED':
      return t('Призначено', 'Assigned')
    case 'IN_REPAIR':
      return t('На ремонті', 'In repair')
    case 'RETIRED':
      return t('Списано', 'Retired')
    default:
      return status
  }
}

function formatDate(value: string, language: string) {
  return new Date(value).toLocaleString(language === 'en' ? 'en-GB' : 'uk-UA')
}

function formatEventDetails(details: any, t: (uk: string, en: string) => string) {
  if (!details) return null

  if (typeof details !== 'string') return String(details)

  try {
    const parsed = JSON.parse(details)
    if (parsed && typeof parsed === 'object') {
      const parts: string[] = []
      if (parsed.status) parts.push(`${t('Стан', 'Status')}: ${getStatusLabel(parsed.status, t)}`)
      if (parsed.location) parts.push(`${t('Кабінет', 'Room')}: ${parsed.location}`)
      if (parsed.notes) parts.push(`${t('Примітка', 'Note')}: ${parsed.notes}`)
      if (parsed.responsibleUserId) parts.push(`${t('Відповідальний', 'Responsible')}: ${parsed.responsibleUserId}`)
      return parts.length ? parts.join(' • ') : null
    }
  } catch (e) {
    return details
  }

  return details
}

function DeviceForm({ device, users, onDone, onClose }: { device?: any, users: any[], onDone: () => void, onClose?: () => void }){
  const { t } = useT()
  const [name, setName] = useState('')
  const [inventoryNo, setInventoryNo] = useState('')
  const [location, setLocation] = useState('')
  const [type, setType] = useState('Принтер')
  const [status, setStatus] = useState('IN_STOCK')
  const [notes, setNotes] = useState('')
  const [responsibleUserId, setResponsibleUserId] = useState('')

  useEffect(()=>{
    if(device){
      setName(device.name || '')
      setInventoryNo(device.inventoryNo || '')
      setLocation(device.location || '')
      setType(device.type || 'Принтер')
      setStatus(device.status || 'IN_STOCK')
      setNotes(device.notes || '')
      setResponsibleUserId(device.responsibleUserId ? String(device.responsibleUserId) : '')
    } else {
      setName('')
      setInventoryNo('')
      setLocation('')
      setType('Принтер')
      setStatus('IN_STOCK')
      setNotes('')
      setResponsibleUserId('')
    }
  }, [device])

  async function submit(e: React.FormEvent){
    e.preventDefault()
    const payload = { name, inventoryNo, type, location, status, notes, responsibleUserId: responsibleUserId ? Number(responsibleUserId) : null }
    if(device && device.id){
      await api.put(`/devices/${device.id}`, payload)
    } else {
      await api.post('/devices', payload)
    }
    onDone()
    onClose && onClose()
  }
  return (
    <form onSubmit={submit} className="add-device-form">
      <h3>{device ? t('Редагувати техніку', 'Edit device') : t('Додати техніку', 'Add device')}</h3>
      <label>{t('Назва', 'Name')}</label>
      <input value={name} onChange={e=>setName(e.target.value)} />
      <label>{t('Інв. номер', 'Inventory no.')}</label>
      <input value={inventoryNo} onChange={e=>setInventoryNo(e.target.value)} />
      <label>{t('Кабінет', 'Room')}</label>
      <input value={location} onChange={e=>setLocation(e.target.value)} />
      <label>{t('Тип', 'Type')}</label>
      <input value={type} onChange={e=>setType(e.target.value)} />
      <label>{t('Стан', 'Status')}</label>
      <select value={status} onChange={e=>setStatus(e.target.value)}>
        <option value="IN_STOCK">{t('На складі', 'In stock')}</option>
        <option value="ASSIGNED">{t('Призначено', 'Assigned')}</option>
        <option value="IN_REPAIR">{t('На ремонті', 'In repair')}</option>
        <option value="RETIRED">{t('Списано', 'Retired')}</option>
      </select>
      <label>{t('Матеріально відповідальна особа', 'Responsible person')}</label>
      <select value={responsibleUserId} onChange={e=>setResponsibleUserId(e.target.value)}>
        <option value="">{t('Не призначено', 'Unassigned')}</option>
        {users.map((user) => (
          <option key={user.id} value={user.id}>{user.email}</option>
        ))}
      </select>
      <label>{t('Примітки', 'Notes')}</label>
      <textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3} />
      <div style={{display:'flex', gap:10, marginTop:10}}>
        <button type="submit" className="btn primary">{device ? t('Оновити', 'Update') : t('Додати', 'Add')}</button>
        <button type="button" className="btn" onClick={()=>onClose && onClose()}>{t('Скасувати', 'Cancel')}</button>
      </div>
    </form>
  )
}

function TransferForm({ device, users, onDone, onClose }: { device: any, users: any[], onDone: () => void, onClose: () => void }) {
  const { t } = useT()
  const [responsibleUserId, setResponsibleUserId] = useState(device?.responsibleUserId ? String(device.responsibleUserId) : '')
  const [location, setLocation] = useState(device?.location || '')
  const [notes, setNotes] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    await api.post(`/devices/${device.id}/transfer`, { responsibleUserId: Number(responsibleUserId), location, notes })
    onDone()
    onClose()
  }

  return (
    <form onSubmit={submit} className="add-device-form">
      <h3>{t('Передача пристрою', 'Transfer device')}</h3>
      <div className="muted">{t('Система автоматично згенерує акт прийому-передачі.', 'The system will automatically generate a transfer act.')}</div>
      <label>{t('Новий відповідальний', 'New responsible person')}</label>
      <select value={responsibleUserId} onChange={(e) => setResponsibleUserId(e.target.value)}>
        <option value="">{t('Оберіть користувача', 'Select a user')}</option>
        {users.map((user) => (
          <option key={user.id} value={user.id}>{user.email}</option>
        ))}
      </select>
      <label>{t('Кабінет', 'Room')}</label>
      <input value={location} onChange={(e) => setLocation(e.target.value)} />
      <label>{t('Коментар', 'Comment')}</label>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      <div style={{display:'flex', gap:10, marginTop:10}}>
        <button type="submit" className="btn primary" disabled={!responsibleUserId}>{t('Передати', 'Transfer')}</button>
        <button type="button" className="btn" onClick={onClose}>{t('Скасувати', 'Cancel')}</button>
      </div>
    </form>
  )
}

function RepairForm({ device, onDone, onClose }: { device: any, onDone: () => void, onClose: () => void }){
  const { t } = useT()
  const [notes, setNotes] = useState('')

  async function submit(e: React.FormEvent){
    e.preventDefault()
    await api.put(`/devices/${device.id}`, { status: 'IN_REPAIR', notes })
    onDone()
    onClose()
  }

  return (
    <form onSubmit={submit} className="add-device-form">
      <h3>{t('Відправити на ремонт', 'Send to repair')}</h3>
      <div className="muted">{t('Додайте примітки про проблему (необов’язково)', 'Add notes about the issue (optional)')}</div>
      <label>{t('Примітки', 'Notes')}</label>
      <textarea value={notes} onChange={(e)=>setNotes(e.target.value)} rows={4} />
      <div style={{display:'flex', gap:10, marginTop:10}}>
        <button type="submit" className="btn primary">{t('Підтвердити', 'Confirm')}</button>
        <button type="button" className="btn" onClick={()=>onClose()}>{t('Скасувати', 'Cancel')}</button>
      </div>
    </form>
  )
}

function DeviceHistory({ deviceId, onClose }: { deviceId: number, onClose: () => void }) {
  const { t, language } = useT()
  const [device, setDevice] = useState<any | null>(null)

  useEffect(() => {
    api.get(`/devices/${deviceId}/history`).then((resp) => setDevice(resp.data))
  }, [deviceId])

  return (
    <div className="modal" role="dialog">
      <div className="modal-content history-modal">
        <button className="modal-close modal-close-visible" onClick={onClose} aria-label={t('Закрити', 'Close')}>✕</button>
        {device ? (
          <div>
            <div className="history-head">
              <div>
                <h3 style={{ marginBottom: 6 }}>{device.name}</h3>
                <div className="muted">{device.inventoryNo} • {device.type} • {device.location}</div>
              </div>
              <div className="history-summary">
                <span className="chip in-work">{getStatusLabel(device.status, t)}</span>
                <span className="muted">{device.responsibleUser?.email || t('Не призначено', 'Unassigned')}</span>
              </div>
            </div>

            <div className="history-sections">
              <div>
                <h4>{t('Історія подій', 'Event history')}</h4>
                <div className="history-list compact-history-list">
                  {device.events.map((event: any) => {
                    const details = formatEventDetails(event.details, t)
                    return (
                      <div className="history-item compact-history-item" key={event.id}>
                        <div className="history-item-top">
                          <div style={{ fontWeight: 700 }}>{event.title}</div>
                          <div className="muted">{formatDate(event.createdAt, language)}</div>
                        </div>
                        <div className="history-meta-row">
                          {event.actor ? <span className="history-meta">{t('Ініціатор', 'Actor')}: {event.actor.email}</span> : null}
                          {event.assetAct ? <span className="history-meta">{t('Акт', 'Act')}: {event.assetAct.title}</span> : null}
                        </div>
                        {details ? <div className="history-details">{details}</div> : null}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div>
                <h4>{t('Пов’язані акти', 'Linked acts')}</h4>
                <div className="history-list compact-history-list">
                  {device.acts.map((act: any) => (
                    <div className="history-item compact-history-item" key={act.id}>
                      <div className="history-item-top">
                        <div style={{ fontWeight: 700 }}>{act.title}</div>
                        <div className="muted">{formatDate(act.createdAt, language)}</div>
                      </div>
                      <div className="history-meta-row">
                        <span className="history-meta">{act.actType}</span>
                        <span className="history-meta">{act.createdBy?.email || t('Система', 'System')}</span>
                      </div>
                      {act.notes ? <div className="history-details">{act.notes}</div> : null}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : <div className="muted">{t('Завантаження...', 'Loading...')}</div>}
      </div>
    </div>
  )
}

export default function Devices(){
  const { t } = useT()
  const { role } = useContext(AuthContext) as any
  const [devices, setDevices] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [responsibleFilter, setResponsibleFilter] = useState('')
  // modalDevice: undefined = closed, null = add, object = edit
  const [modalDevice, setModalDevice] = useState<any | null | undefined>(undefined)
  const [historyDeviceId, setHistoryDeviceId] = useState<number | null>(null)
  const [transferDevice, setTransferDevice] = useState<any | null>(null)
  const [repairDevice, setRepairDevice] = useState<any | null>(null)
  const canManageAssets = role === 'ADMIN' || role === 'RESPONSIBLE'
  const canDelete = role === 'ADMIN'

  useEffect(()=>{ loadUsers() }, [])
  useEffect(()=>{ load() }, [search, statusFilter, responsibleFilter])
  async function load(){
    const resp = await api.get('/devices', { params: { search: search || undefined, status: statusFilter || undefined, responsibleUserId: responsibleFilter || undefined } })
    setDevices(resp.data)
  }
  async function loadUsers(){
    try {
      const resp = await api.get('/users')
      setUsers(resp.data)
    } catch (e) {
      setUsers([])
    }
  }

  async function removeDevice(id: string){
    if(!confirm(t('Видалити цю техніку?', 'Delete this device?'))) return
    await api.delete(`/devices/${id}`)
    load()
  }

  async function returnToWork(deviceId: number){
    if(!confirm(t('Повернути пристрій в роботу?', 'Return device to work?'))) return
    await api.put(`/devices/${deviceId}`, { status: 'ASSIGNED' })
    load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{t('Техніка', 'Devices')}</h1>
          <div className="muted">{t('Керування пристроями', 'Device management')}</div>
        </div>
        <div>
          {canManageAssets ? (
          <button className="btn primary" onClick={()=>setModalDevice(null)}>+ {t('Додати техніку', 'Add device')}</button>
          ) : null}
        </div>
      </div>

      <div className="card">
        <div className="filters" style={{ alignItems: 'center' }}>
          <input className="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('Пошук за назвою, номером, типом...', 'Search by name, number, type...')} />
          <div className="filters-right">
            <select className="status-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">{t('Усі стани', 'All statuses')}</option>
              <option value="IN_STOCK">{t('На складі', 'In stock')}</option>
              <option value="ASSIGNED">{t('Призначено', 'Assigned')}</option>
              <option value="IN_REPAIR">{t('На ремонті', 'In repair')}</option>
              <option value="RETIRED">{t('Списано', 'Retired')}</option>
            </select>
            <select className="status-select" value={responsibleFilter} onChange={(e) => setResponsibleFilter(e.target.value)}>
              <option value="">{t('Усі відповідальні', 'All responsibles')}</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>{user.email}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="cards-grid">
        {devices.map(d => (
          <div className="device-card card" key={d.id}>
              <div className="device-top">
                <div className="device-avatar">{d.name ? d.name[0].toUpperCase() : 'A'}</div>
                <div>
                  <div style={{fontWeight:700}}>{d.name}</div>
                  <div className="muted">{d.type} • {d.inventoryNo}</div>
                  <div className="muted">{d.location}</div>
                  <div style={{marginTop:8, display:'flex', gap:8, alignItems:'center', flexWrap:'wrap'}}>
                    <span className={"chip " + (d.status === 'IN_REPAIR' || d.status === 'RETIRED' ? 'error' : 'in-work')}>{getStatusLabel(d.status, t)}</span>
                    <div className="muted">{t('Відповідальний', 'Responsible')}: {d.responsibleUser?.email || t('Не призначено', 'Unassigned')}</div>
                  </div>
                  <div className="muted" style={{marginTop:6}}>{t('Документи', 'Documents')}: {d._count?.documents || 0} • {t('Акти', 'Acts')}: {d._count?.acts || 0} • {t('Події', 'Events')}: {d._count?.events || 0}</div>
                </div>
              </div>
              <div className="card-actions">
                <button className="btn" onClick={()=>setHistoryDeviceId(d.id)}>{t('Історія', 'History')}</button>
                {d.status !== 'IN_REPAIR' ? (
                  // Variant A: quick send to repair opens modal with notes
                  canManageAssets ? <button className="btn" onClick={()=>setRepairDevice(d)}>{t('На ремонт', 'To repair')}</button> : null
                ) : (
                  // Variant B: quick return to work
                  canManageAssets ? <button className="btn" onClick={()=>returnToWork(d.id)}>{t('В роботі', 'Return')}</button> : null
                )}
                {canManageAssets ? <button className="btn primary" onClick={()=>setModalDevice(d)}>{t('Редагувати', 'Edit')}</button> : null}
                {canDelete ? <button className="btn danger" onClick={()=>removeDevice(d.id)}>{t('Видалити', 'Delete')}</button> : null}
              </div>
          </div>
        ))}
      </div>

      {modalDevice !== undefined && (
        <div className="modal" role="dialog">
          <div className="modal-content">
            <button className="modal-close" onClick={()=>setModalDevice(undefined)}>✕</button>
            <DeviceForm device={modalDevice ?? undefined} users={users} onDone={load} onClose={()=>setModalDevice(undefined)} />
          </div>
        </div>
      )}

      {transferDevice && (
        <div className="modal" role="dialog">
          <div className="modal-content">
            <button className="modal-close" onClick={()=>setTransferDevice(null)}>✕</button>
            <TransferForm device={transferDevice} users={users} onDone={load} onClose={()=>setTransferDevice(null)} />
          </div>
        </div>
      )}

      {repairDevice && (
        <div className="modal" role="dialog">
          <div className="modal-content">
            <button className="modal-close" onClick={()=>setRepairDevice(null)}>✕</button>
            <RepairForm device={repairDevice} onDone={load} onClose={()=>setRepairDevice(null)} />
          </div>
        </div>
      )}

      {historyDeviceId ? <DeviceHistory deviceId={historyDeviceId} onClose={() => setHistoryDeviceId(null)} /> : null}
    </div>
  )
}
