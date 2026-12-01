import { RequestStatus } from '../../common/enums';

export interface StatusHistory {
  id: number;
  requestId: number;
  oldStatus: RequestStatus | null;
  newStatus: RequestStatus;
  actorId: number;
  note: string | null;
  createdAt: string;
}

export type NewHistory = Omit<StatusHistory, 'id' | 'createdAt'>;
