import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Ruler } from 'lucide-react'
import { cn } from '../../utils'
import { cmsService } from '../../services/cmsService'
import Breadcrumbs from '../../components/common/Breadcrumbs'

export default function SizeGuidePage() {
  const { t } = useTranslation()
  const [guides, setGuides] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let isMounted = true
    cmsService.getPublicSizeGuides()
      .then((data) => {
        if (isMounted) setGuides(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (isMounted) setError('Unable to load size guides.')
      })
      .finally(() => { if (isMounted) setLoading(false) })
    return () => { isMounted = false }
  }, [])

  if (loading) {
    return <div className="container-luxe py-24 text-center">{t('common.loading')}</div>
  }

  if (error) {
    return (
      <div className="container-luxe py-24 text-center">
        <p className="text-lg text-ink">{error}</p>
      </div>
    )
  }

  return (
    <div className="container-luxe py-7 sm:py-10">
      <Breadcrumbs items={[{ label: t('nav.home'), to: '/' }, { label: t('info.sizeGuideTitle') }]} className="mb-8" />
      <div className="max-w-3xl">
        <h1 className="text-3xl font-medium leading-[1.1] tracking-[-0.04em] text-ink sm:text-4xl lg:text-5xl">
          {t('info.sizeGuideTitle')}
        </h1>
        <p className="mt-5 text-lg font-light leading-8 text-ink/75">{t('info.sizeGuideIntro')}</p>
      </div>

      {guides.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-line bg-white/40 p-8 text-center">
          <Ruler className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-4 text-sm text-muted">
            No size guide is currently available for this category. Please refer to the size options on each product page.
          </p>
        </div>
      ) : (
        <div className="mt-9 space-y-10">
          {guides.map((guide) => (
            <div key={guide.id} className="rounded-2xl border border-line bg-white p-6">
              <h2 className="text-xl font-medium text-ink">{guide.titleEn}</h2>
              {guide.descriptionEn && <p className="mt-2 text-sm text-muted">{guide.descriptionEn}</p>}
              {guide.imageUrl && (
                <img src={guide.imageUrl} alt={guide.titleEn} className="mt-4 max-h-64 rounded-xl object-cover" />
              )}
              {guide.measurements && guide.measurements.length > 0 && (
                <div className="mt-4 overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-line">
                        <th className="px-3 py-2 text-start font-medium text-ink">Size</th>
                        {Array.from(new Set(guide.measurements.map((m) => m.measurementNameEn))).map((name) => (
                          <th key={name} className="px-3 py-2 text-start font-medium text-ink">{name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from(new Set(guide.measurements.map((m) => m.sizeLabel))).map((size) => (
                        <tr key={size} className="border-b border-line/50">
                          <td className="px-3 py-2 font-medium text-ink">{size}</td>
                          {Array.from(new Set(guide.measurements.map((m) => m.measurementNameEn))).map((name) => {
                            const cell = guide.measurements.find((m) => m.sizeLabel === size && m.measurementNameEn === name)
                            return <td key={name} className="px-3 py-2 text-muted">{cell?.value || '—'}</td>
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}