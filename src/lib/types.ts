/** Shapes returned by the Compass partner API (backend/src/services/partner-*.ts). */

export type RefundRules = { refundable: boolean; tiers: { daysBefore: number; percent: number }[] };

export type ApplicationStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

export type ApplicationSummary = {
  status: ApplicationStatus;
  submittedAt?: string;
  reviewedAt?: string;
  /** Why Compass rejected it. */
  note?: string;
};

export type PartnerMe = {
  user: { id: string; name: string | null; phone: string; role: 'traveller' | 'organiser' | 'admin' };
  organiser: {
    id: string;
    name: string;
    initials: string;
    verified: boolean;
    basedIn: string;
    about: string;
    customCancellation: boolean;
    application: ApplicationSummary;
  } | null;
  role: 'owner' | 'staff' | null;
};

export type DocumentKind = 'pan' | 'business_proof' | 'bank_proof' | 'tourism_registration';

export type DocumentRequirement = { kind: DocumentKind; title: string; hint: string; required: boolean };

export type OrganiserDocument = { id: string; kind: DocumentKind; fileName: string; mimeType: string; size: number; uploadedAt: string };

export type Application = ApplicationSummary & {
  requirements: DocumentRequirement[];
  documents: OrganiserDocument[];
  missing: DocumentKind[];
};

export const BUSINESS_TYPES = ['Proprietorship', 'Partnership', 'LLP', 'Private limited', 'Other'] as const;
export const TRIPS_PER_MONTH = ['1–3', '4–10', 'More than 10'] as const;

export type DepartureStatus = 'open' | 'full' | 'needs_more' | 'closed' | 'unpublished' | 'cancelled' | 'past';

export type PayoutPart = { date: string; amount: number };

export type DepartureSummary = {
  id: string;
  tripId: string;
  tripTitle: string;
  start: string;
  end: string;
  capacity: number;
  seatsBooked: number;
  price: number;
  minGroup: number | null;
  bookedValue: number;
  status: DepartureStatus;
  /** Seats still needed to reach the minimum group. */
  needs?: number;
  payouts: { before: PayoutPart; after: PayoutPart };
  nextPayout: string | null;
};

export type SeatPayout = {
  price: number;
  commissionRate: number;
  commission: number;
  commissionGst: number;
  gateway: number;
  taxesWithheld: number;
  net: number;
  beforeTrip: number;
  afterTrip: number;
};

export type Overview = {
  organiserName: string;
  enquiriesWaiting: number;
  stats: {
    upcomingDepartures: number;
    nextLeaves: string | null;
    seatsBooked: number;
    seatsTotal: number;
    bookedValue: number;
    rating: number | null;
    reviewCount: number;
  };
  departures: DepartureSummary[];
  payouts: {
    date: string;
    amount: number;
    part: 'before' | 'after';
    departureId: string;
    tripTitle: string;
    start: string;
    end: string;
  }[];
  /** Missing until the organiser has a departure with a price. */
  example?: SeatPayout;
};

export type TripStatus = 'draft' | 'in_review' | 'published' | 'archived';

export type TripListItem = {
  id: string;
  title: string;
  days: number;
  fromPrice?: number;
  status: TripStatus;
  palette: string;
  photo?: string;
  nextDeparture?: { start: string; end: string };
  upcomingDepartures: number;
  seatsBooked: number;
  seatsTotal: number;
  rating?: number;
  reviewCount: number;
  /** Why Compass sent the trip back to draft. */
  reviewNote?: string;
};

export type TripList = {
  trips: TripListItem[];
  counts: { all: number; published: number; in_review: number; draft: number };
};

export const CATEGORIES = [
  { id: 'trek', label: 'Trek' },
  { id: 'backpack', label: 'Backpacking' },
  { id: 'weekend', label: 'Weekend' },
  { id: 'snow', label: 'Snow' },
  { id: 'women', label: 'Women-only' },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]['id'];

export const DIFFICULTIES = ['Easy', 'Moderate', 'Difficult'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type TripDetails = {
  id: string;
  status: TripStatus;
  title: string;
  destination: string | null;
  days: number | null;
  nights: number | null;
  pickupCity: string | null;
  pickupPoint: string | null;
  pickupTime: string | null;
  ageMin: number | null;
  ageMax: number | null;
  categories: CategoryId[];
  difficulty: Difficulty | null;
  itinerary: { title: string; body: string }[];
  included: string[];
  excluded: string[];
  palette: string;
  photos: { id: string; url: string }[];
  refundRules: RefundRules | null;
  reviewNote?: string;
};

/** Fields an organiser can change on a trip (PATCH /v1/partner/trips/:id). */
export type TripUpdate = Partial<
  Pick<
    TripDetails,
    | 'title'
    | 'destination'
    | 'days'
    | 'nights'
    | 'pickupCity'
    | 'pickupPoint'
    | 'pickupTime'
    | 'ageMin'
    | 'ageMax'
    | 'categories'
    | 'difficulty'
    | 'itinerary'
    | 'included'
    | 'excluded'
  >
>;

export type TripDeparture = {
  id: string;
  start: string;
  end: string;
  capacity: number;
  seatsBooked: number;
  price: number;
  minGroup: number | null;
  bookingsCloseDays: number;
  published: boolean;
  cancelled: boolean;
  hasBookings: boolean;
};

export type TripEditor = {
  trip: TripDetails;
  departures: TripDeparture[];
  cancellation: {
    customAllowed: boolean;
    standard: RefundRules;
    presets: Record<'flexible' | 'moderate' | 'strict', RefundRules>;
  };
  /** What still has to be filled in before the trip can be submitted. */
  missing: string[];
};

export type Traveller = {
  name: string;
  age: number;
  gender: 'Female' | 'Male' | 'Other';
  phone: string;
  bookingId: string;
  avatarUrl?: string;
  emergency?: { name: string; phone: string };
  bookedBy?: { name: string; phone: string };
  payment: { status: 'paid' } | { status: 'balance_due'; amount: number; dueDate: string };
};

export type Manifest = {
  departure: DepartureSummary & {
    pickupCity: string | null;
    pickupPoint: string | null;
    pickupTime: string | null;
    bookingsCloseOn: string;
    published: boolean;
    /** Set once both a name and a phone number are saved. */
    leader?: { name: string; phone: string };
    /** The day travellers start seeing the leader. */
    leaderSharedFrom: string;
    groupChatUrl?: string;
  };
  money: { collected: number; balancePending: number; balanceTravellers: number; balanceDueDate: string };
  travellers: Traveller[];
};
