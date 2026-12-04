import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  BarChart3,
  Boxes,
  ChevronRight,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Store,
  Tags,
  Users,
  X,
  HelpCircle,
  Ruler,
  Settings,
  Truck,
} from 'lucide-react'
import { cn } from '../../../utils'
import { useAuth } from '../../../contexts/AuthContext'
import Logo from '../../common/Logo'

const navGroups = [
  {
    key: 'overview',
    items: [{ to: '/admin', end: true, labelKey: 'dashboard', Icon: LayoutDashboard }],
  },
  {
    key: 'manage',
    items: [
      { to: '/admin/products', labelKey: 'products', Icon: Package },
      { to: '/admin/categories', labelKey: 'categories', Icon: Tags },
      { to: '/admin/orders', labelKey: 'orders', Icon: ShoppingCart },
      { to: '/admin/customers', labelKey: 'customers', Icon: Users },
      { to: '/admin/homepage', labelKey: 'homepage', Icon: LayoutDashboard },
      { to: '/admin/size-guide', labelKey: 'sizeGuide', Icon: Ruler },
    ],
  },
  {
    key: 'grow',
    items: [{ to: '/admin/analytics', labelKey: 'analytics', Icon: BarChart3 }],
  },
]

export default function AdminSidebar({ open, onClose }) {
  const { t } = useTranslation()
  const { user } = useAuth()

  return (
    <>
      {open && (
        <button
          type="button"
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-ink/40 backdrop-blur-[2px] lg:hidden"
          aria-label={t('admin.closeMenu')}
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 start-0 z-[75] flex w-[260px] flex-col bg-ink text-white transition-transform duration-300 lg:translate-x-0 rtl:lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full',
        )}
      >
        <div className="flex h-[74px] items-center justify-between border-b border-white/10 px-5">
          <Logo light />
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/70 lg:hidden"
            aria-label={t('admin.closeMenu')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-5 py-4">
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[8px] font-semibold uppercase tracking-[0.18em] text-white/70">
            {t('admin.panel')}
          </span>
          <span className="text-[10px] text-white/30">Studio v1.0</span>
        </div>

        <nav className="thin-scrollbar flex-1 overflow-y-auto px-3 pb-6">
          {navGroups.map((group) => (
            <div key={group.key} className="mb-6">
              <p className="mb-2 px-3 text-[8px] font-semibold uppercase tracking-[0.2em] text-white/30">
                {t(`admin.${group.key}`)}
              </p>
              <div className="space-y-1">
                {group.items.map(({ to, end, labelKey, Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] transition',
                        isActive
                          ? 'bg-white/10 font-medium text-white'
                          : 'text-white/55 hover:bg-white/5 hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={cn('h-4 w-4', isActive ? 'text-accent-light' : 'text-white/40')} strokeWidth={1.6} />
                        <span className="flex-1">{t(`admin.${labelKey}`)}</span>
                        {isActive && <ChevronRight className="h-3.5 w-3.5 text-white/30 rtl-flip" />}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] text-white/55 transition hover:bg-white/5 hover:text-white"
          >
            <Store className="h-4 w-4 text-white/40" strokeWidth={1.6} />
            {t('admin.storefront')}
          </Link>
          <Link
            to="/info/contact"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] text-white/55 transition hover:bg-white/5 hover:text-white"
          >
            <HelpCircle className="h-4 w-4 text-white/40" strokeWidth={1.6} />
            {t('admin.help')}
          </Link>
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-3">
            <Boxes className="h-4 w-4 text-accent-light" strokeWidth={1.6} />
            <div>
              <p className="text-[9px] font-medium text-white/70">{t('admin.adminProfile')}</p>
              <p className="text-[8px] text-white/30">{user?.email || 'Store Admin'}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
