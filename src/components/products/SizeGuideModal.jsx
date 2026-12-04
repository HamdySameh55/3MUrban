import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../utils'
import Modal from '../common/Modal'

const EMPTY_MEASUREMENTS = []

// Per-product size guide. Renders ONLY measurements entered and saved by Admin.
// No hardcoded/generic measurement values are shown. If none exist, shows a simple notice.
export default function SizeGuideModal({ open, onClose, measurements = EMPTY_MEASUREMENTS }) {
  const { t } = useTranslation()
  const [language, setLanguage] = useState('en')

  const rows = Array.isArray(measurements) ? measurements.filter((m) => m && (m.nameEn || m.nameAr) && m.value !== '') : []
  const sizes = Array.from(new Set(rows.map((m) => (m.size || '').trim() || '—')))
  const names = Array.from(new Set(rows.map((m) => (m.nameEn || m.nameAr || '').trim())))
  const nameArFor = (name) => rows.find((m) => (m.nameEn || m.nameAr || '').trim() === name)?.nameAr || name
  const valueFor = (size, name) => {
    const sz = size === '—' ? '' : size.trim()
    const found = rows.find(
      (m) => (m.size || '').trim() === sz && (m.nameEn || m.nameAr || '').trim() === name,
    )
    return found ? found.value : '—'
  }

  const ar = language === 'ar'

  return (
    <Modal open={open} onClose={onClose} title={t('product.sizeGuideTitle')} size="lg">
      {rows.length === 0 ? (
        <div className="rounded-xl border border-line bg-white/40 p-8 text-center">
          <p className="text-sm text-muted">{t('product.measurementsUnavailable')}</p>
        </div>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm leading-7 text-muted">{t('product.sizeGuideBodyPerProduct')}</p>
            <div className="flex shrink-0 rounded-full bg-sand p-1 text-[10px] font-semibold">
              <button type="button" onClick={() => setLanguage('en')} className={cn('rounded-full px-3 py-1.5', !ar ? 'bg-white shadow-sm text-ink' : 'text-muted')}>EN</button>
              <button type="button" onClick={() => setLanguage('ar')} className={cn('rounded-full px-3 py-1.5', ar ? 'bg-white shadow-sm text-ink' : 'text-muted')}>ع</button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[420px] text-sm">
              <thead className="bg-sand/60 text-[10px] uppercase tracking-[0.1em] text-muted">
                <tr>
                  <th className="px-4 py-3 text-start">{t('product.size')}</th>
                  {names.map((name) => (
                    <th key={name} className="px-4 py-3 text-start">{ar ? nameArFor(name) : name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sizes.map((size) => (
                  <tr key={size} className="border-t border-line/70">
                    <td className="px-4 py-3 font-medium text-ink">{size}</td>
                    {names.map((name) => (
                      <td key={name} className="px-4 py-3 text-muted">{valueFor(size, name)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Modal>
  )
}
