import React, { useEffect, useState } from 'react'
import api from '../api'
import { useT } from '../i18n'

export default function Acts() {
  const { t, language } = useT()
  const [acts, setActs] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')

  useEffect(() => {
    load()
  }, [search])

  async function load() {
    const resp = await api.get('/asset-acts', { params: { search: search || undefined, actType: typeFilter !== 'all' ? typeFilter : undefined } })
    setActs(resp.data)
  }

  async function deleteAct(id: number, title: string) {
    const confirmed = window.confirm(t(
      `Видалити акт "${title}"? Це також видалить пов'язані події.`,
      `Delete act "${title}"? This will also remove related events.`
    ))
    if (!confirmed) return
    try {
      await api.delete(`/asset-acts/${id}`)
      await load()
    } catch (err) {
      console.error(err)
      alert(t('Не вдалося видалити акт.', 'Could not delete the act.'))
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{t('Акти', 'Acts')}</h1>
          <div className="muted">{t('Окремий реєстр актів, сформованих для техніки.', 'A dedicated registry of acts created for devices.')}</div>
        </div>
      </div>

      <div className="card card-table">
        <div className="filters" style={{ alignItems: 'center' }}>
          <input className="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('Пошук за пристроєм, інв. номером або назвою акта...', 'Search by device, inventory number, or act title...')} />
          <select style={{ marginLeft: 8 }} value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}>
            <option value="all">{t('Всі типи', 'All types')}</option>
            <option value="REPAIR">{t('Ремонт', 'Repair')}</option>
            <option value="TRANSFER">{t('Передача', 'Transfer')}</option>
          </select>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>{t('Назва акта', 'Act title')}</th>
              <th>{t('Тип акта', 'Act type')}</th>
              <th>{t('Пристрій', 'Device')}</th>
              <th>{t('Локація', 'Location')}</th>
              <th>{t('Примітки', 'Notes')}</th>
              <th>{t('Повернення в роботу', 'Returned')}</th>
              <th>{t('Створив', 'Created by')}</th>
              <th>{t('Дата', 'Date')}</th>
              <th>{t('Дії', 'Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {acts.map((act) => (
              <tr key={act.id}>
                <td style={{ fontWeight: 700 }}>{act.title}</td>
                <td>{act.actType}</td>
                <td>{act.device ? `${act.device.name} (${act.device.inventoryNo})` : '—'}</td>
                <td>{act.location || '—'}</td>
                <td>{act.notes || '—'}</td>
                <td>{act.returnedAt ? new Date(act.returnedAt).toLocaleDateString(language === 'en' ? 'en-GB' : 'uk-UA') : '—'}</td>
                  <td>{act.createdBy?.email || '—'}</td>
                  <td>{new Date(act.createdAt).toLocaleDateString(language === 'en' ? 'en-GB' : 'uk-UA')}</td>
                  <td>
                    <button className="btn danger" onClick={() => deleteAct(act.id, act.title)}>{t('Видалити', 'Delete')}</button>
                  </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}