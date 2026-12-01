import { Priority, RequestStatus } from '../../common/enums';

export interface ServiceRequest {
  id: number;
  title: string;
  description: string;
  categoryId: number;
  building: string;
  room: string;
  priority: Priority;
  status: RequestStatus;
  requesterId: number;
  assignedTechnicianId: number | null;
  resolutionNote: string | null;
  resolvedByTechnicianId: number | null;
  createdAt: string;
  updatedAt: string;
}

export type NewRequest = Omit<
  ServiceRequest,
  | 'id'
  | 'createdAt'
  | 'updatedAt'
  | 'assignedTechnicianId'
  | 'resolutionNote'
  | 'resolvedByTechnicianId'
>;
