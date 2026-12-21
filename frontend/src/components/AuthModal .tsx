import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiClientError } from '../api/client';
import { useAuth } from '../../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(fullName, email, password);
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Impossible de joindre le serveur.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function quickDemoLogin(demoEmail: string, demoPass: string) {
    setError(null);
    setSubmitting(true);
    try {
      await login(demoEmail, demoPass);
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Échec de connexion démo.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h2 id="auth-modal-title" className="text-lg font-bold text-slate-900">
            {mode === 'login' ? 'Connexion à DZ-Cowork' : 'Créer un compte Étudiant'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de connexion"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Connexion
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Inscription
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-fullname" className="block text-xs font-medium text-slate-700 mb-1">
                Nom complet
              </label>
              <input
                id="auth-fullname"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex. : Amine Benali"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
              Adresse email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="etudiant@estin.dz ou freelance@gmail.com"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1">
              Mot de passe
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 caractères"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {error && (
            <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            {submitting
              ? 'Traitement...'
              : mode === 'login'
                ? 'Se connecter'
                : 'Créer mon compte'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200">
          <p className="text-xs font-semibold text-slate-700 mb-2.5">
            Comptes de démonstration (accès immédiat)
          </p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => quickDemoLogin('amine@estin.dz', 'Etudiant2026!')}
              className="text-left px-3 py-2 text-xs border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 rounded-lg transition-colors cursor-pointer"
            >
              <span className="font-semibold text-slate-900">Étudiant universitaire (-30 %)</span>
              <span className="block text-slate-500 font-mono-tabular mt-0.5">
                amine@estin.dz · Etudiant2026!
              </span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => quickDemoLogin('sara@gmail.com', 'Etudiant2026!')}
              className="text-left px-3 py-2 text-xs border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 rounded-lg transition-colors cursor-pointer"
            >
              <span className="font-semibold text-slate-900">Freelance (tarif standard)</span>
              <span className="block text-slate-500 font-mono-tabular mt-0.5">
                sara@gmail.com · Etudiant2026!
              </span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => quickDemoLogin('gestionnaire@dzcowork.dz', 'Manager2026!')}
              className="text-left px-3 py-2 text-xs border border-slate-200 hover:border-teal-500 hover:bg-teal-50/40 rounded-lg transition-colors cursor-pointer"
            >
              <span className="font-semibold text-slate-900">Gestionnaire (CRUD &amp; supervision)</span>
              <span className="block text-slate-500 font-mono-tabular mt-0.5">
                gestionnaire@dzcowork.dz · Manager2026!
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
