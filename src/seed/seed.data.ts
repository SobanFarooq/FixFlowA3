import { Priority, RequestStatus, Role } from '../common/enums';

export const DEMO_PASSWORD = 'Demo1234';

export interface SeedUser {
  fullName: string;
  email: string;
  role: Role;
  supportedCategoryIds: number[];
}

export interface SeedCategory {
  name: string;
  description: string;
}

export const SEED_CATEGORIES: SeedCategory[] = [
  { name: 'Electrical', description: 'Power, lighting and electrical faults across campus.' },
  { name: 'Plumbing', description: 'Leaking pipes, taps, drains and water supply issues.' },
  { name: 'IT Support', description: 'Projectors, network, Wi-Fi and computer lab problems.' },
  { name: 'Furniture', description: 'Broken desks, chairs, doors and fixtures repair.' },
];

// Category ids are assigned in insertion order: 1..4
export const SEED_USERS: SeedUser[] = [
  {
    fullName: 'Alice Requester',
    email: 'alice@campus.edu',
    role: Role.REQUESTER,
    supportedCategoryIds: [],
  },
  {
    fullName: 'Bob Requester',
    email: 'bob@campus.edu',
    role: Role.REQUESTER,
    supportedCategoryIds: [],
  },
  {
    fullName: 'Carol Technician',
    email: 'carol@campus.edu',
    role: Role.TECHNICIAN,
    supportedCategoryIds: [1, 2], // Electrical, Plumbing
  },
  {
    fullName: 'David Technician',
    email: 'david@campus.edu',
    role: Role.TECHNICIAN,
    supportedCategoryIds: [3], // IT Support
  },
  {
    fullName: 'Eva Technician',
    email: 'eva@campus.edu',
    role: Role.TECHNICIAN,
    supportedCategoryIds: [4, 1], // Furniture, Electrical
  },
  {
    fullName: 'Frank Dispatcher',
    email: 'frank@campus.edu',
    role: Role.DISPATCHER,
    supportedCategoryIds: [],
  },
];

export interface SeedRequest {
  title: string;
  description: string;
  categoryId: number;
  building: string;
  room: string;
  priority: Priority;
  requesterIndex: number;
  status: RequestStatus;
  technicianIndex?: number;
  resolutionNote?: string;
  feedbackRating?: number;
}

// User indices refer to SEED_USERS positions.
export const SEED_REQUESTS: SeedRequest[] = [
  {
    title: 'Projector not working in Lecture Hall A',
    description: 'The ceiling projector in Lecture Hall A does not turn on during classes.',
    categoryId: 3,
    building: 'Science Block',
    room: 'A-101',
    priority: Priority.HIGH,
    requesterIndex: 0,
    status: RequestStatus.OPEN,
  },
  {
    title: 'Leaking pipe near washroom',
    description: 'A pipe is leaking steadily near the ground floor washroom entrance.',
    categoryId: 2,
    building: 'Main Building',
    room: 'G-05',
    priority: Priority.MEDIUM,
    requesterIndex: 1,
    status: RequestStatus.ASSIGNED,
    technicianIndex: 2,
  },
  {
    title: 'Wi-Fi drops in Computer Lab 2',
    description: 'The wireless network keeps disconnecting in Computer Lab 2 every few minutes.',
    categoryId: 3,
    building: 'IT Block',
    room: 'Lab-2',
    priority: Priority.HIGH,
    requesterIndex: 0,
    status: RequestStatus.IN_PROGRESS,
    technicianIndex: 3,
  },
  {
    title: 'Broken chair in Seminar Room',
    description: 'One of the chairs in the seminar room has a broken leg and is unsafe.',
    categoryId: 4,
    building: 'Admin Block',
    room: 'S-12',
    priority: Priority.LOW,
    requesterIndex: 1,
    status: RequestStatus.RESOLVED,
    technicianIndex: 4,
    resolutionNote: 'Replaced the broken chair with a spare from storage and checked the others.',
  },
  {
    title: 'Flickering lights in corridor',
    description: 'The corridor lights on the second floor flicker continuously and need repair.',
    categoryId: 1,
    building: 'Main Building',
    room: '2F-Corridor',
    priority: Priority.MEDIUM,
    requesterIndex: 0,
    status: RequestStatus.CLOSED,
    technicianIndex: 2,
    resolutionNote: 'Replaced the faulty fluorescent tube and secured the loose wiring connection.',
    feedbackRating: 5,
  },
];
