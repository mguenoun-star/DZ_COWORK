import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, api, type ReservationDto } from '../api/client';
import { useAuth } from '../../context/AuthContext';
import { toAlgeriaParts } from '../domain/bookingRules';
import { translations, type Lang } from '../i18n/translations';

interface MyReservationsViewProps {
  lang: Lang;
  onRequireAuth: () => void;
  onGoExplore: () => void;
}

export function MyReservationsView({ lang, onRequireAuth, onGoExplore }: MyReservationsViewProps) {
  const { user, token, activeCount, maxQuota, refreshQuota } = useAuth();
  const t = translations[lang];

  const [reservations, setReservations] = useState<ReservationDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CONFIRMEE' | 'ANNULEE'>('ALL');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadMine = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.myReservations(token);
      setReservations(res.reservations);
      await refreshQuota();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }, [token, refreshQuota]);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  async function handleCancel(id: string) {
    if (!token) return;
    setCancellingId(id);
    setError(null);
    setFeedback(null);
    try {
      await api.cancelReservation(id, token);
      setFeedback('Réservation annulée. Votre créneau et votre quota ont été libérés.');
      await loadMine();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Annulation impossible.');
    } finally {
      setCancellingId(null);
    }
  }

  if (!user || !token) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900">{t.navMyBookings}</h1>
        <p className="text-sm text-slate-600">
          Connectez-vous pour consulter vos réservations et gérer votre quota actif.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg cursor-pointer"
        >
          {t.signIn}
        </button>
      </div>
    );
  }

  const formatSlot = (startAt: string, endAt: string) => {
    const s = toAlgeriaParts(startAt);
    const e = toAlgeriaParts(endAt);
    const sTime = `${String(s.hour).padStart(2, '0')}:${String(s.minute).padStart(2, '0')}`;
    const eTime = `${String(e.hour).padStart(2, '0')}:${String(e.minute).padStart(2, '0')}`;
    return `${s.dateStr} · [${sTime}, ${eTime}) UTC+1`;
  };

  const filtered = reservations.filter((r) => statusFilter === 'ALL' || r.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.navMyBookings}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Compte : {user.fullName} ({user.email})
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono-tabular">
            {t.quotaLabel} : <strong>{activeCount}</strong> / {maxQuota}
          </div>
          <button
            type="button"
            onClick={loadMine}
            aria-label="Actualiser mes réservations"
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            ['ALL', 'Toutes'],
            ['CONFIRMEE', 'Confirmées'],
            ['ANNULEE', 'Annulées'],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setStatusFilter(val)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              statusFilter === val ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-900 flex items-center gap-2" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <p className="text-sm text-slate-600">{t.noBookings}</p>
          <button
            type="button"
            onClick={onGoExplore}
            className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg cursor-pointer"
          >
            {t.exploreRoomsCta}
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Salle</th>
                  <th className="py-3 px-4">Créneau (Algérie)</th>
                  <th className="py-3 px-4">Tarif</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((res) => {
                  const canCancel =
                    (res.status === 'CONFIRMEE' || res.status === 'EN_ATTENTE') &&
                    new Date(res.startAt).getTime() > Date.now();

                  return (
                    <tr key={res.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{res.roomName || res.roomId}</p>
                        {res.purpose && <p className="text-xs text-slate-500 mt-0.5">{res.purpose}</p>}
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-700">
                        {formatSlot(res.startAt, res.endAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono-tabular font-semibold text-slate-900">
                          {res.finalPriceDzd} DZD
                        </span>
                        {res.pricingNotes.length > 0 && (
                          <span className="block text-xs text-teal-700 mt-0.5">
                            {res.pricingNotes.join(' · ')}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded border ${
                            res.status === 'CONFIRMEE'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : res.status === 'ANNULEE'
                                ? 'bg-slate-100 text-slate-600 border-slate-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {res.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {canCancel ? (
                          <button
                            type="button"
                            disabled={cancellingId === res.id}
                            onClick={() => handleCancel(res.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer"
                          >
                            {cancellingId === res.id ? 'Annulation...' : t.cancelBooking}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
