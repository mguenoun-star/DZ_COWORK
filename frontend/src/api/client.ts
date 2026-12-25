/**
 * API Client for DZ-Cowork Backend
 * Matches FastAPI backend endpoints
 */

// ===== Types =====

export type UserRole = 'ETUDIANT' | 'GESTIONNAIRE';

export type RoomType = 
  | 'SALLE_REUNION' 
  | 'BUREAU_PRIVE' 
  | 'ESPACE_COWORKING' 
  | 'SALLE_FORMATION';

export type ReservationStatus = 
  | 'PENDING' 
  | 'CONFIRMED' 
  | 'CANCELLED' 
  | 'COMPLETED';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface Room {
  id: number;
  name: string;
  room_type: RoomType;
  capacity: number;
  hourly_rate: number;
  description: string | null;
  is_available: boolean;
  created_at: string;
}

export interface Reservation {
  id: number;
  user_id: number;
  room_id: number;
  start_time: string;
  end_time: string;
  total_price: number;
  status: ReservationStatus;
  created_at: string;
}

export interface PriceBreakdown {
  base_price: number;
  off_peak_discount: number;
  university_email_discount: number;
  weekend_surcharge: number;
  holiday_surcharge: number;
  final_price: number;
  duration_hours: number;
  hourly_rate: number;
  applied_discounts: string[];
  applied_surcharges: string[];
}

export interface PublicHoliday {
  id: number;
  date: string;
  name: string;
  is_national: boolean;
}

// ===== Auth Responses =====

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

// ===== API Error =====

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public detail?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ===== API Client =====

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

class APIClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    token?: string | null
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Add custom headers
    if (options.headers) {
      const customHeaders = new Headers(options.headers);
      customHeaders.forEach((value, key) => {
        headers[key] = value;
      });
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        ...options,
        headers,
      });

      let data: any = null;
      const contentType = response.headers.get('content-type');
      
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      }

      if (!response.ok) {
        throw new ApiError(
          data?.detail || `HTTP ${response.status}`,
          response.status,
          data?.detail
        );
      }

      return data as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError(
        error instanceof Error ? error.message : 'Network error',
        0
      );
    }
  }

  // ===== Auth Endpoints =====

  async register(
    email: string,
    full_name: string,
    password: string,
    role: UserRole = 'ETUDIANT'
  ): Promise<TokenResponse> {
    return this.request<TokenResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, full_name, password, role }),
    });
  }

  async login(email: string, password: string): Promise<TokenResponse> {
    return this.request<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  // ===== Room Endpoints =====

  async listRooms(
    skip: number = 0,
    limit: number = 100,
    available_only: boolean = false
  ): Promise<Room[]> {
    const params = new URLSearchParams({
      skip: skip.toString(),
      limit: limit.toString(),
      available_only: available_only.toString(),
    });
    return this.request<Room[]>(`/rooms?${params}`);
  }

  async getRoom(roomId: number): Promise<Room> {
    return this.request<Room>(`/rooms/${roomId}`);
  }

  async createRoom(roomData: {
    name: string;
    room_type: RoomType;
    capacity: number;
    hourly_rate: number;
    description?: string;
  }, token: string): Promise<Room> {
    return this.request<Room>('/rooms', {
      method: 'POST',
      body: JSON.stringify(roomData),
    }, token);
  }

  async updateRoom(
    roomId: number,
    roomData: Partial<Room>,
    token: string
  ): Promise<Room> {
    return this.request<Room>(`/rooms/${roomId}`, {
      method: 'PATCH',
      body: JSON.stringify(roomData),
    }, token);
  }

  async deleteRoom(roomId: number, token: string): Promise<void> {
    return this.request<void>(`/rooms/${roomId}`, {
      method: 'DELETE',
    }, token);
  }

  // ===== Reservation Endpoints =====

  async createReservation(
    roomId: number,
    start_time: string,
    end_time: string,
    token: string
  ): Promise<{ reservation: Reservation; price_breakdown: PriceBreakdown }> {
    return this.request<{ reservation: Reservation; price_breakdown: PriceBreakdown }>(
      '/reservations',
      {
        method: 'POST',
        body: JSON.stringify({ room_id: roomId, start_time, end_time }),
      },
      token
    );
  }

  async getMyReservations(
    include_past: boolean = false,
    token: string
  ): Promise<Reservation[]> {
    const params = new URLSearchParams({
      include_past: include_past.toString(),
    });
    return this.request<Reservation[]>(`/reservations/my-reservations?${params}`, {}, token);
  }

  async getReservation(reservationId: number, token: string): Promise<Reservation> {
    return this.request<Reservation>(`/reservations/${reservationId}`, {}, token);
  }

  async updateReservationStatus(
    reservationId: number,
    status: ReservationStatus,
    token: string
  ): Promise<Reservation> {
    return this.request<Reservation>(
      `/reservations/${reservationId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      token
    );
  }

  async cancelReservation(reservationId: number, token: string): Promise<void> {
    return this.request<void>(`/reservations/${reservationId}`, {
      method: 'DELETE',
    }, token);
  }

  async checkAvailability(
    roomId: number,
    start_time: string,
    end_time: string
  ): Promise<{ available: boolean; message: string }> {
    return this.request<{ available: boolean; message: string }>(
      '/reservations/check-availability',
      {
        method: 'POST',
        body: JSON.stringify({ room_id: roomId, start_time, end_time }),
      }
    );
  }

  async getPricePreview(
    roomId: number,
    start_time: string,
    end_time: string,
    token: string
  ): Promise<PriceBreakdown> {
    return this.request<PriceBreakdown>(
      '/reservations/price-preview',
      {
        method: 'POST',
        body: JSON.stringify({ room_id: roomId, start_time, end_time }),
      },
      token
    );
  }

  async getRoomReservations(
    roomId: number,
    start_date?: string,
    end_date?: string,
    token?: string
  ): Promise<Reservation[]> {
    const params = new URLSearchParams();
    if (start_date) params.set('start_date', start_date);
    if (end_date) params.set('end_date', end_date);
    return this.request<Reservation[]>(
      `/reservations/room/${roomId}?${params}`,
      {},
      token
    );
  }

  // ===== Holiday Endpoints =====

  async listHolidays(year: number = 2026): Promise<{
    holidays: PublicHoliday[];
    year: number;
    country_code: string;
  }> {
    return this.request<{
      holidays: PublicHoliday[];
      year: number;
      country_code: string;
    }>(`/holidays?year=${year}`);
  }

  async syncHolidays(year: number, token: string): Promise<{
    total_holidays: number;
    new_holidays: number;
    updated_holidays: number;
    success: boolean;
    message: string;
  }> {
    return this.request<{
      total_holidays: number;
      new_holidays: number;
      updated_holidays: number;
      success: boolean;
      message: string;
    }>(`/holidays/sync?year=${year}`, {
      method: 'POST',
    }, token);
  }
}

// Export singleton instance
export const api = new APIClient(API_BASE_URL);

// Helper to format dates for API
export function formatDateTimeForAPI(date: Date): string {
  return date.toISOString();
}

// Helper to parse API dates
export function parseDateFromAPI(dateString: string): Date {
  return new Date(dateString);
}

// Helper to format DZD currency
export function formatDZD(amount: number): string {
  return new Intl.NumberFormat('fr-DZ', {
    style: 'currency',
    currency: 'DZD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Helper to get room type label
export function getRoomTypeLabel(roomType: RoomType): string {
  const labels: Record<RoomType, string> = {
    SALLE_REUNION: 'Salle de Réunion',
    BUREAU_PRIVE: 'Bureau Privé',
    ESPACE_COWORKING: 'Espace Coworking',
    SALLE_FORMATION: 'Salle de Formation',
  };
  return labels[roomType] || roomType;
}

// Helper to get status label
export function getStatusLabel(status: ReservationStatus): string {
  const labels: Record<ReservationStatus, string> = {
    PENDING: 'En attente',
    CONFIRMED: 'Confirmée',
    CANCELLED: 'Annulée',
    COMPLETED: 'Terminée',
  };
  return labels[status] || status;
}

// Helper to get status color
export function getStatusColor(status: ReservationStatus): string {
  const colors: Record<ReservationStatus, string> = {
    PENDING: 'yellow',
    CONFIRMED: 'green',
    CANCELLED: 'red',
    COMPLETED: 'gray',
  };
  return colors[status] || 'gray';
}
