import React, { useEffect, useState } from 'react'
import api from '../api'
import AddDocument from './AddDocument'
import { useT } from '../i18n'

export default function Documents({ token }: { token: string }) {
  const { t, language } = useT()
  const [docs, setDocs] = useState<any[]>([])
  const [filter, setFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showAdd, setShowAdd] = useState(false)
  const [showFolderImport, setShowFolderImport] = useState(false)

  useEffect(() => { load() }, [statusFilter])
  async function load() {
    const resp = await api.get('/documents', {
      params: {
        status: statusFilter,
      }
    })
    setDocs(resp.data)
  }

  async function openDocumentFile(documentId: number, title: string) {
    try {
      const doc = docs.find((item) => item.id === documentId)
      const electronAPI = (window as any).electronAPI

      if (doc?.filePath && electronAPI?.openFilePath) {
        await electronAPI.openFilePath(doc.filePath)
        return
      }

      const response = await api.get(`/documents/${documentId}/file`, { responseType: 'blob' })
      const blobUrl = window.URL.createObjectURL(response.data)
      const newWindow = window.open(blobUrl, '_blank', 'noopener,noreferrer')
      if (!newWindow) window.location.href = blobUrl
      window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000)
    } catch (error) {
      alert(t('Файл не знайдено або не вдалося відкрити.', 'File not found or could not be opened.'))
      console.error(error)
    }
  }

  async function deleteDocument(documentId: number, title: string) {
    const confirmed = window.confirm(t(
      `Видалити документ "${title}"? Файл буде також очищено з диска.`,
      `Delete document "${title}"? The file will also be removed from disk.`
    ))
    if (!confirmed) return

    try {
      await api.delete(`/documents/${documentId}`)
      await load()
    } catch (error) {
      alert(t('Не вдалося видалити документ.', 'Could not delete the document.'))
      console.error(error)
    }
  }

  const shown = docs.filter(d => {
    const matchesText = !filter || d.status?.toLowerCase().includes(filter.toLowerCase()) || d.title?.toLowerCase().includes(filter.toLowerCase())
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter
    return matchesText && matchesStatus
  })

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{t('Документи', 'Documents')}</h1>
          <div className="muted">{t('Управління відсканованими документами', 'Scanned documents management')}</div>
        </div>
        <div>
          <button className="btn primary" onClick={()=>setShowAdd(true)}>+ {t('Додати документ', 'Add document')}</button>
          <button className="btn" style={{ marginLeft: 8 }} onClick={()=>setShowFolderImport(true)}>{t('Імпорт з папки', 'Import from folder')}</button>
        </div>
      </div>

      <div className="card card-table">
        <div className="filters" style={{alignItems:'center'}}>
          <input className="search" placeholder={t('Пошук за номером справи або типом...', 'Search by case number or type...')} value={filter} onChange={e=>setFilter(e.target.value)} />
          <div className="filters-right">
            <select className="status-select" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
              <option value="all">{t('Всі статуси', 'All statuses')}</option>
              <option value="IN_WORK">{t('В роботі', 'In progress')}</option>
              <option value="DONE_D3">{t('Вже в Д-3', 'Done in D-3')}</option>
              <option value="ERROR">{t('Помилка', 'Error')}</option>
            </select>
          </div>
        </div>

        <table className="table">
          <thead>
            <tr><th>{t('Назва документа', 'Document title')}</th><th>{t('Тип', 'Type')}</th><th>{t('Пристрій', 'Device')}</th><th>{t('Дата', 'Date')}</th><th>{t('Сторінок', 'Pages')}</th><th>{t('Статус', 'Status')}</th><th>{t('Файл', 'File')}</th><th>{t('Дії', 'Actions')}</th></tr>
          </thead>
          <tbody>
            {shown.map(d => (
              <tr key={d.id}>
                <td style={{fontWeight:700}}>{d.title}</td>
                <td>{d.type}</td>
                <td>{d.device ? `${d.device.name} (${d.device.inventoryNo})` : '—'}</td>
                <td>{new Date(d.createdAt).toLocaleDateString(language === 'en' ? 'en-GB' : 'uk-UA')}</td>
                <td>{d.pages}</td>
                <td>
                  <select defaultValue={d.status} onChange={async (e)=>{
                    const newStatus = e.target.value
                    try{ await api.put(`/documents/${d.id}/status`, { status: newStatus }); load() }catch(err){ console.error(err) }
                  }}>
                    <option value="IN_WORK">{t('В роботі', 'In progress')}</option>
                    <option value="DONE_D3">{t('Вже в Д-3', 'Done in D-3')}</option>
                    <option value="ERROR">{t('Помилка', 'Error')}</option>
                  </select>
                </td>
                <td>
                  {d.filePath ? (
                    <button className="btn" onClick={() => openDocumentFile(d.id, d.title)}>{t('Відкрити', 'Open')}</button>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  <button className="btn danger" onClick={() => deleteDocument(d.id, d.title)}>{t('Видалити', 'Delete')}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal-content">
            <button className="modal-close" onClick={()=>setShowAdd(false)}>✕</button>
            <AddDocument token={token} onCreated={()=>{ setShowAdd(false); load() }} onClose={()=>setShowAdd(false)} mode="manual" />
          </div>
        </div>
      )}

      {showFolderImport && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal-content">
            <button className="modal-close" onClick={()=>setShowFolderImport(false)}>✕</button>
            <AddDocument token={token} onCreated={()=>{ setShowFolderImport(false); load() }} onClose={()=>setShowFolderImport(false)} mode="folder" />
          </div>
        </div>
      )}
    </div>
  )
}
