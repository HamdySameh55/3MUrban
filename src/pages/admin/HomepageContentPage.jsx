import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Trash2, Edit, Save, X, Upload } from 'lucide-react'
import { cn } from '../../utils'
import { cmsService } from '../../services/cmsService'
import { useToast } from '../../contexts/ToastContext'

export default function AdminHomepageContentPage() {
  const { t } = useTranslation()
  const { addToast } = useToast()
  const [heroSlides, setHeroSlides] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [tickerEnabled, setTickerEnabled] = useState(false)
  const [loading, setLoading] = useState(true)
  const [editingSlide, setEditingSlide] = useState(null)
  const [editingAnn, setEditingAnn] = useState(null)
  const [slideForm, setSlideForm] = useState({ titleEn: '', titleAr: '', subtitleEn: '', subtitleAr: '', ctaTextEn: '', ctaTextAr: '', ctaUrl: '', displayOrder: 0, isActive: true })
  const [annForm, setAnnForm] = useState({ messageEn: '', messageAr: '', displayOrder: 0, isActive: true })

  const refresh = async () => {
    setLoading(true)
    try {
      const [slides, anns, ticker] = await Promise.all([
        cmsService.getHeroSlides(),
        cmsService.getAnnouncements(),
        cmsService.getTickerEnabled(),
      ])
      setHeroSlides(Array.isArray(slides) ? slides : [])
      setAnnouncements(Array.isArray(anns) ? anns : [])
      setTickerEnabled(!!ticker)
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  const handleToggleTicker = async () => {
    try {
      await cmsService.setTickerEnabled(!tickerEnabled)
      setTickerEnabled(!tickerEnabled)
      addToast('Saved', 'success')
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    }
  }

  const handleCreateSlide = async () => {
    setSlideForm({ titleEn: '', titleAr: '', subtitleEn: '', subtitleAr: '', ctaTextEn: '', ctaTextAr: '', ctaUrl: '', displayOrder: heroSlides.length, isActive: true })
    setEditingSlide('new')
  }

  const handleEditSlide = (slide) => {
    setSlideForm({
      titleEn: slide.titleEn || '', titleAr: slide.titleAr || '',
      subtitleEn: slide.subtitleEn || '', subtitleAr: slide.subtitleAr || '',
      ctaTextEn: slide.ctaTextEn || '', ctaTextAr: slide.ctaTextAr || '',
      ctaUrl: slide.ctaUrl || '', displayOrder: slide.displayOrder || 0, isActive: slide.isActive ?? true,
    })
    setEditingSlide(slide)
  }

  const handleSaveSlide = async () => {
    try {
      if (editingSlide === 'new') {
        await cmsService.createHeroSlide(slideForm)
      } else {
        await cmsService.updateHeroSlide(editingSlide.id, slideForm)
      }
      addToast('Saved', 'success')
      setEditingSlide(null)
      refresh()
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    }
  }

  const handleUploadSlideImage = async (id, file) => {
    try {
      await cmsService.uploadHeroImage(id, file)
      addToast('Image uploaded', 'success')
      refresh()
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    }
  }

  const handleDeleteSlide = async (id) => {
    if (!window.confirm('Delete this slide?')) return
    try {
      await cmsService.deleteHeroSlide(id)
      addToast('Deleted', 'success')
      refresh()
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    }
  }

  const handleCreateAnn = () => {
    setAnnForm({ messageEn: '', messageAr: '', displayOrder: announcements.length, isActive: true })
    setEditingAnn('new')
  }

  const handleEditAnn = (a) => {
    setAnnForm({ messageEn: a.messageEn || '', messageAr: a.messageAr || '', displayOrder: a.displayOrder || 0, isActive: a.isActive ?? true })
    setEditingAnn(a)
  }

  const handleSaveAnn = async () => {
    try {
      if (editingAnn === 'new') {
        await cmsService.createAnnouncement(annForm)
      } else {
        await cmsService.updateAnnouncement(editingAnn.id, annForm)
      }
      addToast('Saved', 'success')
      setEditingAnn(null)
      refresh()
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    }
  }

  const handleDeleteAnn = async (id) => {
    if (!window.confirm('Delete this announcement?')) return
    try {
      await cmsService.deleteAnnouncement(id)
      addToast('Deleted', 'success')
      refresh()
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    }
  }

  if (loading) {
    return <div className="container-luxe py-24 text-center">{t('common.loading')}</div>
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-medium tracking-tight">Homepage Content</h1>
        <p className="mt-1 text-sm text-muted">Manage hero slides and announcement ticker.</p>
      </div>

      {/* Ticker */}
      <section className="rounded-2xl border border-line bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium">Announcement Ticker</h2>
          <button onClick={handleToggleTicker} className="btn-secondary text-xs">
            {tickerEnabled ? 'Disable' : 'Enable'}
          </button>
        </div>
        {editingAnn && (
          <div className="mb-4 rounded-xl border border-line p-4 space-y-3">
            <input className="input" placeholder="Message (EN)" value={annForm.messageEn} onChange={(e) => setAnnForm({ ...annForm, messageEn: e.target.value })} />
            <input className="input" placeholder="Message (AR)" value={annForm.messageAr} onChange={(e) => setAnnForm({ ...annForm, messageAr: e.target.value })} dir="rtl" />
            <div className="flex gap-3">
              <button onClick={handleSaveAnn} className="btn-primary text-xs">Save</button>
              <button onClick={() => setEditingAnn(null)} className="btn-secondary text-xs">Cancel</button>
            </div>
          </div>
        )}
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
              <div className="flex-1">
                <p className="text-sm font-medium">{a.messageEn}</p>
                <p className="text-sm text-muted" dir="rtl">{a.messageAr}</p>
              </div>
              <span className={`text-xs ${a.isActive ? 'text-green-600' : 'text-gray-400'}`}>{a.isActive ? 'Active' : 'Inactive'}</span>
              <button onClick={() => handleEditAnn(a)} className="text-blue-500 hover:text-blue-700 text-xs">Edit</button>
              <button onClick={() => handleDeleteAnn(a.id)} className="text-red-500 hover:text-red-700">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button onClick={handleCreateAnn} className="btn-secondary text-xs flex items-center gap-2">
            <Plus className="h-3.5 w-3.5" /> Add Announcement
          </button>
        </div>
      </section>

      {/* Hero Slides */}
      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="text-lg font-medium mb-4">Hero Slides</h2>
        {editingSlide && (
          <div className="mb-4 rounded-xl border border-line p-4 space-y-3">
            {editingSlide !== 'new' && editingSlide.imageUrl && (
              <div className="mb-3">
                <img src={editingSlide.imageUrl} alt="" className="h-32 rounded-lg object-cover" />
                <label className="cursor-pointer text-blue-500 hover:text-blue-700 text-xs mt-2 inline-block">
                  Replace Image
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files[0] && handleUploadSlideImage(editingSlide.id, e.target.files[0])} />
                </label>
              </div>
            )}
            <input className="input" placeholder="Title (EN)" value={slideForm.titleEn} onChange={(e) => setSlideForm({ ...slideForm, titleEn: e.target.value })} />
            <input className="input" placeholder="Title (AR)" value={slideForm.titleAr} onChange={(e) => setSlideForm({ ...slideForm, titleAr: e.target.value })} dir="rtl" />
            <textarea className="input" placeholder="Subtitle (EN)" value={slideForm.subtitleEn} onChange={(e) => setSlideForm({ ...slideForm, subtitleEn: e.target.value })} />
            <textarea className="input" placeholder="Subtitle (AR)" value={slideForm.subtitleAr} onChange={(e) => setSlideForm({ ...slideForm, subtitleAr: e.target.value })} dir="rtl" />
            <input className="input" placeholder="CTA Text (EN)" value={slideForm.ctaTextEn} onChange={(e) => setSlideForm({ ...slideForm, ctaTextEn: e.target.value })} />
            <input className="input" placeholder="CTA Text (AR)" value={slideForm.ctaTextAr} onChange={(e) => setSlideForm({ ...slideForm, ctaTextAr: e.target.value })} dir="rtl" />
            <input className="input" placeholder="CTA URL" value={slideForm.ctaUrl} onChange={(e) => setSlideForm({ ...slideForm, ctaUrl: e.target.value })} />
            <div className="flex gap-3">
              <button onClick={handleSaveSlide} className="btn-primary text-xs">Save</button>
              <button onClick={() => setEditingSlide(null)} className="btn-secondary text-xs">Cancel</button>
            </div>
          </div>
        )}
        <div className="space-y-4">
          {heroSlides.map((s) => (
            <div key={s.id} className="flex items-center gap-4 rounded-xl border border-line p-3">
              {s.imageUrl && <img src={s.imageUrl} alt="" className="h-16 w-24 rounded-lg object-cover bg-sand" />}
              <div className="flex-1">
                <p className="text-sm font-medium">{s.titleEn}</p>
                <p className="text-xs text-muted" dir="rtl">{s.titleAr}</p>
              </div>
              <span className={`text-xs ${s.isActive ? 'text-green-600' : 'text-gray-400'}`}>{s.isActive ? 'Active' : 'Inactive'}</span>
              <button onClick={() => handleEditSlide(s)} className="text-blue-500 hover:text-blue-700 text-xs">Edit</button>
              <button onClick={() => handleDeleteSlide(s.id)} className="text-red-500 hover:text-red-700">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button onClick={handleCreateSlide} className="btn-secondary text-xs flex items-center gap-2">
            <Plus className="h-3.5 w-3.5" /> Add Hero Slide
          </button>
        </div>
      </section>
    </div>
  )
}