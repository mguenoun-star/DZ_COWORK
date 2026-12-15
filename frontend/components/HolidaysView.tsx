import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, type HolidaySyncReport } from '../api/client';
import { translations, type Lang } from '../i18n/translations';

interface HolidaysViewProps {
  lang: Lang;
}

export function HolidaysView({ lang }: HolidaysViewProps) {
  const t = translations[lang];
  const [year, setYear] = useState(2026);
  const [report, setReport] = useState<HolidaySyncReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHolidays = useCallback(async (targetYear: number, force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getHolidays(targetYear, force);
      setReport(res);
    } catch {
      setError('Impossible de charger le calendrier des jours fériés.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHolidays(year);
  }, [year, loadHolidays]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.holidaysTitle}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Intégration Nager.Date (timeout 2s + cache 6h) avec repli automatique sur{' '}
            <code className="font-mono-tabular text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              data/jours_feries_dz.json
            </code>
            .
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[2026, 2027].map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => setYear(y)}
                className={`px-3 py-1.5 text-xs font-mono-tabular font-semibold rounded-md cursor-pointer ${
                  year === y ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {y}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => loadHolidays(year, true)}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.refreshHolidays}</span>
          </button>
        </div>
      </div>

      {report && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Mode actif</p>
            <p className="text-sm font-bold text-slate-900 mt-1">
              {report.source === 'NAGER_AND_LOCAL'
                ? 'Nager.Date + Fallback Local'
                : 'Fallback Local (jours_feries_dz.json)'}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Statut API Nager.Date</p>
            <p className="text-sm font-bold text-slate-900 mt-1 font-mono-tabular">
              {report.nagerStatus} ({report.nagerCount} entrées)
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Total fusionné ({report.year})</p>
            <p className="text-sm font-bold text-slate-900 mt-1 font-mono-tabular">
              {report.mergedCount} jours fériés
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">{error}</div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Événement (FR / AR)</th>
                  <th className="py-3 px-4">Catégorie</th>
                  <th className="py-3 px-4">Impact Salles</th>
                  <th className="py-3 px-4">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {report?.holidays.map((h) => (
                  <tr key={h.date}>
                    <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-slate-900">
                      {h.date}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{h.nameFr}</p>
                      <p className="text-xs text-slate-500">{h.nameAr}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono-tabular text-slate-700">{h.type}</td>
                    <td className="py-3 px-4 text-xs">
                      {h.closeRoomsByDefault ? (
                        <span className="text-red-700 font-medium">Fermeture par défaut</span>
                      ) : (
                        <span className="text-amber-700 font-medium">Tarif férié (+20 %)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono-tabular text-slate-600">
                      {h.source || 'LOCAL_JSON'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
