import { AlertCircle, Building2, Calendar, CheckCircle2, Clock, Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ApiClientError, api, type RoomAvailability, type RoomType } from '../api/client';
import { useAuth } from '../../context/AuthContext';
import { algeriaLocalToIsoUtc, isAlgerianWeekend, toAlgeriaParts } from '../domain/bookingRules';
import { translations, type Lang } from '../i18n/translations';

interface ExplorerViewProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onRequireAuth: () => void;
  onBookingCreated: () => void;
}

const TIME_OPTIONS = Array.from({ length: 15 }, (_, idx) => {
  const hour = 8 + idx;
  return `${String(hour).padStart(2, '0')}:00`;
});

export function ExplorerView({
  lang,
  onChangeLang,
  onRequireAuth,
  onBookingCreated,
}: ExplorerViewProps) {
  const { user, token, activeCount, maxQuota, refreshQuota } = useAuth();
  const t = translations[lang];

  const defaultDate = useMemo(() => {
    const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
    return toAlgeriaParts(tomorrow).dateStr;
  }, []);

  const [dateStr, setDateStr] = useState(defaultDate);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [minCapacity, setMinCapacity] = useState(1);
  const [roomTypeFilter, setRoomTypeFilter] = useState<'ALL' | RoomType>('ALL');

  const [rooms, setRooms] = useState<RoomAvailability[]>([]);
  const [holidayInfo, setHolidayInfo] = useState<{
    date: string;
    nameFr: string;
    nameAr: string;
    closeRoomsByDefault: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [bookingRoom, setBookingRoom] = useState<RoomAvailability | null>(null);
  const [purpose, setPurpose] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingModalError, setBookingModalError] = useState<string | null>(null);
  const [bookingFeedback, setBookingFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const startAtIso = useMemo(() => algeriaLocalToIsoUtc(dateStr, startTime), [dateStr, startTime]);
  const endAtIso = useMemo(() => algeriaLocalToIsoUtc(dateStr, endTime), [dateStr, endTime]);
  const isWeekendSelected = useMemo(() => isAlgerianWeekend(startAtIso), [startAtIso]);

  const fetchAvailability = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.searchAvailability(
        {
          startAt: startAtIso,
          endAt: endAtIso,
          minCapacity,
          roomType: roomTypeFilter,
        },
        token
      );
      setRooms(res.rooms);
      setHolidayInfo(res.holiday);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Erreur lors de la recherche de disponibilité.');
      }
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, [startAtIso, endAtIso, minCapacity, roomTypeFilter, token]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    fetchAvailability();
  }

  async function handleConfirmBooking(e: FormEvent) {
    e.preventDefault();
    if (!bookingRoom) return;
    if (!token) {
      setBookingRoom(null);
      onRequireAuth();
      return;
    }

    setBookingSubmitting(true);
    setBookingModalError(null);
    setBookingFeedback(null);
    try {
      await api.createReservation(
        {
          roomId: bookingRoom.id,
          startAt: startAtIso,
          endAt: endAtIso,
          purpose: purpose.trim() || undefined,
        },
        token
      );
      await refreshQuota();
      setBookingFeedback({
        type: 'success',
        message: `Réservation confirmée pour ${bookingRoom.name} (${startTime}–${endTime} UTC+1).`,
      });
      setBookingRoom(null);
      setPurpose('');
      await fetchAvailability();
      onBookingCreated();
    } catch (err) {
      setBookingModalError(
        err instanceof ApiClientError
          ? err.message
          : 'Erreur lors de la création de la réservation.'
      );
    } finally {
      setBookingSubmitting(false);
    }
  }

  const formatSlotTime = (iso: string) => {
    const p = toAlgeriaParts(iso);
    return `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-8">
      {/* Hero + Toolbar */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            {t.heroTitle}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
            {t.heroSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {user && (
            <div className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 font-mono-tabular">
              {t.quotaLabel}: <strong className="text-slate-900">{activeCount}</strong> / {maxQuota}
            </div>
          )}

          {/* Language Toggle FR / AR RTL */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Langue">
            <button
              type="button"
              onClick={() => onChangeLang('fr')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                lang === 'fr' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              FR
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('ar')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                lang === 'ar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              العربية
            </button>
          </div>
        </div>
      </section>

      {/* Search Filters Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label htmlFor="search-date" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.dateLabel}
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="search-date"
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="search-start" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.startTimeLabel}
            </label>
            <select
              id="search-start"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {TIME_OPTIONS.slice(0, -1).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="search-end" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.endTimeLabel}
            </label>
            <select
              id="search-end"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {TIME_OPTIONS.slice(1).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="search-cap" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.minCapacityLabel}
            </label>
            <input
              id="search-cap"
              type="number"
              min={1}
              max={100}
              value={minCapacity}
              onChange={(e) => setMinCapacity(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{t.searchBtn}</span>
          </button>
        </form>

        {/* Room Type Segmented Filter + Context Info */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                ['ALL', t.allTypes],
                ['OPEN_SPACE', t.openSpace],
                ['BOX_REVISION', t.studyBox],
                ['SALLE_REUNION', t.meetingRoom],
                ['LABO_TECH', t.techLab],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setRoomTypeFilter(val)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  roomTypeFilter === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span>Créneau semi-ouvert [{startTime}, {endTime})</span>
            {isWeekendSelected && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-amber-700">{t.weekendBadge}</span>
              </>
            )}
            {holidayInfo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-amber-700">
                  {lang === 'ar' ? holidayInfo.nameAr : holidayInfo.nameFr} (+20 %)
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Feedback Banner */}
      {bookingFeedback && (
        <div
          role="status"
          className={`p-4 rounded-xl border flex items-center justify-between gap-4 text-sm ${
            bookingFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {bookingFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-700" />
            )}
            <span>{bookingFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBookingFeedback(null)}
            aria-label="Fermer la notification"
            className="text-xs font-medium underline cursor-pointer"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800 flex items-center gap-2.5" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-label="Chargement des salles">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse">
              <div className="h-48 bg-slate-200" />
              <div className="p-5 space-y-3">
                <div className="h-5 bg-slate-200 rounded w-2/3" />
                <div className="h-4 bg-slate-100 rounded w-1/2" />
                <div className="h-10 bg-slate-100 rounded w-full mt-4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && rooms.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm text-slate-600">{t.noRoomsFound}</p>
        </div>
      )}

      {/* Room Cards Grid */}
      {!loading && rooms.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {rooms.map((room) => {
            const breakdown = room.priceBreakdown;
            const showFallback = !room.imageUrl || failedImages[room.id];

            return (
              <article
                key={room.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Room Image / Fallback */}
                  <div className="h-52 w-full bg-slate-100 relative overflow-hidden border-b border-slate-200">
                    {showFallback ? (
                      <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center text-slate-500 p-4">
                        <Building2 className="w-8 h-8 mb-2 text-slate-400" />
                        <span className="text-xs font-medium">{room.name}</span>
                      </div>
                    ) : (
                      <img
                        src={room.imageUrl!}
                        alt={room.name}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [room.id]: true }))}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="p-5 space-y-4">
                    {/* Header: Title + Status Label */}
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">{room.name}</h2>
                        {/* Zero-pill clean typographic metadata */}
                        <p className="mt-1 text-xs text-slate-600">
                          <span className="font-mono-tabular">{room.capacity} {t.seats}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{room.floorLabel}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono-tabular">
                            {room.hourlyRateDzd} {t.perHour}
                          </span>
                        </p>
                      </div>

                      <span
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 px-2.5 py-1 rounded border ${
                          room.isAvailable
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-red-50 text-red-800 border-red-200'
                        }`}
                      >
                        {room.isAvailable ? t.available : room.conflictReason || t.occupied}
                      </span>
                    </div>

                    {room.description && (
                      <p className="text-sm text-slate-600 leading-relaxed">{room.description}</p>
                    )}

                    {/* Equipments as unboxed typographic line */}
                    <p className="text-xs text-slate-500">
                      {room.equipments.join(' · ')}
                    </p>

                    {/* Day Booked Slots Timeline */}
                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-xs font-medium text-slate-700 mb-1.5 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{t.occupiedSlotsOn} {dateStr} :</span>
                      </p>
                      {room.bookedSlotsForDay.length === 0 ? (
                        <p className="text-xs text-slate-500">{t.freeAllDay}</p>
                      ) : (
                        <p className="text-xs font-mono-tabular text-slate-700">
                          {room.bookedSlotsForDay
                            .map((s) => `[${formatSlotTime(s.startAt)}, ${formatSlotTime(s.endAt)})`)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Pricing Footer + Primary Action */}
                <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">{t.totalForSlot}</p>
                    <p className="text-lg font-bold text-slate-900 font-mono-tabular">
                      {breakdown ? `${breakdown.finalPriceDzd} DZD` : `${room.hourlyRateDzd} DZD`}
                    </p>
                    {breakdown && breakdown.appliedRules.length > 0 && (
                      <p className="text-xs text-teal-700 mt-0.5">
                        {breakdown.appliedRules.join(' · ')}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!room.isAvailable}
                    onClick={() => {
                      if (!user) {
                        onRequireAuth();
                        return;
                      }
                      setBookingFeedback(null);
                      setBookingModalError(null);
                      setBookingRoom(room);
                    }}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      room.isAvailable
                        ? 'bg-teal-600 hover:bg-teal-700 text-white cursor-pointer'
                        : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {user ? t.bookSlot : t.loginToBook}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Booking Confirmation Modal */}
      {bookingRoom && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 id="booking-modal-title" className="text-lg font-bold text-slate-900">
                {t.confirmBookingTitle}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setBookingModalError(null);
                  setBookingRoom(null);
                }}
                aria-label="Fermer la confirmation"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Salle</span>
                  <span className="font-semibold text-slate-900">{bookingRoom.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Créneau (UTC+1)</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {dateStr} · [{startTime}, {endTime})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">{t.quotaLabel}</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {activeCount} / {maxQuota}
                  </span>
                </div>
                {bookingRoom.priceBreakdown && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Tarif de base</span>
                      <span className="font-mono-tabular text-slate-900">
                        {bookingRoom.priceBreakdown.baseAmountDzd} DZD
                      </span>
                    </div>
                    {bookingRoom.priceBreakdown.surchargeDzd > 0 && (
                      <div className="flex justify-between text-amber-700">
                        <span>Majoration Week-end / Férié (+20 %)</span>
                        <span className="font-mono-tabular">
                          +{bookingRoom.priceBreakdown.surchargeDzd} DZD
                        </span>
                      </div>
                    )}
                    {bookingRoom.priceBreakdown.discountDzd > 0 && (
                      <div className="flex justify-between text-teal-700">
                        <span>Réduction (-30 %)</span>
                        <span className="font-mono-tabular">
                          -{bookingRoom.priceBreakdown.discountDzd} DZD
                        </span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                      <span>{t.totalToPay}</span>
                      <span className="font-mono-tabular text-base">
                        {bookingRoom.priceBreakdown.finalPriceDzd} DZD
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div>
                <label htmlFor="booking-purpose" className="block text-xs font-medium text-slate-700 mb-1">
                  {t.purposeLabel}
                </label>
                <input
                  id="booking-purpose"
                  type="text"
                  maxLength={180}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder={t.purposePlaceholder}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              {bookingModalError && (
                <div
                  role="alert"
                  className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-700" />
                  <span>{bookingModalError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setBookingModalError(null);
                    setBookingRoom(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  {t.cancelBooking}
                </button>
                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {bookingSubmitting ? 'Validation...' : t.confirmBooking}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
