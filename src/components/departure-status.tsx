import { Badge } from '@/components/ui';
import type { DepartureStatus } from '@/lib/types';

/** The status pill used in departure tables. */
export function DepartureStatusBadge({ status, needs }: { status: DepartureStatus; needs?: number }) {
  switch (status) {
    case 'open':
      return <Badge tone="blue">Open</Badge>;
    case 'full':
      return <Badge tone="green">Full</Badge>;
    case 'needs_more':
      return <Badge tone="orange">{needs ? `Needs ${needs} more` : 'Below minimum'}</Badge>;
    case 'closed':
      return <Badge tone="grey">Bookings closed</Badge>;
    case 'unpublished':
      return <Badge tone="grey">Not published</Badge>;
    case 'cancelled':
      return <Badge tone="red">Cancelled</Badge>;
    case 'past':
      return <Badge tone="grey">Finished</Badge>;
  }
}
