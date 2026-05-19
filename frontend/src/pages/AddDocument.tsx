import React, { useState } from 'react'
import axios from 'axios'
import { useT } from '../i18n'

export default function AddDocument({ token, onCreated, onClose }: { token: string, onCreated: () => void, onClose?: ()=>void }){
  const { t } = useT()
  const [caseNumber, setCaseNumber] = useState('')
  const [type, setType] = useState('RULING')
  const [customType, setCustomType] = useState('')
  const [pagesStr, setPagesStr] = useState('1')
  const [processNumber, setProcessNumber] = useState('')
  const [file, setFile] = useState<File | null>(null)

  async function submit(e: React.FormEvent){
    e.preventDefault()
  const typeLabelMap: Record<string, string> = {
    RULING: t('Ухвала', 'Ruling'),
    MOTION: t('Клопотання', 'Motion'),
    NOTICE: t('Повідомлення', 'Notice'),
    LETTER: t('Лист', 'Letter'),
    CASE: t('Справа', 'Case'),
    PROTOCOL: t('Протокол', 'Protocol'),
  }
  const realType = customType || typeLabelMap[type] || type
  // extract integer from pagesStr (accept '56', '56стр', 'сторінок 56' etc.)
  const pagesParsed = parseInt((pagesStr || '').toString().replace(/[^0-9]/g, ''), 10) || 1
  const resp = await axios.post('http://localhost:3000/documents', { caseNumber, type: realType, pages: pagesParsed, processNumber }, { headers: { Authorization: `Bearer ${token}` } })
    const doc = resp.data
    if (file){
      const fd = new FormData(); fd.append('file', file)
      await axios.post(`http://localhost:3000/documents/${doc.id}/upload`, fd, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } })
    }
    onCreated()
  }

  return (
    <form onSubmit={submit} className="add-doc-form">
      <h3>{t('Додати документ', 'Add document')}</h3>
      <div className="muted">{t('Заповніть інформацію про новий документ', 'Fill in information about the new document')}</div>

      <label>{t('Номер справи', 'Case number')}</label>
      <input value={caseNumber} onChange={e=>setCaseNumber(e.target.value)} />

      <label>{t('Тип', 'Type')}</label>
      <select value={type} onChange={e=>setType(e.target.value)}>
        <option value="RULING">{t('Ухвала', 'Ruling')}</option>
        <option value="MOTION">{t('Клопотання', 'Motion')}</option>
        <option value="NOTICE">{t('Повідомлення', 'Notice')}</option>
        <option value="LETTER">{t('Лист', 'Letter')}</option>
        <option value="CASE">{t('Справа', 'Case')}</option>
        <option value="PROTOCOL">{t('Протокол', 'Protocol')}</option>
      </select>

      <label>{t('Або введіть свій тип', 'Or enter custom type')}</label>
      <input value={customType} onChange={e=>setCustomType(e.target.value)} />

      {type === 'CASE' && (
        <>
          <label>{t('Номер провадження', 'Proceeding number')}</label>
          <input value={processNumber} onChange={e=>setProcessNumber(e.target.value)} />
        </>
      )}

  <label>{t('Кількість сторінок', 'Number of pages')}</label>
  <input type="text" value={pagesStr} onChange={e=>setPagesStr(e.target.value)} placeholder="56" />

      <label>{t('Файл (скан)', 'File (scan)')}</label>
      <input type="file" onChange={e=>setFile(e.target.files?e.target.files[0]:null)} />

      <div style={{display:'flex', gap:10, marginTop:10}}>
        <button type="submit" className="btn primary">{t('Додати', 'Add')}</button>
        <button type="button" className="btn" onClick={()=>onClose && onClose()}>{t('Скасувати', 'Cancel')}</button>
      </div>
    </form>
  )
}
