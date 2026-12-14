import { Badge } from '@/components/ui';
import type { TripStatus } from '@/lib/types';

export function TripStatusBadge({ status, sentBack }: { status: TripStatus; sentBack?: boolean }) {
  switch (status) {
    case 'published':
      return <Badge tone="green">Live</Badge>;
    case 'in_review':
      return <Badge tone="orange">In review</Badge>;
    case 'draft':
      return sentBack ? <Badge tone="red">Changes needed</Badge> : <Badge tone="grey">Draft</Badge>;
    case 'archived':
      return <Badge tone="grey">Archived</Badge>;
  }
}
