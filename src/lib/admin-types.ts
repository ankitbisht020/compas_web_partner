/** Shapes returned by the Compass admin API (backend/src/services/admin.ts and support.ts). */
import type { ApplicationSummary, DocumentKind, DocumentRequirement, OrganiserDocument, TripEditor } from './types';

export type AdminSummary = { applications: number; tripsInReview: number; cancellations: number; openHelp: number };

export type Owner = { name?: string; phone: string };

export type AdminOrganiserRow = {
  id: string;
  name: string;
  businessType?: string;
  basedIn?: string;
  owner?: Owner;
  documents: number;
  joinedAt: string;
  application: ApplicationSummary;
};

export type AdminOrganiser = {
  id: string;
  name: string;
  businessType?: string;
  basedIn?: string;
  instagram?: string;
  tripsPerMonth?: string;
  about?: string;
  owner?: Owner;
  joinedAt: string;
  customCancellation: boolean;
  commissionFreeUntil?: string;
  application: ApplicationSummary;
  requirements: DocumentRequirement[];
  documents: OrganiserDocument[];
  missing: DocumentKind[];
  trips: { id: string; title: string; status: string }[];
};

export type AdminTripRow = {
  id: string;
  title: string;
  destination: string;
  days: number;
  price: number;
  status: string;
  submittedAt?: string;
  organiser: { id: string; name: string };
};

export type AdminTrip = TripEditor & { organiser: { id: string; name: string } };

export type CancellationStatus = 'pending' | 'approved' | 'rejected' | 'withdrawn';

export type AdminCancellation = {
  id: string;
  status: CancellationStatus;
  reason?: string;
  requestedAt: string;
  paidAtRequest: number;
  refundPercent: number;
  refundQuote: number;
  refundAmount?: number;
  adminNote?: string;
  decidedAt?: string;
  booking: { id: string; seats: number; total: number; status: string };
  trip: { id: string; title: string };
  departure: { id: string; start: string; end: string };
  organiser: { id: string; name: string };
  traveller: { name?: string; phone: string };
};

export type TicketStatus = 'open' | 'answered' | 'closed';

export type TicketRow = {
  id: string;
  topic: string;
  subject: string;
  status: TicketStatus;
  bookingId?: string;
  createdAt: string;
  updatedAt: string;
  lastMessage?: { body: string; fromStaff: boolean; at: string };
  user: { name?: string; phone: string };
};

export type Ticket = Omit<TicketRow, 'user'> & {
  messages: { id: string; body: string; fromStaff: boolean; at: string }[];
  user: { name?: string; phone: string; email?: string };
  booking?: { id: string; status: string; seats: number; total: number; trip: string; start: string };
};
