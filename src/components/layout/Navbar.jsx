import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Heart, Menu, Search, ShoppingBag, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCart } from '../../contexts/CartContext'
import { useWishlist } from '../../contexts/WishlistContext'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { cn } from '../../utils'
import Logo from '../common/Logo'
import LanguageSwitcher from '../common/LanguageSwitcher'
import SearchOverlay from './SearchOverlay'
import MobileMenu from './MobileMenu'

export default function Navbar() {
  const { t } = useTranslation()
  const { count } = useCart()
  const { count: wishlistCount } = useWishlist()
  const { isAuthenticated } = useAuth()
  const { language } = useLanguage()
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const links = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/shop', label: t('nav.shop') },
    { to: '/categories', label: t('nav.categories') },
    { to: '/info/about', label: t('nav.about') },
  ]

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line/80 bg-canvas/95 backdrop-blur-md">
        <div className="container-luxe grid h-[70px] grid-cols-[1fr_auto_1fr] items-center gap-4 lg:h-[82px]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="icon-button -ms-2 lg:hidden"
              aria-label={t('aria.openMenu')}
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav className="hidden items-center gap-7 lg:flex">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    cn(
                      'relative py-2 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors',
                      isActive ? 'text-ink' : 'text-muted hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {link.label}
                      <span
                        className={cn(
                          'absolute -bottom-0.5 start-0 h-px w-full origin-left bg-ink transition-transform duration-300',
                          isActive ? 'scale-x-100' : 'scale-x-0',
                        )}
                      />
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <Logo className="justify-self-center" />

          <div className="flex items-center justify-end gap-0.5 sm:gap-1">
            <LanguageSwitcher className="me-2 hidden xl:inline-flex" compact />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="icon-button"
              aria-label={t('aria.openSearch')}
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </button>
            <Link
              to={isAuthenticated ? '/account' : '/auth/login'}
              className="icon-button hidden sm:inline-flex"
              aria-label={t('nav.account')}
            >
              <User className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </Link>
            <Link
              to="/account/wishlist"
              className="icon-button relative hidden sm:inline-flex"
              aria-label={t('nav.wishlist')}
            >
              <Heart className="h-[18px] w-[18px]" strokeWidth={1.6} />
              {wishlistCount > 0 && (
                <span className="absolute -end-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-accent px-1 text-[8px] font-semibold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>
            {isAuthenticated && (
            <span className="icon-button px-3 py-2 text-[9px] font-medium uppercase tracking-[0.1em] text-muted hover:text-ink">
              <a
                href="/admin/announcement"
                className="relative"
                aria-label={t('nav.adminStudio')}
              >
                {t('admin.announcementBar')}
                <span className="absolute -end-0.5 -top-0.5 grid h-[15px] min-w-[15px] place-items-center rounded-full bg-accent px-1 text-[7px] font-semibold text-white">
                  {t('admin.notifications', { count: 1 })}</span>
              </a>
            </span>
          )}
          <Link
            to="/cart"
            className="icon-button relative"
            aria-label={t('aria.openCart')}
          >
            <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />
            {count > 0 && (
              <span className="absolute -end-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-ink px-1 text-[8px] font-semibold text-white">
                {count}
              </span>
            )}
          </Link>
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  )
}
