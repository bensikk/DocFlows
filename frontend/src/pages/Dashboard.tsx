import React, { useEffect, useMemo, useState } from 'react'
import api from '../api'
import { useT } from '../i18n'

export default function Dashboard(){
  const { t } = useT()
  const [devices, setDevices] = useState<any[]>([])
  const [docs, setDocs] = useState<any[]>([])

  useEffect(() => {
    load()
  }, [])

  async function load() {
    try {
      const [devicesResp, docsResp] = await Promise.all([
        api.get('/devices'),
        api.get('/documents'),
      ])
      setDevices(Array.isArray(devicesResp.data) ? devicesResp.data : [])
      setDocs(Array.isArray(docsResp.data) ? docsResp.data : [])
    } catch (err) {
      console.error('Failed to load dashboard data', err)
      setDevices([])
      setDocs([])
    }
  }

  const todayDoneCount = useMemo(() => {
    const today = new Date()
    const isSameDay = (dateValue?: string) => {
      if (!dateValue) return false
      const date = new Date(dateValue)
      return (
        date.getFullYear() === today.getFullYear() &&
        date.getMonth() === today.getMonth() &&
        date.getDate() === today.getDate()
      )
    }

    return docs.filter((d) => d.status === 'DONE_D3' && isSameDay(d.updatedAt || d.createdAt)).length
  }, [docs])

  const latestDocs = useMemo(() => {
    return [...docs]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .slice(0, 5)
  }, [docs])

  return (
    <div className="center">
      <div className="topbar">
        <div>
          <h2>{t('Панель керування', 'Dashboard')}</h2>
          <div className="muted">{t('Огляд системи, останні дії та статистика.', 'System overview, latest actions, and stats.')}</div>
        </div>
      </div>

      <div className="grid-4" style={{marginTop:18, gridTemplateColumns:'repeat(3, 1fr)'}}>
        <div className="card stat-card">
          <div className="muted">{t('Всього техніки', 'Total devices')}</div>
          <h3>{devices.length}</h3>
        </div>
        <div className="card stat-card">
          <div className="muted">{t('Документів', 'Documents')}</div>
          <h3>{docs.length}</h3>
        </div>
        <div className="card stat-card">
          <div className="muted">{t('Оброблено сьогодні', 'Processed today')}</div>
          <h3>{todayDoneCount}</h3>
        </div>
      </div>

      <div style={{marginTop:18}}>
        <div className="card large-panel">
          <h3>{t('Останні документи', 'Recent documents')}</h3>
          <ul className="doc-list" style={{marginTop:12}}>
            {latestDocs.length === 0 ? (
              <li>
                <div className="muted">{t('Документів поки немає', 'No documents yet')}</div>
              </li>
            ) : (
              latestDocs.map((doc) => (
                <li key={doc.id}>
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                    <div>
                      <strong>{doc.title || t('Без назви', 'Untitled')}</strong>
                      <div className="muted">{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : '-'}</div>
                    </div>
                    <div className={`chip ${doc.status === 'DONE_D3' ? 'done' : doc.status === 'ERROR' ? 'error' : 'in-work'}`}>
                      {doc.status === 'DONE_D3' ? t('Вже в Д-3', 'Done in D-3') : doc.status === 'ERROR' ? t('Помилка', 'Error') : t('В роботі', 'In progress')}
                    </div>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}
