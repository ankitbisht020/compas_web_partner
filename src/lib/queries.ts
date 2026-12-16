'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import type { Application, Manifest, Overview, PartnerMe, TripEditor, TripList, DepartureSummary } from '@/lib/types';

export const meQuery = queryOptions({
  queryKey: ['partner', 'me'],
  queryFn: () => api<PartnerMe>('/partner/me'),
  staleTime: 5 * 60_000,
});

export const overviewQuery = queryOptions({
  queryKey: ['partner', 'overview'],
  queryFn: () => api<Overview>('/partner/overview'),
});

export const tripsQuery = queryOptions({
  queryKey: ['partner', 'trips'],
  queryFn: () => api<TripList>('/partner/trips'),
});

export const tripQuery = (id: string) =>
  queryOptions({
    queryKey: ['partner', 'trips', id],
    queryFn: () => api<TripEditor>(`/partner/trips/${encodeURIComponent(id)}`),
  });

export const departuresQuery = (when: 'upcoming' | 'past') =>
  queryOptions({
    queryKey: ['partner', 'departures', when],
    queryFn: async () => (await api<{ departures: DepartureSummary[] }>(`/partner/departures?when=${when}`)).departures,
  });

export const manifestQuery = (id: string) =>
  queryOptions({
    queryKey: ['partner', 'manifest', id],
    queryFn: () => api<Manifest>(`/partner/departures/${encodeURIComponent(id)}`),
  });

export const useMe = () => useQuery(meQuery);

export const applicationQuery = queryOptions({
  queryKey: ['partner', 'application'],
  queryFn: () => api<{ application: Application }>('/partner/application'),
});
