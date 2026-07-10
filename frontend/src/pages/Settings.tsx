import React, { useState } from 'react'
import { normalizeLanguage, setUiLanguage, useT, type UiLanguage } from '../i18n'

type StartPage = 'dashboard' | 'documents' | 'devices' | 'profile' | 'settings'

function getStoredBoolean(key: string, fallback = false) {
  try {
    return localStorage.getItem(key) === '1'
  } catch (e) {
    return fallback
  }
}

function getStoredString<T extends string>(key: string, fallback: T): T {
  try {
    return (localStorage.getItem(key) as T) || fallback
  } catch (e) {
    return fallback
  }
}

export default function Settings({ onLogout }: { onLogout: () => void }) {
  const { t } = useT()
  const electronAPI = (window as any).electronAPI

  const START_PAGE_OPTIONS: Array<{ value: StartPage; label: string }> = [
    { value: 'dashboard', label: t('Панель', 'Dashboard') },
    { value: 'documents', label: t('Документи', 'Documents') },
    { value: 'devices', label: t('Техніка', 'Devices') },
    { value: 'profile', label: t('Профіль', 'Profile') },
    { value: 'settings', label: t('Налаштування', 'Settings') },
  ]

  const [startPage, setStartPage] = useState<StartPage>(getStoredString<StartPage>('start_page', 'dashboard'))
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(getStoredBoolean('sidebar_collapsed', false))
  const [language, setLanguage] = useState<UiLanguage>(normalizeLanguage(getStoredString('ui_language', 'uk')))
  const [dashboardRefreshSeconds, setDashboardRefreshSeconds] = useState<string>(getStoredString('dashboard_refresh_seconds', '0'))
  const [fileSaveFolder, setFileSaveFolder] = useState<string>(getStoredString('file_save_folder', ''))
  const [savedMessage, setSavedMessage] = useState('')

  function saveSettings() {
    try {
      localStorage.setItem('start_page', startPage)
      localStorage.setItem('sidebar_collapsed', sidebarCollapsed ? '1' : '0')
      setUiLanguage(language)
      localStorage.setItem('dashboard_refresh_seconds', dashboardRefreshSeconds)
      localStorage.setItem('file_save_folder', fileSaveFolder)
      setSavedMessage(t('Налаштування збережено', 'Settings saved'))
    } catch (e) {
      setSavedMessage(t('Не вдалося зберегти налаштування', 'Failed to save settings'))
    }
  }

  function resetSettings() {
    setStartPage('dashboard')
    setSidebarCollapsed(false)
    setLanguage('uk')
    setDashboardRefreshSeconds('0')
    setFileSaveFolder('')
    setSavedMessage(t('Скинуто до значень за замовчуванням. Натисніть «Зберегти».', 'Reset to defaults. Click "Save".'))
  }

  async function chooseFolder() {
    if (!electronAPI?.chooseSaveFolder) {
      setSavedMessage(t('Вибір папки доступний тільки в Electron.', 'Folder picking is available only in Electron.'))
      return
    }
    const folder = await electronAPI.chooseSaveFolder()
    if (folder) setFileSaveFolder(folder)
  }

  return (
    <div>
      <div className="card">
        <h2>{t('Налаштування', 'Settings')}</h2>
        <p className="muted">{t('Параметри інтерфейсу та поведінки застосунку.', 'Interface and application behavior settings.')}</p>

        <label>{t('Стартова сторінка після входу', 'Start page after sign in')}</label>
        <select value={startPage} onChange={(e) => setStartPage(e.target.value as StartPage)}>
          {START_PAGE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <label>{t('Мова інтерфейсу', 'Interface language')}</label>
        <select value={language} onChange={(e) => setLanguage(e.target.value as UiLanguage)}>
          <option value="uk">{t('Українська', 'Ukrainian')}</option>
          <option value="en">English</option>
        </select>

        <label>{t('Стан лівого меню за замовчуванням', 'Default left sidebar state')}</label>
        <select value={sidebarCollapsed ? 'collapsed' : 'expanded'} onChange={(e) => setSidebarCollapsed(e.target.value === 'collapsed')}>
          <option value="expanded">{t('Розгорнуте', 'Expanded')}</option>
          <option value="collapsed">{t('Згорнуте', 'Collapsed')}</option>
        </select>

        <label>{t('Автооновлення дашборду (сек)', 'Dashboard auto-refresh (sec)')}</label>
        <select value={dashboardRefreshSeconds} onChange={(e) => setDashboardRefreshSeconds(e.target.value)}>
          <option value="0">{t('Вимкнено', 'Disabled')}</option>
          <option value="15">15</option>
          <option value="30">30</option>
          <option value="60">60</option>
        </select>

        <label>{t('Папка для збереження файлів', 'Folder for saving files')}</label>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input value={fileSaveFolder} onChange={(e) => setFileSaveFolder(e.target.value)} placeholder={t('Напр. C:\\Docs\\Scans', 'e.g. C:\\Docs\\Scans')} style={{ marginBottom: 0, flex: 1 }} />
          <button type="button" className="btn" onClick={chooseFolder}>{t('Обрати', 'Choose')}</button>
        </div>
        <div className="muted" style={{ marginTop: -4, marginBottom: 12 }}>
          {t('Файли будуть зберігатися в цю папку і відкриватися автоматично після завантаження.', 'Files will be saved to this folder and opened automatically after upload.')}
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn primary" onClick={saveSettings}>{t('Зберегти', 'Save')}</button>
          <button type="button" className="btn" onClick={resetSettings}>{t('Скинути', 'Reset')}</button>
        </div>

        {savedMessage ? <p className="muted" style={{ marginTop: 12 }}>{savedMessage}</p> : null}

        <div style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid #e6eefc' }}>
          <h3 style={{ margin: '0 0 8px 0' }}>{t('Акаунт', 'Account')}</h3>
          <p className="muted" style={{ marginBottom: 12 }}>
            {t('Завершіть поточну сесію на цьому пристрої.', 'End the current session on this device.')}
          </p>
          <button type="button" className="btn danger" onClick={onLogout}>
            {t('Вийти з акаунта', 'Sign out')}
          </button>
        </div>
      </div>
    </div>
  )
}
