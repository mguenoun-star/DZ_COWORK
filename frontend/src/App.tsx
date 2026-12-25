import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import LandingPage from './components/LandingPage';
import ExplorerView from './components/ExplorerView';
import MyReservationsView from './components/MyReservationsView';
import ManagerView from './components/ManagerView';
import HolidaysView from './components/HolidaysView';

type View = 'landing' | 'explorer' | 'my-reservations' | 'manager' | 'holidays';

function AppContent() {
  const { user, isManager } = useAuth();
  const [currentView, setCurrentView] = useState<View>('landing');
  const [showAuthModal, setShowAuthModal] = useState(false);

  const handleAuthRequired = () => {
    setShowAuthModal(true);
  };

  const handleGetStarted = () => {
    console.log('Get Started clicked!');
    setCurrentView('explorer');
  };

  const handleLogin = () => {
    console.log('Login clicked!');
    setShowAuthModal(true);
  };

  // Show landing page if not logged in and on landing view
  if (!user && currentView === 'landing') {
    console.log('Showing landing page');
    return (
      <>
        <LandingPage 
          onGetStarted={handleGetStarted}
          onLogin={handleLogin}
        />
        {showAuthModal && (
          <AuthModal onClose={() => {
            console.log('Closing auth modal');
            setShowAuthModal(false);
          }} />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar
        currentView={currentView === 'landing' ? 'explorer' : currentView}
        onViewChange={(view: any) => setCurrentView(view as View)}
        onAuthClick={() => setShowAuthModal(true)}
      />

      <main className="container mx-auto px-4 py-8">
        {currentView === 'explorer' && (
          <ExplorerView onAuthRequired={handleAuthRequired} />
        )}

        {currentView === 'my-reservations' && user && (
          <MyReservationsView />
        )}

        {currentView === 'manager' && isManager && (
          <ManagerView />
        )}

        {currentView === 'holidays' && (
          <HolidaysView />
        )}

        {/* Show message if trying to access restricted views */}
        {currentView === 'my-reservations' && !user && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
            <p className="text-lg text-yellow-800">
              Veuillez vous connecter pour voir vos réservations
            </p>
            <button
              onClick={() => setShowAuthModal(true)}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Se connecter
            </button>
          </div>
        )}

        {currentView === 'manager' && !isManager && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <p className="text-lg text-red-800">
              Accès réservé aux gestionnaires
            </p>
          </div>
        )}
      </main>

      {showAuthModal && (
        <AuthModal onClose={() => setShowAuthModal(false)} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
