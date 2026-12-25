import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, type Room, ApiError, getRoomTypeLabel, formatDZD, formatDateTimeForAPI } from '../api/client';

interface ExplorerViewProps {
  onAuthRequired: () => void;
}

export default function ExplorerView({ onAuthRequired }: ExplorerViewProps) {
  const { token, user, refreshQuota } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [pricePreview, setPricePreview] = useState<any>(null);

  useEffect(() => {
    loadRooms();
  }, []);

  const loadRooms = async () => {
    try {
      setLoading(true);
      const data = await api.listRooms(0, 100, true);
      setRooms(data);
      setError('');
    } catch (err) {
      setError('Erreur lors du chargement des salles');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGetPrice = async () => {
    if (!selectedRoom || !startDate || !startTime || !endDate || !endTime) return;
    if (!token) {
      onAuthRequired();
      return;
    }

    const startDateTime = formatDateTimeForAPI(new Date(`${startDate}T${startTime}`));
    const endDateTime = formatDateTimeForAPI(new Date(`${endDate}T${endTime}`));

    try {
      const preview = await api.getPricePreview(selectedRoom.id, startDateTime, endDateTime, token);
      setPricePreview(preview);
    } catch (err) {
      if (err instanceof ApiError) {
        alert(err.detail || err.message);
      }
    }
  };

  const handleBooking = async () => {
    if (!selectedRoom || !startDate || !startTime || !endDate || !endTime) {
      alert('Veuillez remplir tous les champs');
      return;
    }

    if (!token) {
      onAuthRequired();
      return;
    }

    const startDateTime = formatDateTimeForAPI(new Date(`${startDate}T${startTime}`));
    const endDateTime = formatDateTimeForAPI(new Date(`${endDate}T${endTime}`));

    setBookingLoading(true);
    try {
      await api.createReservation(selectedRoom.id, startDateTime, endDateTime, token);
      setBookingSuccess(true);
      await refreshQuota();
      setTimeout(() => {
        setBookingSuccess(false);
        setSelectedRoom(null);
        setPricePreview(null);
      }, 2000);
    } catch (err) {
      if (err instanceof ApiError) {
        alert(err.detail || err.message);
      } else {
        alert('Erreur lors de la réservation');
      }
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="mt-4 text-gray-600">Chargement des salles...</p>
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Explorer les salles</h1>
        <p className="text-gray-600">
          Découvrez nos espaces de coworking et réservez votre créneau
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rooms.map((room) => (
          <div
            key={room.id}
            className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => setSelectedRoom(room)}
          >
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-lg font-semibold text-gray-900">{room.name}</h3>
              <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                {getRoomTypeLabel(room.room_type)}
              </span>
            </div>
            
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex items-center">
                <span className="mr-2">👥</span>
                <span>Capacité: {room.capacity} personnes</span>
              </div>
              <div className="flex items-center">
                <span className="mr-2">💰</span>
                <span>{formatDZD(room.hourly_rate)}/heure</span>
              </div>
              {room.description && (
                <p className="text-gray-500 mt-2 text-xs">{room.description}</p>
              )}
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedRoom(room);
              }}
              className="mt-4 w-full px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              Réserver
            </button>
          </div>
        ))}
      </div>

      {/* Booking Modal */}
      {selectedRoom && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">{selectedRoom.name}</h2>
                <p className="text-sm text-gray-600">{getRoomTypeLabel(selectedRoom.room_type)}</p>
              </div>
              <button
                onClick={() => {
                  setSelectedRoom(null);
                  setPricePreview(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date de début</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Heure de début</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min={startDate || new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Heure de fin</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {pricePreview && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Détails du prix</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Prix de base:</span>
                      <span>{formatDZD(pricePreview.base_price)}</span>
                    </div>
                    {pricePreview.applied_discounts.map((discount: string, i: number) => (
                      <div key={i} className="flex justify-between text-green-700">
                        <span>✓ {discount}</span>
                        <span>-{formatDZD(pricePreview.off_peak_discount + pricePreview.university_email_discount)}</span>
                      </div>
                    ))}
                    {pricePreview.applied_surcharges.map((surcharge: string, i: number) => (
                      <div key={i} className="flex justify-between text-orange-700">
                        <span>⚠ {surcharge}</span>
                        <span>+{formatDZD(pricePreview.weekend_surcharge + pricePreview.holiday_surcharge)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between font-bold text-lg border-t pt-2">
                      <span>Prix final:</span>
                      <span className="text-blue-600">{formatDZD(pricePreview.final_price)}</span>
                    </div>
                    <div className="text-xs text-gray-500">
                      Durée: {pricePreview.duration_hours.toFixed(1)} heures
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleGetPrice}
                  disabled={!startDate || !startTime || !endDate || !endTime}
                  className="flex-1 px-4 py-2 bg-gray-600 text-white font-medium rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Calculer le prix
                </button>
                <button
                  onClick={handleBooking}
                  disabled={bookingLoading || !pricePreview}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {bookingLoading ? 'Réservation...' : bookingSuccess ? '✓ Réservé!' : 'Confirmer la réservation'}
                </button>
              </div>

              {!user && (
                <p className="text-sm text-gray-600 text-center">
                  💡 Connectez-vous pour réserver
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
