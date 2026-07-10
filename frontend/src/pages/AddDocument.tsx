import React, { useState } from 'react'
import axios from 'axios'
import { useT } from '../i18n'

type AddDocumentMode = 'manual' | 'folder'

function stripExtension(fileName: string) {
  return fileName.replace(/\.[^.]+$/, '').trim()
}

function inferPages(fileBaseName: string, fallback: number) {
  const match = fileBaseName.match(/(\d+)\s*(стр|ст\.?|pages?|p\.?|page)?$/i)
  return match ? Math.max(1, Number(match[1])) : fallback
}

function inferCaseNumber(fileBaseName: string, fallback: string) {
  const match = fileBaseName.match(/\d{2,}/g)
  return match?.[0] || fallback || fileBaseName
}

function inferType(fileBaseName: string, fallbackType: string) {
  const lower = fileBaseName.toLowerCase()
  if (lower.includes('ухвал')) return 'Ухвала'
  if (lower.includes('клопот')) return 'Клопотання'
  if (lower.includes('повідом')) return 'Повідомлення'
  if (lower.includes('лист')) return 'Лист'
  if (lower.includes('справ')) return 'Справа'
  if (lower.includes('протокол')) return 'Протокол'
  return fallbackType || 'Скан'
}

function getStoredString(key: string, fallback = '') {
  try {
    return localStorage.getItem(key) || fallback
  } catch (e) {
    return fallback
  }
}

function openLocalFile(filePath: string) {
  const electronAPI = (window as any).electronAPI
  if (electronAPI?.openFilePath) {
    electronAPI.openFilePath(filePath)
    return
  }
  window.open(`file://${filePath.replace(/\\/g, '/')}`, '_blank', 'noopener,noreferrer')
}

