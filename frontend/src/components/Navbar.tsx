import { useAuth } from '../../context/AuthContext';
import { translations, type Lang } from '../i18n/translations';

export type AppView = 'explore' | 'my-bookings' | 'manager' | 'holidays';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenAuth: () => void;
  lang: Lang;
}

export function Navbar({ activeView, onNavigate, onOpenAuth, lang }: NavbarProps) {
  const { user, logout } = useAuth();
  const t = translations[lang];

  const navItemClass = (isActive: boolean) =>
    `whitespace-nowrap shrink-0 text-sm font-medium pb-1 border-b-2 transition-colors cursor-pointer ${
      isActive
        ? 'border-teal-600 text-slate-900'
        : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.brand}
        </button>

        {/* Zone 2: 4-5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Navigation principale">
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className={navItemClass(activeView === 'explore')}
          >
            {t.navExplore}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('my-bookings')}
            className={navItemClass(activeView === 'my-bookings')}
          >
            {t.navMyBookings}
          </button>
          {user?.role === 'GESTIONNAIRE' && (
            <button
              type="button"
              onClick={() => onNavigate('manager')}
              className={navItemClass(activeView === 'manager')}
            >
              {t.navManager}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('holidays')}
            className={navItemClass(activeView === 'holidays')}
          >
            {t.navHolidays}
          </button>
          <a
            href="/docs"
            target="_blank"
            rel="noreferrer"
            className="whitespace-nowrap shrink-0 text-sm font-medium text-slate-600 hover:text-slate-900 pb-1 border-b-2 border-transparent hover:border-slate-300 transition-colors"
          >
            {t.navApiDocs}
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={logout}
              title={user.email}
              className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user.fullName.split(' ')[0]} · {t.signOut}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signIn}
            </button>
          )}
        </div>
      </div>

      {/* Mobile secondary compact nav */}
      <nav
        className="flex md:hidden items-center gap-4 px-4 py-2 border-t border-slate-100 overflow-x-auto"
        aria-label="Navigation mobile"
      >
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className={navItemClass(activeView === 'explore')}
        >
          {t.navExplore}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('my-bookings')}
          className={navItemClass(activeView === 'my-bookings')}
        >
          {t.navMyBookings}
        </button>
        {user?.role === 'GESTIONNAIRE' && (
          <button
            type="button"
            onClick={() => onNavigate('manager')}
            className={navItemClass(activeView === 'manager')}
          >
            {t.navManager}
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('holidays')}
          className={navItemClass(activeView === 'holidays')}
        >
          {t.navHolidays}
        </button>
      </nav>
    </header>
  );
}
