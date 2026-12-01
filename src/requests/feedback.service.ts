import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { FIXFLOW_STORE } from '../storage/storage.tokens';
import { FixFlowStore } from '../storage/fixflow-store.interface';
import { Feedback } from '../storage/entities/feedback.entity';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { RequestStatus } from '../common/enums';
import { RequestAccessPolicy } from './request-access.policy';
import { FeedbackDto } from './dto/feedback.dto';

@Injectable()
export class FeedbackService {
  constructor(
    @Inject(FIXFLOW_STORE) private readonly store: FixFlowStore,
    private readonly access: RequestAccessPolicy,
  ) {}

  submit(user: AuthenticatedUser, requestId: number, dto: FeedbackDto): Feedback {
    return this.store.atomic(() => {
      const request = this.store.findRequestById(requestId);
      if (!request) {
        throw new NotFoundException('Request not found');
      }
      this.access.assertOwner(user, request);
      if (request.status !== RequestStatus.CLOSED) {
        throw new ConflictException('Feedback can only be submitted for CLOSED requests');
      }
      if (this.store.findFeedbackByRequest(requestId)) {
        throw new ConflictException('Feedback has already been submitted for this request');
      }
      const technicianId = request.resolvedByTechnicianId;
      if (technicianId === null) {
        throw new ConflictException('Request has no attributed technician');
      }
      return this.store.insertFeedback({
        requestId,
        requesterId: user.id,
        technicianId,
        rating: dto.rating,
        comment: dto.comment ?? null,
      });
    });
  }
}
