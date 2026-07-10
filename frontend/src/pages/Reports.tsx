import React, { useEffect, useState } from 'react'
import api from '../api'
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

export default function Reports() {
  const { t, language } = useT()
  const [report, setReport] = useState<any | null>(null)
  const [users, setUsers] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [responsibleUserId, setResponsibleUserId] = useState('')
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'devices' | 'documents'>('devices')
  const [docs, setDocs] = useState<any[]>([])

  useEffect(() => {
    loadUsers()
  }, [])

  useEffect(() => {
    loadReport()
  }, [search, status, responsibleUserId])

  useEffect(() => {
    if (activeTab === 'documents') loadDocuments()
  }, [activeTab])

  async function loadUsers() {
    try {
      const resp = await api.get('/users')
      setUsers(resp.data)
    } catch (e) {
      setUsers([])
    }
  }

  async function loadReport() {
    try {
      setError('')
      const resp = await api.get('/reports/inventory', {
        params: {
          search: search || undefined,
          status: status || undefined,
          responsibleUserId: responsibleUserId || undefined,
        },
      })
      setReport(resp.data)
    } catch (e) {
      setError(t('Не вдалося завантажити звіт', 'Failed to load report'))
    }
  }

  async function loadDocuments() {
    try {
      const resp = await api.get('/documents')
      setDocs(resp.data)
    } catch (e) {
      console.error(e)
      setDocs([])
    }
  }

  function docsStats() {
    const total = docs.length
    const needD3 = docs.filter(d => d.status === 'IN_WORK').length
    const done = docs.filter(d => d.status === 'DONE_D3').length
    const errors = docs.filter(d => d.status === 'ERROR').length
    const today = (() => {
      const start = new Date(); start.setHours(0,0,0,0)
      return docs.filter(d => d.status === 'DONE_D3' && new Date(d.updatedAt) >= start).length
    })()
    const withoutFile = docs.filter(d => !d.filePath).length
    return { total, needD3, done, today, errors, withoutFile }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{t('Звіти', 'Reports')}</h1>
          <div className="muted">{t('Інвентаризація, фільтрація активів та оперативна звітність.', 'Inventory, asset filtering, and operational reporting.')}</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={"btn " + (activeTab === 'devices' ? 'primary' : '')} onClick={()=>setActiveTab('devices')}>{t('Техніка','Devices')}</button>
          <button className={"btn " + (activeTab === 'documents' ? 'primary' : '')} onClick={()=>setActiveTab('documents')}>{t('Документи','Documents')}</button>
        </div>
      </div>

      <div className="card">
        <div className="filters" style={{ alignItems: 'center' }}>
          <input className="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('Пошук за назвою, інв. номером, типом...', 'Search by name, inventory number, type...')} />
          <div className="filters-right">
            <select className="status-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t('Усі стани', 'All statuses')}</option>
              <option value="IN_STOCK">{t('На складі', 'In stock')}</option>
              <option value="ASSIGNED">{t('Призначено', 'Assigned')}</option>
              <option value="IN_REPAIR">{t('На ремонті', 'In repair')}</option>
              <option value="RETIRED">{t('Списано', 'Retired')}</option>
            </select>
            <select className="status-select" value={responsibleUserId} onChange={(e) => setResponsibleUserId(e.target.value)}>
              <option value="">{t('Усі відповідальні', 'All responsibles')}</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>{user.email}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error ? <div className="card"><div className="muted">{error}</div></div> : null}

      {activeTab === 'devices' && report ? (
        <>
          <div className="grid-4" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
            <div className="card stat-card"><div className="muted">{t('Усього активів', 'Total assets')}</div><h3>{report.summary.totalDevices}</h3></div>
            <div className="card stat-card"><div className="muted">{t('Призначено', 'Assigned')}</div><h3>{report.summary.assignedDevices}</h3></div>
            <div className="card stat-card"><div className="muted">{t('На ремонті', 'In repair')}</div><h3>{report.summary.inRepairDevices}</h3></div>
            <div className="card stat-card"><div className="muted">{t('Списано', 'Retired')}</div><h3>{report.summary.retiredDevices}</h3></div>
            <div className="card stat-card"><div className="muted">{t('Сформовані акти', 'Generated acts')}</div><h3>{report.summary.generatedActs}</h3></div>
          </div>

          <div className="grid-main" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="card">
              <h2>{t('За типами', 'By type')}</h2>
              <table className="table">
                <thead>
                  <tr><th>{t('Тип', 'Type')}</th><th>{t('Кількість', 'Count')}</th></tr>
                </thead>
                <tbody>
                  {report.byType.map((item: any) => (
                    <tr key={item.label}><td>{item.label}</td><td>{item.value}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card">
              <h2>{t('За станами', 'By status')}</h2>
              <table className="table">
                <thead>
                  <tr><th>{t('Стан', 'Status')}</th><th>{t('Кількість', 'Count')}</th></tr>
                </thead>
                <tbody>
                  {report.byStatus.map((item: any) => (
                    <tr key={item.label}><td>{getStatusLabel(item.label, t)}</td><td>{item.value}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card card-table">
            <h2>{t('Інвентаризаційний зріз', 'Inventory snapshot')}</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>{t('Пристрій', 'Device')}</th>
                  <th>{t('Тип', 'Type')}</th>
                  <th>{t('Інв. номер', 'Inventory no.')}</th>
                  <th>{t('Стан', 'Status')}</th>
                  <th>{t('Відповідальний', 'Responsible')}</th>
                  <th>{t('Документи', 'Documents')}</th>
                  <th>{t('Акти', 'Acts')}</th>
                  <th>{t('Оновлено', 'Updated')}</th>
                </tr>
              </thead>
              <tbody>
                {report.devices.map((device: any) => (
                  <tr key={device.id}>
                    <td style={{ fontWeight: 700 }}>{device.name}</td>
                    <td>{device.type}</td>
                    <td>{device.inventoryNo}</td>
                    <td>{getStatusLabel(device.status, t)}</td>
                    <td>{device.responsibleUser?.email || t('Не призначено', 'Unassigned')}</td>
                    <td>{device.documents.length}</td>
                    <td>{device.acts.length}</td>
                    <td>{new Date(device.updatedAt).toLocaleDateString(language === 'en' ? 'en-GB' : 'uk-UA')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {activeTab === 'documents' && (
        <>
          <div className="grid-4" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
            {(() => {
              const s = docsStats()
              return (
                <>
                  <div className="card stat-card"><div className="muted">{t('Усього документів','Total documents')}</div><h3>{s.total}</h3></div>
                  <div className="card stat-card"><div className="muted">{t('Потрібно прикріпити в Д-3','Need to attach to D-3')}</div><h3>{s.needD3}</h3></div>
                  <div className="card stat-card"><div className="muted">{t('Вже в Д-3','Already in D-3')}</div><h3>{s.done}</h3></div>
                  <div className="card stat-card"><div className="muted">{t('Прикріплено сьогодні','Attached today')}</div><h3>{s.today}</h3></div>
                  <div className="card stat-card"><div className="muted">{t('Без файлу','Without file')}</div><h3>{s.withoutFile}</h3></div>
                </>
              )
            })()}
          </div>

          <div className="card">
            <h2>{t('Розподіл за типами', 'By type')}</h2>
            <table className="table">
              <thead><tr><th>{t('Тип','Type')}</th><th>{t('Кількість','Count')}</th></tr></thead>
              <tbody>
                {Object.entries(docs.reduce((acc: any, d: any) => { acc[d.type] = (acc[d.type] || 0) + 1; return acc }, {})).map(([type, count]) => (
                  <tr key={type}><td>{type}</td><td>{count}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card card-table">
            <h2>{t('Останні документи', 'Recent documents')}</h2>
            <table className="table">
              <thead><tr><th>{t('Назва','Title')}</th><th>{t('Тип','Type')}</th><th>{t('Статус','Status')}</th><th>{t('Дата','Date')}</th></tr></thead>
              <tbody>
                {docs.slice(0,50).map(d => (
                  <tr key={d.id}><td style={{fontWeight:700}}>{d.title}</td><td>{d.type}</td><td>{d.status}</td><td>{new Date(d.updatedAt).toLocaleString(language==='en'?'en-GB':'uk-UA')}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}