export default function AddDocument({ token, onCreated, onClose, mode = 'manual' }: { token: string, onCreated: () => void, onClose?: ()=>void, mode?: AddDocumentMode }){
  const { t } = useT()
  const isFolderImport = mode === 'folder'
  const [caseNumber, setCaseNumber] = useState('')
  const [type, setType] = useState('RULING')
  const [customType, setCustomType] = useState('')
  const [pagesStr, setPagesStr] = useState('1')
  const [processNumber, setProcessNumber] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [folderFiles, setFolderFiles] = useState<File[]>([])
  const [folderName, setFolderName] = useState('')
  const [folderStatus, setFolderStatus] = useState('IN_WORK')
  const [isImporting, setIsImporting] = useState(false)
  const saveFolder = getStoredString('file_save_folder', '')

  const typeLabelMap: Record<string, string> = {
    RULING: t('Ухвала', 'Ruling'),
    MOTION: t('Клопотання', 'Motion'),
    NOTICE: t('Повідомлення', 'Notice'),
    LETTER: t('Лист', 'Letter'),
    CASE: t('Справа', 'Case'),
    PROTOCOL: t('Протокол', 'Protocol'),
  }

  async function submitFolderImport(e: React.FormEvent) {
    e.preventDefault()
    if (!folderFiles.length) return

    setIsImporting(true)
    try {
      const parsedPages = parseInt((pagesStr || '').toString().replace(/[^0-9]/g, ''), 10) || 1
      const fallbackType = customType || typeLabelMap[type] || type || 'Скан'

      for (const fileItem of folderFiles) {
        const baseName = stripExtension(fileItem.name)
        const resolvedCaseNumber = inferCaseNumber(baseName, caseNumber || folderName || baseName)
        const resolvedType = inferType(baseName, fallbackType)
        const resolvedPages = inferPages(baseName, parsedPages)

        const response = await axios.post(
          'http://localhost:3000/documents',
          {
            caseNumber: resolvedCaseNumber,
            type: resolvedType,
            pages: resolvedPages,
            processNumber,
            status: folderStatus,
          },
          { headers: { Authorization: `Bearer ${token}` } }
        )

        const doc = response.data
        const fd = new FormData()
        if (saveFolder) fd.append('targetDir', saveFolder)
        fd.append('file', fileItem)
        await axios.post(`http://localhost:3000/documents/${doc.id}/upload`, fd, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } })
      }

      onCreated()
    } finally {
      setIsImporting(false)
    }
  }

  async function submit(e: React.FormEvent){
    e.preventDefault()
    if (isFolderImport) return submitFolderImport(e)

    const realType = customType || typeLabelMap[type] || type
    // extract integer from pagesStr (accept '56', '56стр', 'сторінок 56' etc.)
    const pagesParsed = parseInt((pagesStr || '').toString().replace(/[^0-9]/g, ''), 10) || 1
    const resp = await axios.post('http://localhost:3000/documents', { caseNumber, type: realType, pages: pagesParsed, processNumber }, { headers: { Authorization: `Bearer ${token}` } })
    const doc = resp.data
    if (file){
      const fd = new FormData()
      if (saveFolder) fd.append('targetDir', saveFolder)
      fd.append('file', file)
      await axios.post(`http://localhost:3000/documents/${doc.id}/upload`, fd, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } })
    }
    onCreated()
  }

  const folderInputProps = {
    webkitdirectory: 'true',
    directory: 'true',
    multiple: true,
  } as any

  function onFolderPick(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(e.target.files || [])
    setFolderFiles(selectedFiles)
    const firstPath = selectedFiles[0]?.webkitRelativePath || ''
    const topFolder = firstPath ? firstPath.split('/')[0] : ''
    setFolderName(topFolder)
    const lower = topFolder.toLowerCase()
    if (lower.includes('в д-3')) setFolderStatus('DONE_D3')
    else if (lower.includes('помил')) setFolderStatus('ERROR')
    else setFolderStatus('IN_WORK')
  }

  return (
    <form onSubmit={submit} className="add-doc-form">
      <h3>{isFolderImport ? t('Імпорт документів з папки', 'Import documents from folder') : t('Додати документ', 'Add document')}</h3>
      <div className="muted">
        {isFolderImport
          ? t('Оберіть папку сканів, і система створить документи за назвами файлів.', 'Choose a folder of scans and the system will create documents from file names.')
          : t('Заповніть інформацію про новий документ', 'Fill in information about the new document')}
      </div>

      {isFolderImport ? (
        <>
          <label>{t('Папка зі сканами', 'Scans folder')}</label>
          <input type="file" {...folderInputProps} onChange={onFolderPick} />
          {folderName ? <div className="muted" style={{ marginTop: -6, marginBottom: 8 }}>{t('Папка', 'Folder')}: {folderName}</div> : null}
          <label>{t('Статус при імпорті', 'Import status')}</label>
          <select value={folderStatus} onChange={(e) => setFolderStatus(e.target.value)}>
            <option value="IN_WORK">{t('В роботі', 'In progress')}</option>
            <option value="DONE_D3">{t('Вже в Д-3', 'Done in D-3')}</option>
            <option value="ERROR">{t('Помилка', 'Error')}</option>
          </select>
        </>
      ) : null}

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

      {isFolderImport ? null : (
        <>
          <label>{t('Файл (скан)', 'File (scan)')}</label>
          <input type="file" onChange={e=>setFile(e.target.files?e.target.files[0]:null)} />
        </>
      )}

      <div style={{display:'flex', gap:10, marginTop:10}}>
        <button type="submit" className="btn primary" disabled={isFolderImport && (!folderFiles.length || isImporting)}>
          {isImporting ? t('Імпорт...', 'Importing...') : isFolderImport ? t('Імпортувати', 'Import') : t('Додати', 'Add')}
        </button>
        <button type="button" className="btn" onClick={()=>onClose && onClose()}>{t('Скасувати', 'Cancel')}</button>
      </div>
    </form>
  )
}
