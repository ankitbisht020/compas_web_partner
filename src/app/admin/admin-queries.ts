'use client';

import { queryOptions } from '@tanstack/react-query';

import type {
  AdminCancellation,
  AdminOrganiser,
  AdminOrganiserRow,
  AdminSummary,
  AdminTrip,
  AdminTripRow,
  CancellationStatus,
  Ticket,
  TicketRow,
  TicketStatus,
} from '@/lib/admin-types';
import { api } from '@/lib/api';
import type { ApplicationStatus } from '@/lib/types';

const qs = (status?: string) => (status ? `?status=${status}` : '');

export const summaryQuery = queryOptions({
  queryKey: ['admin', 'summary'],
  queryFn: () => api<AdminSummary>('/admin/summary'),
  refetchInterval: 60_000,
});

export const organisersQuery = (status?: ApplicationStatus) =>
  queryOptions({
    queryKey: ['admin', 'organisers', status ?? 'all'],
    queryFn: async () => (await api<{ organisers: AdminOrganiserRow[] }>(`/admin/organisers${qs(status)}`)).organisers,
  });

export const organiserQuery = (id: string) =>
  queryOptions({
    queryKey: ['admin', 'organiser', id],
    queryFn: async () => (await api<{ organiser: AdminOrganiser }>(`/admin/organisers/${encodeURIComponent(id)}`)).organiser,
  });

export type AdminTripStatus = 'in_review' | 'published' | 'draft';

export const tripsQuery = (status: AdminTripStatus) =>
  queryOptions({
    queryKey: ['admin', 'trips', status],
    queryFn: async () => (await api<{ trips: AdminTripRow[] }>(`/admin/trips${qs(status)}`)).trips,
  });

export const tripQuery = (id: string) =>
  queryOptions({
    queryKey: ['admin', 'trip', id],
    queryFn: () => api<AdminTrip>(`/admin/trips/${encodeURIComponent(id)}`),
  });

export const cancellationsQuery = (status?: CancellationStatus) =>
  queryOptions({
    queryKey: ['admin', 'cancellations', status ?? 'all'],
    queryFn: async () => (await api<{ requests: AdminCancellation[] }>(`/admin/cancellations${qs(status)}`)).requests,
  });

export const ticketsQuery = (status?: TicketStatus) =>
  queryOptions({
    queryKey: ['admin', 'tickets', status ?? 'all'],
    queryFn: async () => (await api<{ tickets: TicketRow[] }>(`/admin/support${qs(status)}`)).tickets,
  });

export const ticketQuery = (id: string) =>
  queryOptions({
    queryKey: ['admin', 'ticket', id],
    queryFn: async () => (await api<{ ticket: Ticket }>(`/admin/support/${encodeURIComponent(id)}`)).ticket,
  });
