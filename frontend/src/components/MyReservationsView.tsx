import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, type Reservation, type Room, getStatusLabel, getStatusColor, formatDZD, getRoomTypeLabel } from '../api/client';

export default function MyReservationsView() {
  const { token, refreshQuota } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [rooms, setRooms] = useState<Record<number, Room>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadReservations();
  }, [token]);

  const loadReservations = async () => {
    if (!token) return;

    try {
      setLoading(true);
      const data = await api.getMyReservations(true, token);
      setReservations(data);

      // Load room details
      const roomsData = await api.listRooms();
      const roomsMap: Record<number, Room> = {};
      roomsData.forEach(room => {
        roomsMap[room.id] = room;
      });
      setRooms(roomsMap);
      
      setError('');
    } catch (err) {
      setError('Erreur lors du chargement des réservations');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (reservationId: number) => {
    if (!token) return;
    if (!confirm('Voulez-vous vraiment annuler cette réservation ?')) return;

    try {
      await api.cancelReservation(reservationId, token);
      await loadReservations();
      await refreshQuota();
    } catch (err) {
      alert('Erreur lors de l\'annulation');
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

  if (reservations.length === 0) {
    return (
      <div className="text-center py-12">
        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <h3 className="mt-4 text-lg font-medium text-gray-900">Aucune réservation</h3>
        <p className="mt-2 text-gray-500">Explorez nos salles pour faire votre première réservation</p>
      </div>
    );
  }

  const activeReservations = reservations.filter(r => r.status === 'PENDING' || r.status === 'CONFIRMED');
  const pastReservations = reservations.filter(r => r.status === 'CANCELLED' || r.status === 'COMPLETED');

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Mes réservations</h1>
        <p className="text-gray-600">
          Gérez vos réservations actives et consultez l'historique
        </p>
      </div>

      {/* Active Reservations */}
      {activeReservations.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Réservations actives ({activeReservations.length})
          </h2>
          <div className="space-y-4">
            {activeReservations.map((reservation) => {
              const room = rooms[reservation.room_id];
              const startDate = new Date(reservation.start_time);
              const endDate = new Date(reservation.end_time);

              return (
                <div key={reservation.id} className="bg-white border border-gray-200 rounded-lg p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {room?.name || `Salle #${reservation.room_id}`}
                        </h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded bg-${getStatusColor(reservation.status)}-100 text-${getStatusColor(reservation.status)}-800`}>
                          {getStatusLabel(reservation.status)}
                        </span>
                      </div>
                      
                      {room && (
                        <p className="text-sm text-gray-600 mb-3">
                          {getRoomTypeLabel(room.room_type)} - Capacité: {room.capacity} personnes
                        </p>
                      )}

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Début:</span>
                          <p className="font-medium">{startDate.toLocaleString('fr-FR')}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Fin:</span>
                          <p className="font-medium">{endDate.toLocaleString('fr-FR')}</p>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t">
                        <p className="text-lg font-bold text-blue-600">
                          {formatDZD(reservation.total_price)}
                        </p>
                      </div>
                    </div>

                    {(reservation.status === 'PENDING' || reservation.status === 'CONFIRMED') && (
                      <button
                        onClick={() => handleCancel(reservation.id)}
                        className="ml-4 px-4 py-2 bg-red-50 text-red-700 text-sm font-medium rounded-lg hover:bg-red-100 transition-colors"
                      >
                        Annuler
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Past Reservations */}
      {pastReservations.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Historique ({pastReservations.length})
          </h2>
          <div className="space-y-4">
            {pastReservations.map((reservation) => {
              const room = rooms[reservation.room_id];
              const startDate = new Date(reservation.start_time);
              const endDate = new Date(reservation.end_time);

              return (
                <div key={reservation.id} className="bg-gray-50 border border-gray-200 rounded-lg p-6 opacity-75">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-700">
                          {room?.name || `Salle #${reservation.room_id}`}
                        </h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded bg-${getStatusColor(reservation.status)}-100 text-${getStatusColor(reservation.status)}-800`}>
                          {getStatusLabel(reservation.status)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Début:</span>
                          <p className="font-medium text-gray-700">{startDate.toLocaleString('fr-FR')}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Fin:</span>
                          <p className="font-medium text-gray-700">{endDate.toLocaleString('fr-FR')}</p>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-gray-300">
                        <p className="text-lg font-bold text-gray-600">
                          {formatDZD(reservation.total_price)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
