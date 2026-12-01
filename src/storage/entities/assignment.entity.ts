export interface Assignment {
  id: number;
  requestId: number;
  technicianId: number;
  assignedById: number;
  assignedAt: string;
  endedAt: string | null;
}

export type NewAssignment = Omit<Assignment, 'id'>;
