import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, type PublicHoliday } from '../api/client';

export default function HolidaysView() {
  const { token, isManager } = useAuth();
  const [holidays, setHolidays] = useState<PublicHoliday[]>([]);
  const [year, setYear] = useState(2026);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadHolidays();
  }, [year]);

  const loadHolidays = async () => {
    try {
      setLoading(true);
      const data = await api.listHolidays(year);
      setHolidays(data.holidays);
      setError('');
    } catch (err) {
      setError('Erreur lors du chargement des jours fériés');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    if (!token) return;

    try {
      setSyncing(true);
      const result = await api.syncHolidays(year, token);
      alert(`✓ Synchronisation réussie: ${result.total_holidays} jours fériés`);
      await loadHolidays();
    } catch (err) {
      alert('Erreur lors de la synchronisation');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="mt-4 text-gray-600">Chargement...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <p className="text-red-800">{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Jours fériés</h1>
          <p className="text-gray-600">
            Calendrier des jours fériés en Algérie - Tarif +20% appliqué
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value={2025}>2025</option>
            <option value={2026}>2026</option>
            <option value={2027}>2027</option>
          </select>

          {isManager && (
            <button
              onClick={handleSync}
              disabled={syncing}
              className="px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {syncing ? 'Synchronisation...' : '🔄 Synchroniser'}
            </button>
          )}
        </div>
      </div>

      {holidays.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-600">Aucun jour férié trouvé pour {year}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {holidays.map((holiday) => {
            const date = new Date(holiday.date);
            const isUpcoming = date > new Date();

            return (
              <div
                key={holiday.id}
                className={`border rounded-lg p-4 ${
                  isUpcoming
                    ? 'bg-green-50 border-green-200'
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1">
                      {holiday.name}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {date.toLocaleDateString('fr-FR', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                    {holiday.is_national && (
                      <span className="inline-block mt-2 px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                        National
                      </span>
                    )}
                  </div>
                  {isUpcoming && (
                    <span className="text-green-600 font-semibold text-sm">
                      À venir
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="font-semibold text-gray-900 mb-2">ℹ️ Information</h3>
        <p className="text-sm text-gray-700">
          Les jours fériés entraînent une majoration de <strong>+20%</strong> sur le tarif horaire de base.
          Les données proviennent de l'API Nager.Date et sont complétées localement.
        </p>
      </div>
    </div>
  );
}
