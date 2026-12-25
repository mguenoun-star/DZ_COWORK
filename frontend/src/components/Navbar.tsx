import { useAuth } from '../context/AuthContext';

export type AppView = 'explorer' | 'my-reservations' | 'manager' | 'holidays';

interface NavbarProps {
  currentView: AppView;
  onViewChange: (view: AppView) => void;
  onAuthClick: () => void;
}

export default function Navbar({ currentView, onViewChange, onAuthClick }: NavbarProps) {
  const { user, logout, activeCount, maxQuota, isManager } = useAuth();

  const navItemClass = (isActive: boolean) =>
    `whitespace-nowrap text-sm font-medium px-3 py-2 rounded-lg transition-colors cursor-pointer ${
      isActive
        ? 'bg-blue-100 text-blue-700'
        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo / Brand */}
          <button
            type="button"
            onClick={() => onViewChange('explorer')}
            className="text-xl font-bold text-blue-600 cursor-pointer hover:text-blue-700"
          >
            DZ-Cowork
          </button>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={() => onViewChange('explorer')}
              className={navItemClass(currentView === 'explorer')}
            >
              Explorer
            </button>
            
            {user && (
              <button
                type="button"
                onClick={() => onViewChange('my-reservations')}
                className={navItemClass(currentView === 'my-reservations')}
              >
                Mes Réservations
                {activeCount > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-xs font-semibold bg-blue-600 text-white rounded-full">
                    {activeCount}/{maxQuota}
                  </span>
                )}
              </button>
            )}

            {isManager && (
              <button
                type="button"
                onClick={() => onViewChange('manager')}
                className={navItemClass(currentView === 'manager')}
              >
                Gestion
              </button>
            )}

            <button
              type="button"
              onClick={() => onViewChange('holidays')}
              className={navItemClass(currentView === 'holidays')}
            >
              Jours Fériés
            </button>
          </nav>

          {/* Auth Button */}
          <div className="flex items-center">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-700">
                  {user.full_name}
                  {isManager && <span className="ml-2 text-xs font-semibold text-blue-600">GESTIONNAIRE</span>}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Déconnexion
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onAuthClick}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                Connexion
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        <nav className="flex md:hidden items-center gap-2 pb-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => onViewChange('explorer')}
            className={navItemClass(currentView === 'explorer')}
          >
            Explorer
          </button>
          
          {user && (
            <button
              type="button"
              onClick={() => onViewChange('my-reservations')}
              className={navItemClass(currentView === 'my-reservations')}
            >
              Réservations
            </button>
          )}

          {isManager && (
            <button
              type="button"
              onClick={() => onViewChange('manager')}
              className={navItemClass(currentView === 'manager')}
            >
              Gestion
            </button>
          )}

          <button
            type="button"
            onClick={() => onViewChange('holidays')}
            className={navItemClass(currentView === 'holidays')}
          >
            Fériés
          </button>
        </nav>
      </div>
    </header>
  );
}
