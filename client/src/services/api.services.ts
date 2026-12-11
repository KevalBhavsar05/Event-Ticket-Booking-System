import { apiRequest } from '@/lib/api';
import {
  AdminBookingMetrics,
  AdminEventBookingsResponse,
  AuthResponse,
  BookingItem,
  CreateEventPayload,
  EventItem,
  EventSearchParams,
  UpdateEventPayload,
  User,
} from '@/types/api';

export const authService = {
  register(payload: { name: string; email: string; password: string }) {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: payload,
    });
  },

  login(payload: { email: string; password: string }) {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: payload,
    });
  },

  me() {
    return apiRequest<{ user: User }>('/auth/me');
  },

  forgotPassword(payload: { email: string }) {
    return apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: payload,
    });
  },

  resetPassword(payload: { email: string; otp: string; newPassword: string }) {
    return apiRequest<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: payload,
    });
  },
};

export const eventsService = {
  listUpcoming() {
    return apiRequest<{ events: EventItem[] }>('/events');
  },

  search(params: EventSearchParams) {
    return apiRequest<{ events: EventItem[] }>('/events/search', {
      query: { ...params },
    });
  },

  create(payload: CreateEventPayload) {
    return apiRequest<{ event: EventItem }>('/events', {
      method: 'POST',
      body: payload,
    });
  },

  update(id: string, payload: UpdateEventPayload) {
    return apiRequest<{ event: EventItem }>(`/events/${id}`, {
      method: 'PUT',
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<{ message: string; event?: EventItem }>(`/events/${id}`, {
      method: 'DELETE',
    });
  },

  addSeats(id: string, seats: number) {
    return apiRequest<{ event: EventItem }>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: { seats },
    });
  },
};

export const bookingsService = {
  book(eventId: string, tickets: number) {
    return apiRequest<{ booking: BookingItem }>(`/events/${eventId}/book`, {
      method: 'POST',
      body: { tickets },
    });
  },

  listMine() {
    return apiRequest<{ bookings: BookingItem[] }>('/bookings/me');
  },

  cancel(bookingId: string) {
    return apiRequest<{ booking: BookingItem }>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    });
  },

  getAdminMetrics() {
    return apiRequest<{ metrics: AdminBookingMetrics }>('/bookings/metrics');
  },

  listByEvent(eventId: string) {
    return apiRequest<AdminEventBookingsResponse>(`/events/${eventId}/bookings`);
  },
};
