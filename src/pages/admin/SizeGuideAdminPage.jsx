import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Trash2, Edit, Save, X, Upload } from 'lucide-react'
import { cn } from '../../utils'
import { cmsService } from '../../services/cmsService'
import { useToast } from '../../contexts/ToastContext'

const emptyForm = {
  titleEn: '', titleAr: '', descriptionEn: '', descriptionAr: '',
  displayOrder: 0, isActive: true, categoryIds: [], measurements: [],
}

export default function AdminSizeGuidePage() {
  const { t } = useTranslation()
  const { addToast } = useToast()
  const [guides, setGuides] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null) // null | 'new' | guide object
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const refresh = async () => {
    setLoading(true)
    try {
      const [g, c] = await Promise.all([
        cmsService.getSizeGuides(),
        fetch('/api/categories').then((r) => r.json()).catch(() => []),
      ])
      setGuides(Array.isArray(g) ? g : [])
      setCategories(Array.isArray(c) ? c : [])
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  const resetForm = () => setForm(emptyForm)

  const startEdit = (guide) => {
    setForm({
      titleEn: guide.titleEn || '',
      titleAr: guide.titleAr || '',
      descriptionEn: guide.descriptionEn || '',
      descriptionAr: guide.descriptionAr || '',
      displayOrder: guide.displayOrder || 0,
      isActive: guide.isActive ?? true,
      categoryIds: guide.categoryIds || [],
      measurements: guide.measurements || [],
    })
    setEditing(guide)
  }

  const handleSave = async () => {
    if (!form.titleEn.trim() || !form.titleAr.trim()) {
      addToast('Title (EN and AR) is required.', 'error')
      return
    }
    setSaving(true)
    try {
      if (editing === 'new') {
        await cmsService.createSizeGuide(form)
        addToast('Created', 'success')
      } else {
        await cmsService.updateSizeGuide(editing.id, form)
        addToast('Updated', 'success')
      }
      setEditing(null)
      resetForm()
      refresh()
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this size guide?')) return
    try {
      await cmsService.deleteSizeGuide(id)
      addToast('Deleted', 'success')
      refresh()
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    }
  }

  const handleToggle = async (guide) => {
    try {
      await cmsService.updateSizeGuide(guide.id, { ...guide, isActive: !guide.isActive, categoryIds: guide.categoryIds || [], measurements: guide.measurements || [] })
      refresh()
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    }
  }

  const handleImageUpload = async (id, file) => {
    try {
      await cmsService.uploadSizeGuideImage(id, file)
      addToast('Image uploaded', 'success')
      refresh()
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
    }
  }

  if (loading) return <div className="container-luxe py-24 text-center">{t('common.loading')}</div>

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-medium tracking-tight">Size Guides</h1>
        <button onClick={() => { resetForm(); setEditing('new') }} className="btn-primary text-xs flex items-center gap-2">
          <Plus className="h-3.5 w-3.5" /> Add Size Guide
        </button>
      </div>

      {editing && (
        <div className="rounded-2xl border border-line bg-white p-6 space-y-4">
          <h2 className="text-lg font-medium">{editing === 'new' ? 'New Size Guide' : 'Edit Size Guide'}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input className="input" placeholder="Title (EN)" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} />
            <input className="input" placeholder="Title (AR)" value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} dir="rtl" />
            <textarea className="input" placeholder="Description (EN)" value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} />
            <textarea className="input" placeholder="Description (AR)" value={form.descriptionAr} onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })} dir="rtl" />
          </div>
          <div className="flex gap-3">
            <button onClick={handleSave} disabled={saving} className="btn-primary text-xs">
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button onClick={() => { setEditing(null); resetForm() }} className="btn-secondary text-xs">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {guides.length === 0 && <p className="text-sm text-muted">No size guides yet.</p>}
        {guides.map((g) => (
          <div key={g.id} className="flex items-center gap-4 rounded-xl border border-line p-4">
            {g.imageUrl && <img src={g.imageUrl} alt="" className="h-16 w-24 rounded-lg object-cover bg-sand" />}
            <div className="flex-1">
              <p className="text-sm font-medium">{g.titleEn}</p>
              <p className="text-xs text-muted" dir="rtl">{g.titleAr}</p>
              <p className="text-xs text-muted mt-1">{g.measurements?.length || 0} measurements, {g.categoryIds?.length || 0} categories</p>
            </div>
            <span className={`text-xs ${g.isActive ? 'text-green-600' : 'text-gray-400'}`}>{g.isActive ? 'Active' : 'Inactive'}</span>
            <button onClick={() => startEdit(g)} className="text-blue-500 hover:text-blue-700 text-xs">Edit</button>
            <button onClick={() => handleToggle(g)} className="text-blue-500 hover:text-blue-700 text-xs">Toggle</button>
            <label className="cursor-pointer text-blue-500 hover:text-blue-700 text-xs">
              Upload Image
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files[0] && handleImageUpload(g.id, e.target.files[0])} />
            </label>
            <button onClick={() => handleDelete(g.id)} className="text-red-500 hover:text-red-700">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}