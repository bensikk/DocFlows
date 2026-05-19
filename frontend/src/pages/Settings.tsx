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
  const [savedMessage, setSavedMessage] = useState('')

  function saveSettings() {
    try {
      localStorage.setItem('start_page', startPage)
      localStorage.setItem('sidebar_collapsed', sidebarCollapsed ? '1' : '0')
      setUiLanguage(language)
      localStorage.setItem('dashboard_refresh_seconds', dashboardRefreshSeconds)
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
    setSavedMessage(t('Скинуто до значень за замовчуванням. Натисніть «Зберегти».', 'Reset to defaults. Click "Save".'))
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
