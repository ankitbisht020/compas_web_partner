import type { Metadata } from 'next';

import { TripsScreen } from './trips-screen';

export const metadata: Metadata = { title: 'Trips and departures' };

export default function TripsPage() {
  return <TripsScreen />;
}
