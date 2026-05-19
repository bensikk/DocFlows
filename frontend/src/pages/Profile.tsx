import React from 'react'
import { useT } from '../i18n'

export default function Profile(){
  const { t } = useT()
  return (
    <div>
      <div className="card">
        <h2>{t('Профіль', 'Profile')}</h2>
        <p className="muted">{t("Ім'я: Адміністратор", 'Name: Administrator')}</p>
        <p className="muted">Email: admin@court.local</p>
      </div>
    </div>
  )
}
