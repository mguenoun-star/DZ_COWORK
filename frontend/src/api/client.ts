import type { HolidayEntry, PriceBreakdown, ReservationStatus, UserRole } from '../domain/bookingRules';

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export type RoomType = 'OPEN_SPACE' | 'BOX_REVISION' | 'SALLE_REUNION' | 'LABO_TECH';

export interface RoomDto {
  id: string;
  name: string;
  roomType: RoomType;
  capacity: number;
  hourlyRateDzd: number;
  equipments: string[];
  floorLabel: string;
  closedOnHolidays: boolean;
  isActive: boolean;
  imageUrl: string | null;
  description: string | null;
}

export interface RoomAvailability extends RoomDto {
  isAvailable: boolean;
  conflictReason: string | null;
  priceBreakdown: PriceBreakdown | null;
  bookedSlotsForDay: Array<{ startAt: string; endAt: string; status: string }>;
}

export interface ReservationDto {
  id: string;
  userId: string;
  roomId: string;
  startAt: string;
  endAt: string;
  status: ReservationStatus;
  basePriceDzd: number;
  discountRate: number;
  finalPriceDzd: number;
  pricingNotes: string[];
  purpose: string | null;
  createdAt: string;
  roomName?: string;
  roomType?: RoomType;
  userName?: string;
  userEmail?: string;
}

export interface HolidaySyncReport {
  year: number;
  source: 'NAGER_AND_LOCAL' | 'LOCAL_FALLBACK';
  nagerStatus: 'OK' | 'TIMEOUT_OR_ERROR' | 'DISABLED';
  nagerCount: number;
  localCount: number;
  mergedCount: number;
  syncedAt: string;
  holidays: HolidayEntry[];
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);
  if (!reqHeaders.has('Content-Type') && rest.body) {
    reqHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    reqHeaders.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: reqHeaders,
  });

  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }

  if (!res.ok) {
    const errObj = (data as { error?: { message?: string; code?: string } })?.error;
    throw new ApiClientError(
      errObj?.message || `Erreur HTTP ${res.status}`,
      res.status,
      errObj?.code || 'HTTP_ERROR'
    );
  }

  return data as T;
}

export const api = {
  health: () =>
    request<{ status: string; database: { ok: boolean; mode: string; latencyMs: number } }>('/health'),

  login: (email: string, password: string) =>
    request<{ token: string; user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (fullName: string, email: string, password: string) =>
    request<{ token: string; user: PublicUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    }),

  searchAvailability: (
    params: {
      startAt: string;
      endAt: string;
      minCapacity?: number;
      roomType?: string;
    },
    token?: string | null
  ) => {
    const qs = new URLSearchParams({
      startAt: params.startAt,
      endAt: params.endAt,
    });
    if (params.minCapacity && params.minCapacity > 1) {
      qs.set('minCapacity', String(params.minCapacity));
    }
    if (params.roomType && params.roomType !== 'ALL') {
      qs.set('roomType', params.roomType);
    }
    return request<{
      startAt: string;
      endAt: string;
      holiday: { date: string; nameFr: string; nameAr: string; closeRoomsByDefault: boolean } | null;
      rooms: RoomAvailability[];
    }>(`/api/rooms/availability?${qs.toString()}`, { token });
  },

  listRooms: (token?: string | null, includeInactive = false) =>
    request<{ rooms: RoomDto[] }>(`/api/rooms${includeInactive ? '?includeInactive=true' : ''}`, {
      token,
    }),

  createRoom: (payload: Omit<RoomDto, 'id'>, token: string) =>
    request<{ room: RoomDto }>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(payload),
      token,
    }),

  updateRoom: (id: string, payload: Partial<RoomDto>, token: string) =>
    request<{ room: RoomDto }>(`/api/rooms/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
      token,
    }),

  deleteRoom: (id: string, token: string) =>
    request<{ deleted: boolean }>(`/api/rooms/${id}`, {
      method: 'DELETE',
      token,
    }),

  createReservation: (
    payload: { roomId: string; startAt: string; endAt: string; purpose?: string },
    token: string
  ) =>
    request<{ reservation: ReservationDto }>('/api/reservations', {
      method: 'POST',
      body: JSON.stringify(payload),
      token,
    }),

  myReservations: (token: string) =>
    request<{ activeCount: number; maxQuota: number; reservations: ReservationDto[] }>(
      '/api/reservations/mine',
      { token }
    ),

  allReservations: (token: string) =>
    request<{ reservations: ReservationDto[] }>('/api/reservations', { token }),

  cancelReservation: (id: string, token: string) =>
    request<{ reservation: ReservationDto }>(`/api/reservations/${id}/cancel`, {
      method: 'PATCH',
      token,
    }),

  transitionReservationStatus: (id: string, status: ReservationStatus, token: string) =>
    request<{ reservation: ReservationDto }>(`/api/reservations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
      token,
    }),

  getHolidays: (year: number, refresh = false) =>
    request<HolidaySyncReport>(`/api/holidays?year=${year}${refresh ? '&refresh=1' : ''}`),
};
