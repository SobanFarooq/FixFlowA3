export interface Feedback {
  id: number;
  requestId: number;
  requesterId: number;
  technicianId: number;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export type NewFeedback = Omit<Feedback, 'id' | 'createdAt'>;
