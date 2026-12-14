'use client';

import { DetailsForm } from '../details-form';
import { useTripEditor } from '../editor';

export default function TripDetailsPage() {
  const { editor, fallback } = useTripEditor();
  // key: start the form again if a different trip is opened.
  return editor ? <DetailsForm key={editor.trip.id} editor={editor} /> : fallback;
}
