export type UserRole = 'USER' | 'ADMIN';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  venueLink: string | null;
  category: string;
  eventDate: string;
  ticketPrice: number;
  seatsAvailable: number;
  isDeleted?: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingItem {
  id: string;
  bookingCode: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  event: EventItem;
}

export interface EventWiseBookingMetric {
  eventId: string;
  eventCode: string;
  name: string;
  venue: string;
  venueLink: string | null;
  category: string;
  eventDate: string;
  ticketPrice: number;
  seatsAvailable: number;
  isDeleted: boolean;
  deletedAt: string | null;
  isCompleted: boolean;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  ticketsBooked: number;
  revenue: number;
}

export interface AdminBookingMetrics {
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalTicketsBooked: number;
  totalRevenue: number;
  totalEvents: number;
  upcomingEvents: number;
  completedEvents: number;
  cancelledEvents: number;
  eventWiseBookings: EventWiseBookingMetric[];
}

export interface AdminBookingDetail {
  id: string;
  bookingCode: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface AdminEventBookingSummary {
  isDeleted: boolean;
  isCompleted: boolean;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  ticketsBooked: number;
  revenue: number;
}

export interface AdminEventBookingsResponse {
  event: EventItem;
  summary: AdminEventBookingSummary;
  bookings: AdminBookingDetail[];
}

export type EventSortBy =
  | 'recently_added'
  | 'date_asc'
  | 'date_desc'
  | 'price_asc'
  | 'price_desc'
  | 'name_asc';

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  sortBy?: EventSortBy;
}

export interface CreateEventPayload {
  eventCode?: string;
  name: string;
  venue: string;
  venueLink?: string | null;
  category: string;
  eventDate: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export interface ApiErrorDetail {
  path: string;
  message: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}
