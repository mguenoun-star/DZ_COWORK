import { AlertCircle, CheckCircle2, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiClientError, api, type ReservationDto, type RoomDto, type RoomType } from '../api/client';
import { useAuth } from '../../context/AuthContext';
import { toAlgeriaParts } from '../domain/bookingRules';
import { translations, type Lang } from '../i18n/translations';

interface ManagerViewProps {
  lang: Lang;
}

const DEFAULT_ROOM_FORM = {
  name: '',
  roomType: 'OPEN_SPACE' as RoomType,
  capacity: 6,
  hourlyRateDzd: 700,
  equipmentsText: 'Wi-Fi Fibre, Prises 220V, Climatisation',
  floorLabel: '1er Étage',
  closedOnHolidays: false,
  isActive: true,
  description: '',
};

export function ManagerView({ lang }: ManagerViewProps) {
  const { user, token } = useAuth();
  const t = translations[lang];

  const [rooms, setRooms] = useState<RoomDto[]>([]);
  const [reservations, setReservations] = useState<ReservationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(DEFAULT_ROOM_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [roomsRes, resList] = await Promise.all([
        api.listRooms(token, true),
        api.allReservations(token),
      ]);
      setRooms(roomsRes.rooms);
      setReservations(resList.reservations);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Erreur de chargement gestionnaire.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!user || user.role !== 'GESTIONNAIRE' || !token) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <p className="text-sm text-red-700 font-medium">
          Accès réservé aux comptes Gestionnaire.
        </p>
      </div>
    );
  }

  function openCreateModal() {
    setEditingId(null);
    setForm(DEFAULT_ROOM_FORM);
    setModalOpen(true);
  }

  function openEditModal(room: RoomDto) {
    setEditingId(room.id);
    setForm({
      name: room.name,
      roomType: room.roomType,
      capacity: room.capacity,
      hourlyRateDzd: room.hourlyRateDzd,
      equipmentsText: room.equipments.join(', '),
      floorLabel: room.floorLabel,
      closedOnHolidays: room.closedOnHolidays,
      isActive: room.isActive,
      description: room.description || '',
    });
    setModalOpen(true);
  }

  async function handleSaveRoom(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError(null);
    setFeedback(null);

    const payload = {
      name: form.name.trim(),
      roomType: form.roomType,
      capacity: Number(form.capacity),
      hourlyRateDzd: Number(form.hourlyRateDzd),
      equipments: form.equipmentsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      floorLabel: form.floorLabel.trim() || 'RDC',
      closedOnHolidays: form.closedOnHolidays,
      isActive: form.isActive,
      imageUrl: null,
      description: form.description.trim() || null,
    };

    try {
      if (editingId) {
        await api.updateRoom(editingId, payload, token);
        setFeedback(`Salle "${payload.name}" mise à jour.`);
      } else {
        await api.createRoom(payload, token);
        setFeedback(`Salle "${payload.name}" créée avec succès.`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteRoom(room: RoomDto) {
    if (!token) return;
    setError(null);
    setFeedback(null);
    try {
      await api.deleteRoom(room.id, token);
      setFeedback(`Salle "${room.name}" supprimée.`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Suppression impossible.');
    }
  }

  async function handleManagerCancel(id: string) {
    if (!token) return;
    setError(null);
    try {
      await api.cancelReservation(id, token);
      setFeedback('Réservation annulée par le gestionnaire.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Action refusée.');
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.managerTitle}</h1>
          <p className="text-sm text-slate-600 mt-1">
            CRUD des salles et supervision globale des créneaux réservés.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.addRoom}</span>
        </button>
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

      {/* Rooms CRUD Table */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Salles configurées ({rooms.length})</h2>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-10 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Nom</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">Capacité</th>
                    <th className="py-3 px-4 text-right">Tarif/h</th>
                    <th className="py-3 px-4">Jours fériés</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {rooms.map((rm) => (
                    <tr key={rm.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{rm.name}</p>
                        <p className="text-xs text-slate-500">{rm.floorLabel} · {rm.equipments.join(', ')}</p>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono-tabular text-slate-700">{rm.roomType}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular">{rm.capacity}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular">{rm.hourlyRateDzd} DZD</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {rm.closedOnHolidays ? 'Fermée' : 'Ouverte (+20 %)'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(rm)}
                            aria-label={`Modifier ${rm.name}`}
                            className="p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRoom(rm)}
                            aria-label={`Supprimer ${rm.name}`}
                            className="p-1.5 text-red-600 hover:text-red-800 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* All Reservations Oversight */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          Registre des réservations ({reservations.length})
        </h2>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Étudiant / Freelance</th>
                  <th className="py-3 px-4">Salle</th>
                  <th className="py-3 px-4">Créneau (UTC+1)</th>
                  <th className="py-3 px-4 text-right">Montant</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {reservations.map((r) => {
                  const s = toAlgeriaParts(r.startAt);
                  const e = toAlgeriaParts(r.endAt);
                  const slot = `${s.dateStr} [${String(s.hour).padStart(2, '0')}:${String(s.minute).padStart(2, '0')}, ${String(e.hour).padStart(2, '0')}:${String(e.minute).padStart(2, '0')})`;
                  return (
                    <tr key={r.id}>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{r.userName || r.userId}</p>
                        <p className="text-xs text-slate-500">{r.userEmail}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-800">{r.roomName || r.roomId}</td>
                      <td className="py-3 px-4 font-mono-tabular text-xs text-slate-700">{slot}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular">{r.finalPriceDzd} DZD</td>
                      <td className="py-3 px-4 text-xs font-semibold">{r.status}</td>
                      <td className="py-3 px-4 text-right">
                        {r.status !== 'ANNULEE' && r.status !== 'TERMINEE' ? (
                          <button
                            type="button"
                            onClick={() => handleManagerCancel(r.id)}
                            className="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded cursor-pointer"
                          >
                            Annuler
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
      </section>

      {/* Create / Edit Room Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 id="room-modal-title" className="text-lg font-bold text-slate-900">
                {editingId ? 'Modifier la salle' : 'Créer une nouvelle salle'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fermer le formulaire de salle"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRoom} className="space-y-4">
              <div>
                <label htmlFor="room-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Nom de la salle
                </label>
                <input
                  id="room-name"
                  type="text"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex. : Salle Atlas 2"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="room-type" className="block text-xs font-medium text-slate-700 mb-1">
                    Type
                  </label>
                  <select
                    id="room-type"
                    value={form.roomType}
                    onChange={(e) => setForm({ ...form, roomType: e.target.value as RoomType })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="OPEN_SPACE">Open Space</option>
                    <option value="BOX_REVISION">Box Révision</option>
                    <option value="SALLE_REUNION">Salle Réunion</option>
                    <option value="LABO_TECH">Labo Tech</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="room-floor" className="block text-xs font-medium text-slate-700 mb-1">
                    Étage / Zone
                  </label>
                  <input
                    id="room-floor"
                    type="text"
                    value={form.floorLabel}
                    onChange={(e) => setForm({ ...form, floorLabel: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="room-cap" className="block text-xs font-medium text-slate-700 mb-1">
                    Capacité (places)
                  </label>
                  <input
                    id="room-cap"
                    type="number"
                    min={1}
                    max={200}
                    required
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="room-rate" className="block text-xs font-medium text-slate-700 mb-1">
                    Tarif horaire (DZD)
                  </label>
                  <input
                    id="room-rate"
                    type="number"
                    min={50}
                    step={50}
                    required
                    value={form.hourlyRateDzd}
                    onChange={(e) => setForm({ ...form, hourlyRateDzd: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="room-equip" className="block text-xs font-medium text-slate-700 mb-1">
                  Équipements (séparés par des virgules)
                </label>
                <input
                  id="room-equip"
                  type="text"
                  value={form.equipmentsText}
                  onChange={(e) => setForm({ ...form, equipmentsText: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="room-desc" className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  id="room-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.closedOnHolidays}
                    onChange={(e) => setForm({ ...form, closedOnHolidays: e.target.checked })}
                    className="rounded border-slate-300 text-teal-600"
                  />
                  <span>Fermée les jours fériés</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="rounded border-slate-300 text-teal-600"
                  />
                  <span>Salle active</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
