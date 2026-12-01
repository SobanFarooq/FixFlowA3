import { RequestStatus } from '../../src/common/enums';
import { canTransition, ALLOWED_TRANSITIONS } from '../../src/requests/request-transitions';

describe('request-transitions', () => {
  const allStatuses = Object.values(RequestStatus);

  it('allows exactly the declared transitions', () => {
    for (const from of allStatuses) {
      for (const to of allStatuses) {
        const expected = ALLOWED_TRANSITIONS[from].includes(to);
        expect(canTransition(from, to)).toBe(expected);
      }
    }
  });

  it('treats CLOSED and CANCELLED as terminal', () => {
    for (const to of allStatuses) {
      expect(canTransition(RequestStatus.CLOSED, to)).toBe(false);
      expect(canTransition(RequestStatus.CANCELLED, to)).toBe(false);
    }
  });

  it('allows the six required transitions', () => {
    expect(canTransition(RequestStatus.OPEN, RequestStatus.ASSIGNED)).toBe(true);
    expect(canTransition(RequestStatus.OPEN, RequestStatus.CANCELLED)).toBe(true);
    expect(canTransition(RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS)).toBe(true);
    expect(canTransition(RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED)).toBe(true);
    expect(canTransition(RequestStatus.RESOLVED, RequestStatus.CLOSED)).toBe(true);
    expect(canTransition(RequestStatus.RESOLVED, RequestStatus.OPEN)).toBe(true);
  });

  it('forbids skipping states', () => {
    expect(canTransition(RequestStatus.OPEN, RequestStatus.RESOLVED)).toBe(false);
    expect(canTransition(RequestStatus.OPEN, RequestStatus.IN_PROGRESS)).toBe(false);
    expect(canTransition(RequestStatus.ASSIGNED, RequestStatus.RESOLVED)).toBe(false);
  });
});
