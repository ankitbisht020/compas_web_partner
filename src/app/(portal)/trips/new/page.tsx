import type { Metadata } from 'next';

import { DetailsForm } from '../details-form';

export const metadata: Metadata = { title: 'New trip' };

export default function NewTripPage() {
  return <DetailsForm />;
}
