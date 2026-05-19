import { useEffect, useMemo, useState } from 'react'

export type UiLanguage = 'uk' | 'en'

const UI_LANGUAGE_KEY = 'ui_language'
const LANGUAGE_CHANGED_EVENT = 'ui-language-changed'

export function normalizeLanguage(value: string | null | undefined): UiLanguage {
  if (value === 'ru') return 'en'
  return value === 'en' ? 'en' : 'uk'
}

export function getUiLanguage(): UiLanguage {
  try {
    return normalizeLanguage(localStorage.getItem(UI_LANGUAGE_KEY))
  } catch (e) {
    return 'uk'
  }
}

export function setUiLanguage(language: UiLanguage) {
  try {
    localStorage.setItem(UI_LANGUAGE_KEY, language)
  } catch (e) {
    // noop for environments where localStorage is unavailable
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LANGUAGE_CHANGED_EVENT, { detail: language }))
  }
}

export function useUiLanguage() {
  const [language, setLanguage] = useState<UiLanguage>(getUiLanguage())

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === UI_LANGUAGE_KEY) {
        setLanguage(getUiLanguage())
      }
    }

    const onLanguageChanged = () => {
      setLanguage(getUiLanguage())
    }

    window.addEventListener('storage', onStorage)
    window.addEventListener(LANGUAGE_CHANGED_EVENT, onLanguageChanged)

    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener(LANGUAGE_CHANGED_EVENT, onLanguageChanged)
    }
  }, [])

  return language
}

export function useT() {
  const language = useUiLanguage()

  return useMemo(() => {
    return {
      language,
      t: (uk: string, en: string) => (language === 'en' ? en : uk),
    }
  }, [language])
}
